import AsyncStorage from '@react-native-async-storage/async-storage';
import Toast from 'react-native-root-toast';
import {ActionPayload} from 'actions/interfaces';
import {SET_ACTIVE_EVM_ADDRESS, SET_EVM_PENDING} from 'actions/types';
import {KeychainStorageKeyEnum} from 'src/enums/keychainStorageKey.enum';
import {AppThunk} from 'src/hooks/redux';
import {EvmAccountRecord} from 'reducers/evmAccounts';
import {
  decodeEvmAccountQrPayload,
  EvmQrPayload,
} from 'utils/evm/evm-account-qr.utils';
import {
  ensureActiveEvmNetwork,
  ensureEvmNetworkCatalog,
} from 'utils/evm/evm-network.utils';
import {
  EvmPendingTx,
  loadEvmPendingTxs,
  reconcileEvmPendingTxs,
} from 'utils/evm/evm-pending.utils';
import {
  readEvmAddressBalance,
  runWithEvmRpcFailover,
} from 'utils/evm/evm-rpc.utils';
import {
  broadcastEvmNativeSend,
  estimateEvmNativeSend,
  EvmSendEstimate,
  formatEvmNativeBalance,
} from 'utils/evm/evm-transfer.utils';
import {
  importEvmPrivateKeyOffline,
  importEvmSeedExportOffline,
} from 'utils/evm/evm-storage.utils';
import {translate} from 'utils/localize';
import {publishEvmAccounts} from './evmAccounts';

export const setActiveEvmAddress = (
  address?: string,
): ActionPayload<{address?: string}> => ({
  type: SET_ACTIVE_EVM_ADDRESS,
  payload: {address},
});

export const setEvmPending = (
  pending: EvmPendingTx[],
): ActionPayload<{pending: EvmPendingTx[]}> => ({
  type: SET_EVM_PENDING,
  payload: {pending},
});

export const selectActiveEvmAddress =
  (address: string): AppThunk =>
  async (dispatch) => {
    await AsyncStorage.setItem(
      KeychainStorageKeyEnum.EVM_ACTIVE_ADDRESS,
      address,
    );
    dispatch(setActiveEvmAddress(address));
  };

export const hydrateActiveEvmAddress =
  (accounts: EvmAccountRecord[]): AppThunk =>
  async (dispatch) => {
    const visible = accounts.filter((account) => !account.hide);
    const pool = visible.length > 0 ? visible : accounts;
    const saved = await AsyncStorage.getItem(
      KeychainStorageKeyEnum.EVM_ACTIVE_ADDRESS,
    );
    const match = pool.find(
      (account) =>
        saved && account.address.toLowerCase() === saved.toLowerCase(),
    );
    const next = match?.address ?? pool[0]?.address;
    if (next) {
      dispatch(setActiveEvmAddress(next));
    }
  };

export const refreshEvmPending =
  (): AppThunk<Promise<EvmPendingTx[]>> => async (dispatch) => {
    await ensureEvmNetworkCatalog();
    const pending = await reconcileEvmPendingTxs();
    dispatch(setEvmPending(pending));
    return pending;
  };

export const loadEvmPending =
  (): AppThunk => async (dispatch) => {
    const pending = await loadEvmPendingTxs();
    dispatch(setEvmPending(pending));
  };

export type EvmNativeBalanceRead = {
  chainId: number;
  address: string;
  ok: boolean;
  wei?: bigint;
  display?: string;
};

/** Read the native balance for the active network. Callers drop a stale chain. */
export const fetchEvmNativeBalance = async (
  address: string,
): Promise<EvmNativeBalanceRead> => {
  const network = await ensureActiveEvmNetwork();
  try {
    const wei = await runWithEvmRpcFailover(network, (rpcUrl) =>
      readEvmAddressBalance(rpcUrl, address, network.chainId),
    );
    return {
      ok: true,
      wei,
      display: formatEvmNativeBalance(wei, network.decimals),
      chainId: network.chainId,
      address,
    };
  } catch {
    return {ok: false, chainId: network.chainId, address};
  }
};

