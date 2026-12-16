import AsyncStorage from '@react-native-async-storage/async-storage';
import {JsonRpcProvider} from 'ethers';
import {KeychainStorageKeyEnum} from 'src/enums/keychainStorageKey.enum';
import {getEvmNetworkByChainId} from './evm-network.utils';

export type EvmPendingStatus =
  | 'pending'
  | 'confirmed'
  | 'failed'
  | 'unresolved';

export type EvmPendingTx = {
  id: string;
  from: string;
  to: string;
  valueWei: string;
  chainId: number;
  nonce: number;
  hash?: string;
  status: EvmPendingStatus;
  createdAt: number;
  updatedAt: number;
  error?: string;
};

type PendingBlob = {list: EvmPendingTx[]};

const STORAGE_KEY = KeychainStorageKeyEnum.EVM_PENDING_TXS;

const readBlob = async (): Promise<EvmPendingTx[]> => {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as PendingBlob;
    return Array.isArray(parsed.list) ? parsed.list : [];
  } catch {
    return [];
  }
};

const writeBlob = async (list: EvmPendingTx[]): Promise<void> => {
  if (list.length === 0) {
    await AsyncStorage.removeItem(STORAGE_KEY);
    return;
  }
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({list}));
};

export const loadEvmPendingTxs = async (): Promise<EvmPendingTx[]> =>
  readBlob();

export const saveEvmPendingTx = async (
  record: EvmPendingTx,
): Promise<EvmPendingTx[]> => {
  const list = await readBlob();
  const next = [record, ...list.filter((item) => item.id !== record.id)];
  await writeBlob(next);
  return next;
};

/** Pending and unresolved submissions still occupy their nonce. */
export const getActiveNonceBlockers = async (
  from: string,
  chainId: number,
): Promise<EvmPendingTx[]> => {
  const list = await readBlob();
  return list.filter(
    (item) =>
      item.from.toLowerCase() === from.toLowerCase() &&
      item.chainId === chainId &&
      (item.status === 'pending' || item.status === 'unresolved'),
  );
};

/**
 * Reconcile open submissions on the RPC for each transaction's chain.
 * Missing receipt + advanced nonce ⇒ unresolved (do not re-sign).
 */
export const reconcileEvmPendingTxs = async (): Promise<EvmPendingTx[]> => {
  const list = await readBlob();
  const open = list.filter(
    (item) => item.status === 'pending' || item.status === 'unresolved',
  );
  if (open.length === 0) {
    return list;
  }

  const providers = new Map<number, JsonRpcProvider>();
  const providerFor = (chainId: number) => {
    const existing = providers.get(chainId);
    if (existing) return existing;
    const network = getEvmNetworkByChainId(chainId);
    if (!network) return null;
    const provider = new JsonRpcProvider(network.rpcUrl);
    providers.set(chainId, provider);
    return provider;
  };

  const now = Date.now();
  const updated = [...list];

  for (const item of open) {
    const index = updated.findIndex((entry) => entry.id === item.id);
    if (index < 0 || !item.hash) continue;
    const provider = providerFor(item.chainId);
    if (!provider) continue;

    try {
      const receipt = await provider.getTransactionReceipt(item.hash);
      if (receipt) {
        updated[index] = {
          ...item,
          status: receipt.status === 1 ? 'confirmed' : 'failed',
          updatedAt: now,
          error: receipt.status === 1 ? undefined : 'evm_tx_reverted',
        };
        continue;
      }

      const confirmedNonce = await provider.getTransactionCount(
        item.from,
        'latest',
      );
      if (confirmedNonce > item.nonce) {
        updated[index] = {
          ...item,
          status: 'unresolved',
          updatedAt: now,
          error: 'evm_nonce_advanced',
        };
      }
    } catch (error: any) {
      updated[index] = {
        ...item,
        updatedAt: now,
        error: error?.message ?? 'evm_reconcile_failed',
      };
    }
  }

  await writeBlob(updated);
  return updated;
};

export const createPendingId = (): string =>
  `evm_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
