import Toast from 'react-native-root-toast';
import {forgetAccounts} from 'actions/accounts';
import {ActionPayload} from 'actions/interfaces';
import {INIT_EVM_ACCOUNTS} from 'actions/types';
import {AppThunk} from 'src/hooks/redux';
import {EvmAccountRecord} from 'reducers/evmAccounts';
import {isLastKeychainAccount} from 'utils/evm/evm-accounts.utils';
import {translate} from 'utils/localize';
import StorageUtils from 'utils/storage/storage.utils';
import {
  EvmSeedPersistResult,
  addNextDerivedEvmAddress,
  discoverAndPersistEvmSeedAddresses,
  generateEvmRecoveryPhrase,
  importEvmPrivateKeyOffline,
  removeEvmAccount,
  reorderEvmAccounts,
  restoreEvmSeedOffline,
  setEvmAccountHidden,
  updateEvmAccountNickname,
} from 'utils/evm/evm-storage.utils';
import {registerEvmAccounts} from 'utils/evm/evm-light-node-registration.utils';
import {ensureActiveEvmNetwork} from 'utils/evm/evm-network.utils';
import {
  readEvmAddressBalance,
  runWithEvmRpcFailover,
} from 'utils/evm/evm-rpc.utils';
import {EvmAccountSource} from 'utils/evm/evm-wallet.types';

export const initEvmAccounts = (
  accounts: EvmAccountRecord[],
): ActionPayload<{accounts: EvmAccountRecord[]}> => ({
  type: INIT_EVM_ACCOUNTS,
  payload: {accounts},
});

/** Store the public accounts, enable the chain in use, and register it. */
export const publishEvmAccounts =
  (accounts: EvmAccountRecord[]): AppThunk<void> =>
  (dispatch) => {
    dispatch(initEvmAccounts(accounts));
    void registerEvmAccounts(accounts);
  };

const persistErrorMessage = (
  result: Extract<EvmSeedPersistResult, {ok: false}>,
) => {
  switch (result.code) {
    case 'invalid_mnemonic_length':
      return translate('evm.restore.invalid_length');
    case 'invalid_mnemonic_checksum':
      return translate('evm.restore.invalid_checksum');
    case 'invalid_mnemonic_word':
      return translate('evm.restore.invalid_word', {
        wordNumber: result.wordNumber ?? '',
      });
    case 'invalid_private_key':
      return translate('evm.import.invalid_key');
    case 'duplicate_address':
      return translate('evm.restore.duplicate');
    default:
      return translate('evm.restore.invalid_phrase');
  }
};

const maybeOfferBiometrics = (
  previousHiveCount: number,
  previousEvmCount: number,
  mk: string,
) => {
  if (previousHiveCount === 0 && previousEvmCount === 0) {
    StorageUtils.requireBiometricsLogin(
      mk,
      'settings.settings.security.biometrics',
    );
  }
};

/**
 * Offline seed restore: derives and encrypts the first address without RPC.
 */
export const restoreEvmSeed =
  (phrase: string): AppThunk<Promise<boolean>> =>
  async (dispatch, getState) => {
    const mk = getState().auth.mk;
    if (!mk) {
      Toast.show(translate('toast.authFailed'));
      return false;
    }

    const previousHiveCount = getState().accounts.length;
    const previousEvmCount = getState().evmAccounts.length;
    const result = await restoreEvmSeedOffline(mk, phrase);
    if (!result.ok) {
      Toast.show(persistErrorMessage(result));
      return false;
    }

    maybeOfferBiometrics(previousHiveCount, previousEvmCount, mk);
    dispatch(publishEvmAccounts(result.accounts));
    Toast.show(
      `${translate('evm.restore.success')}. ${translate(
        'evm.restore.discover_next',
      )}`,
      {duration: Toast.durations.LONG},
    );
    return true;
  };

/**
 * Start create: return a fresh recovery phrase without persisting. The phrase
 * is never stored in Redux; call `confirmEvmWalletCreate` after backup verify.
 */
export const createEvmWallet =
  (wordCount: 12 | 24 = 12): AppThunk<Promise<string | null>> =>
  async (_dispatch, getState) => {
    if (!getState().auth.mk) {
      Toast.show(translate('toast.authFailed'));
      return null;
    }
    return generateEvmRecoveryPhrase(wordCount);
  };

/**
 * Persist a verified create-flow phrase and load public EVM accounts.
 */
export const confirmEvmWalletCreate =
  (phrase: string): AppThunk<Promise<boolean>> =>
  async (dispatch, getState) => {
    const mk = getState().auth.mk;
    if (!mk) {
      Toast.show(translate('toast.authFailed'));
      return false;
    }

    const previousHiveCount = getState().accounts.length;
    const previousEvmCount = getState().evmAccounts.length;
    const result = await restoreEvmSeedOffline(mk, phrase);
    if (!result.ok) {
      Toast.show(persistErrorMessage(result));
      return false;
    }

    maybeOfferBiometrics(previousHiveCount, previousEvmCount, mk);
    dispatch(publishEvmAccounts(result.accounts));
    Toast.show(translate('evm.create.success'));
    return true;
  };

/**
 * Import a private key offline into the encrypted EVM store.
 */
