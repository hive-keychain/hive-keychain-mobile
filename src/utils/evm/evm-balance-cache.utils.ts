import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  EvmNativeBalanceRead,
  fetchEvmNativeBalance,
} from 'actions/evmWallet';
import {KeychainStorageKeyEnum} from 'src/enums/keychainStorageKey.enum';
import {matchesEvmAccountChain} from './evm-network-coverage.utils';

/** One delayed retry after a failed read. Not a polling loop. */
export const EVM_NATIVE_BALANCE_RETRY_MS = 15_000;

const STORAGE_KEY = KeychainStorageKeyEnum.EVM_NATIVE_BALANCES;
const MAX_ENTRIES = 40;

export type EvmCachedNativeBalance = {
  address: string;
  chainId: number;
  display: string;
  wei: string;
  updatedAt: number;
};

export type EvmNativeBalanceView =
  | {status: 'fresh' | 'cached'; balance: EvmCachedNativeBalance}
  | {status: 'unavailable'; chainId: number; address: string}
  | {status: 'stale'; chainId: number; address: string};

type StoredMap = Record<string, EvmCachedNativeBalance>;

const inflight = new Map<string, Promise<EvmNativeBalanceView>>();
const memory = new Map<string, EvmCachedNativeBalance>();

export const evmNativeBalanceKey = (address: string, chainId: number): string =>
  `${address.toLowerCase()}:${chainId}`;

const isStoredBalance = (value: unknown): value is EvmCachedNativeBalance => {
  if (!value || typeof value !== 'object') return false;
  const entry = value as EvmCachedNativeBalance;
  return (
    typeof entry.address === 'string' &&
    typeof entry.chainId === 'number' &&
    typeof entry.display === 'string' &&
    entry.display.length > 0 &&
    typeof entry.wei === 'string' &&
    typeof entry.updatedAt === 'number'
  );
};

const readMap = async (): Promise<StoredMap> => {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const map: StoredMap = {};
    for (const [key, value] of Object.entries(parsed ?? {})) {
      if (isStoredBalance(value)) map[key] = value;
    }
    return map;
  } catch {
    return {};
  }
};

/** Last success already loaded in this session, for an instant account switch. */
export const peekCachedEvmNativeBalance = (
  address: string,
  chainId: number,
): EvmCachedNativeBalance | null =>
  memory.get(evmNativeBalanceKey(address, chainId)) ?? null;

export const readCachedEvmNativeBalance = async (
  address: string,
  chainId: number,
): Promise<EvmCachedNativeBalance | null> => {
  const map = await readMap();
  const entry = map[evmNativeBalanceKey(address, chainId)];
  if (!entry) return null;
  if (
    !matchesEvmAccountChain(
      {address, chainId},
      {address: entry.address, chainId: entry.chainId},
    )
  ) {
    return null;
  }
  memory.set(evmNativeBalanceKey(address, chainId), entry);
  return entry;
};

const writeMap = async (map: StoredMap) => {
  const entries = Object.entries(map).sort(
    (left, right) => right[1].updatedAt - left[1].updatedAt,
  );
  const kept = Object.fromEntries(entries.slice(0, MAX_ENTRIES));
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(kept));
};

/**
 * Read the native balance once per account and chain. A failed read keeps
 * the last success. A response for another account or chain is not stored.
 */
export const refreshEvmNativeBalance = (
  address: string,
  chainId: number,
  read: (address: string) => Promise<EvmNativeBalanceRead> = fetchEvmNativeBalance,
): Promise<EvmNativeBalanceView> => {
  const key = evmNativeBalanceKey(address, chainId);
  const pending = inflight.get(key);
  if (pending) return pending;
  const promise = loadBalance(address, chainId, read).finally(() => {
    if (inflight.get(key) === promise) inflight.delete(key);
  });
  inflight.set(key, promise);
  return promise;
};

const loadBalance = async (
  address: string,
  chainId: number,
  read: (address: string) => Promise<EvmNativeBalanceRead>,
): Promise<EvmNativeBalanceView> => {
  const result = await read(address);
  const expected = {address, chainId};
  if (!matchesEvmAccountChain(expected, result)) {
    return {status: 'stale', chainId: result.chainId, address: result.address};
  }
  if (result.ok && result.display && result.wei !== undefined) {
    const balance: EvmCachedNativeBalance = {
      address,
      chainId,
      display: result.display,
      wei: result.wei.toString(),
      updatedAt: Date.now(),
    };
    const map = await readMap();
    const key = evmNativeBalanceKey(address, chainId);
    map[key] = balance;
    memory.set(key, balance);
    await writeMap(map);
    return {status: 'fresh', balance};
  }
  const cached = await readCachedEvmNativeBalance(address, chainId);
  if (cached) return {status: 'cached', balance: cached};
  return {status: 'unavailable', chainId, address};
};

export const resetEvmNativeBalanceCacheForTests = () => {
  inflight.clear();
  memory.clear();
};