export const prepareEvmNativeSend =
  (
    to: string,
    amount: string,
  ): AppThunk<Promise<EvmSendEstimate | null>> =>
  async (_dispatch, getState) => {
    const from = getState().activeEvm.address;
    if (!from) {
      Toast.show(translate('evm.send.no_account'));
      return null;
    }
    try {
      const network = await ensureActiveEvmNetwork();
      return await estimateEvmNativeSend(from, to, amount, network);
    } catch (error: any) {
      const code = error?.message;
      if (code === 'evm_unresolved_pending') {
        Toast.show(translate('evm.send.unresolved_block'));
      } else if (code === 'evm_invalid_recipient') {
        Toast.show(translate('evm.send.invalid_recipient'));
      } else if (code === 'evm_invalid_amount') {
        Toast.show(translate('evm.send.invalid_amount'));
      } else {
        Toast.show(translate('evm.send.estimate_failed'));
      }
      return null;
    }
  };

export const confirmEvmNativeSend =
  (
    to: string,
    amount: string,
    estimate: EvmSendEstimate,
  ): AppThunk<Promise<EvmPendingTx | null>> =>
  async (dispatch, getState) => {
    const state = getState();
    const mk = state.auth.mk;
    const address = state.activeEvm.address;
    const account = state.evmAccounts.find(
      (item) =>
        address && item.address.toLowerCase() === address.toLowerCase(),
    );
    if (!mk || !account) {
      Toast.show(translate('toast.authFailed'));
      return null;
    }
    try {
      const network = await ensureActiveEvmNetwork();
      if (
        estimate.chainId !== network.chainId ||
        estimate.from.toLowerCase() !== account.address.toLowerCase()
      ) {
        Toast.show(translate('evm.send.estimate_failed'));
        return null;
      }
      const record = await broadcastEvmNativeSend(
        mk,
        account,
        to,
        amount,
        estimate,
        network,
      );
      const pending = await loadEvmPendingTxs();
      dispatch(setEvmPending(pending));
      Toast.show(translate('evm.send.submitted'));
      return record;
    } catch (error: any) {
      Toast.show(
        translate('evm.send.broadcast_failed', {
          msg: error?.message ?? 'unknown',
        }),
      );
      return null;
    }
  };

/**
 * Import an EVM account QR payload. Seeds restore via the same offline path as
 * manual entry; imported keys use private-key import. Duplicates are skipped.
 */
export const importEvmAccountQrPayload =
  (payload: EvmQrPayload): AppThunk<Promise<boolean>> =>
  async (dispatch, getState) => {
    const mk = getState().auth.mk;
    if (!mk) {
      Toast.show(translate('toast.authFailed'));
      return false;
    }

    let importedCount = 0;
    let skippedCount = 0;
    let lastAccounts = getState().evmAccounts;

    for (const entry of payload.accounts) {
      if (entry.kind === 'seed') {
        const result = await importEvmSeedExportOffline(
          mk,
          entry.phrase,
          entry.accounts,
          entry.nickname,
        );
        if (!result.ok) {
          if (result.code === 'duplicate_address') {
            skippedCount += 1;
            continue;
          }
          Toast.show(translate('evm.restore.invalid_phrase'));
          continue;
        }
        importedCount += 1;
        lastAccounts = result.accounts;
        continue;
      }

      const result = await importEvmPrivateKeyOffline(
        mk,
        entry.privateKey,
        entry.nickname,
      );
      if (!result.ok) {
        if (result.code === 'duplicate_address') {
          skippedCount += 1;
          continue;
        }
        Toast.show(translate('evm.import.invalid_key'));
        continue;
      }
      importedCount += 1;
      lastAccounts = result.accounts;
    }

    dispatch(publishEvmAccounts(lastAccounts));
    await dispatch(hydrateActiveEvmAddress(lastAccounts));
    Toast.show(
      translate('evm.qr.import_result', {
        imported: importedCount,
        skipped: skippedCount,
      }),
    );
    return importedCount > 0;
  };

export const importEvmAccountQrUrl =
  (url: string): AppThunk<Promise<boolean>> =>
  async (dispatch) => {
    const payload = decodeEvmAccountQrPayload(url);
    if (!payload) {
      Toast.show(translate('evm.qr.invalid'));
      return false;
    }
    if (payload.page) {
      Toast.show(
        translate('evm.qr.import_page', {
          index: payload.page.index,
          total: payload.page.total,
        }),
      );
    }
    return dispatch(importEvmAccountQrPayload(payload));
  };
