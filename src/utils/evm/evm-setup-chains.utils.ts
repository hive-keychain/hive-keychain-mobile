import AsyncStorage from '@react-native-async-storage/async-storage';
import {KeychainStorageKeyEnum} from 'src/enums/keychainStorageKey.enum';

/**
 * Enabled EVM chains, in the order the user added them. This is the mobile
 * counterpart of the extension's SETUP_CHAINS list. Catalog chains stay out
 * until the wallet uses one or the user enables it. Custom chains are added
 * when they are saved.
 */
const STORAGE_KEY = KeychainStorageKeyEnum.EVM_SETUP_CHAINS;

let chainIds: number[] = [];
let ready = false;
let loadPromise: Promise<number[]> | null = null;
const listeners = new Set<(chainIds: number[]) => void>();

const isChainId = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0;

const publish = () => {
  const snapshot = [...chainIds];
  listeners.forEach((listener) => listener(snapshot));
};

const persist = async (next: number[]) => {
  chainIds = next;
  ready = true;
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  publish();
};

export const ensureEvmSetupChains = (): Promise<number[]> => {
  if (ready) return Promise.resolve([...chainIds]);
  if (!loadPromise) {
    loadPromise = (async () => {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (!ready) {
        try {
          const parsed = raw ? (JSON.parse(raw) as unknown) : [];
          chainIds = Array.isArray(parsed)
            ? parsed.filter(isChainId).filter(
                (chainId, index, all) => all.indexOf(chainId) === index,
              )
            : [];
        } catch {
          chainIds = [];
        }
        ready = true;
      }
      return [...chainIds];
    })().catch(() => {
      loadPromise = null;
      ready = true;
      return [...chainIds];
    });
  }
  return loadPromise;
};

export const getEvmSetupChainIds = (): number[] => [...chainIds];

export const subscribeEvmSetupChains = (
  listener: (chainIds: number[]) => void,
): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Append a chain the user enabled. A chain already in the list stays put. */
export const addEvmChainToSetup = async (chainId: number): Promise<boolean> => {
  await ensureEvmSetupChains();
  if (!isChainId(chainId) || chainIds.includes(chainId)) return false;
  await persist([...chainIds, chainId]);
  return true;
};

export const removeEvmChainFromSetup = async (
  chainId: number,
): Promise<void> => {
  await ensureEvmSetupChains();
  if (!chainIds.includes(chainId)) return;
  await persist(chainIds.filter((id) => id !== chainId));
};

export const resetEvmSetupChainsForTests = () => {
  chainIds = [];
  ready = false;
  loadPromise = null;
};