export const importEvmPrivateKey =
  (privateKey: string): AppThunk<Promise<boolean>> =>
  async (dispatch, getState) => {
    const mk = getState().auth.mk;
    if (!mk) {
      Toast.show(translate('toast.authFailed'));
      return false;
    }

    const previousHiveCount = getState().accounts.length;
    const previousEvmCount = getState().evmAccounts.length;
    const result = await importEvmPrivateKeyOffline(mk, privateKey);
    if (!result.ok) {
      Toast.show(persistErrorMessage(result));
      return false;
    }

    maybeOfferBiometrics(previousHiveCount, previousEvmCount, mk);
    dispatch(publishEvmAccounts(result.accounts));
    Toast.show(translate('evm.import.success'));
    return true;
  };

/**
 * Add the next derived address for a seed-backed account without RPC.
 */
export const addNextEvmAddress =
  (seedId: number): AppThunk =>
  async (dispatch, getState) => {
    const mk = getState().auth.mk;
    if (!mk) {
      Toast.show(translate('toast.authFailed'));
      return;
    }

    const result = await addNextDerivedEvmAddress(mk, seedId);
    if (!result.ok) {
      Toast.show(
        result.code === 'duplicate_address'
          ? translate('evm.restore.duplicate')
          : translate('evm.manage.add_next_failed'),
      );
      return;
    }

    dispatch(publishEvmAccounts(result.accounts));
    Toast.show(translate('evm.manage.add_next_success'));
  };

/**
 * Scan derived addresses for native balance on the selected network.
 */
export const discoverEvmAddresses =
  (seedId: number): AppThunk =>
  async (dispatch, getState) => {
    const mk = getState().auth.mk;
    if (!mk) {
      Toast.show(translate('toast.authFailed'));
      return;
    }

    const network = await ensureActiveEvmNetwork();
    const result = await discoverAndPersistEvmSeedAddresses(
      mk,
      seedId,
      (address) =>
        runWithEvmRpcFailover(network, (rpcUrl) =>
          readEvmAddressBalance(rpcUrl, address, network.chainId),
        ),
    );
    if (!result.ok) {
      Toast.show(
        result.code === 'rpc_unavailable'
          ? translate('evm.manage.discover_offline')
          : translate('evm.manage.discover_failed'),
      );
      return;
    }

    dispatch(publishEvmAccounts(result.accounts));
    Toast.show(translate('evm.manage.discover_success'));
  };

/**
 * Remove one EVM account. Wipes the whole wallet only when Hive is also empty.
 */
export const forgetEvmAccount =
  (seedId: number, accountId: number): AppThunk =>
  async (dispatch, getState) => {
    const state = getState();
    const mk = state.auth.mk;
    if (!mk) {
      Toast.show(translate('toast.authFailed'));
      return;
    }

    const result = await removeEvmAccount(mk, seedId, accountId);
    if (!result.ok) {
      Toast.show(translate('evm.manage.remove_failed'));
      return;
    }

    if (isLastKeychainAccount(state.accounts.length, result.accounts.length)) {
      dispatch(forgetAccounts());
      Toast.show(translate('evm.manage.removed_last'));
      return;
    }

    dispatch(publishEvmAccounts(result.accounts));
    Toast.show(translate('evm.manage.removed'));
  };

export const getFirstSeedId = (
  accounts: EvmAccountRecord[],
): number | undefined =>
  accounts.find((account) => account.source === EvmAccountSource.SEED)?.seedId;

export const renameEvmAccount =
  (seedId: number, accountId: number, nickname: string): AppThunk =>
  async (dispatch, getState) => {
    const mk = getState().auth.mk;
    if (!mk) {
      Toast.show(translate('toast.authFailed'));
      return;
    }
    const result = await updateEvmAccountNickname(
      mk,
      seedId,
      accountId,
      nickname,
    );
    if (!result.ok) {
      Toast.show(translate('evm.manage.rename_failed'));
      return;
    }
    dispatch(publishEvmAccounts(result.accounts));
    Toast.show(translate('evm.manage.renamed'));
  };

export const hideEvmAccount =
  (seedId: number, accountId: number, hide: boolean): AppThunk =>
  async (dispatch, getState) => {
    const mk = getState().auth.mk;
    if (!mk) {
      Toast.show(translate('toast.authFailed'));
      return;
    }
    const result = await setEvmAccountHidden(mk, seedId, accountId, hide);
    if (!result.ok) {
      Toast.show(translate('evm.manage.hide_failed'));
      return;
    }
    dispatch(publishEvmAccounts(result.accounts));
    const {hydrateActiveEvmAddress} = await import('./evmWallet');
    await dispatch(hydrateActiveEvmAddress(result.accounts));
    Toast.show(
      translate(hide ? 'evm.manage.hidden' : 'evm.manage.shown'),
    );
  };

export const reorderVisibleEvmAccounts =
  (ordered: Array<{seedId: number; id: number}>): AppThunk =>
  async (dispatch, getState) => {
    const mk = getState().auth.mk;
    if (!mk || !ordered.length) {
      return;
    }
    const result = await reorderEvmAccounts(mk, ordered);
    if (!result.ok) {
      return;
    }
    dispatch(publishEvmAccounts(result.accounts));
  };
