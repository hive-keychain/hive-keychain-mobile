import AsyncStorage from '@react-native-async-storage/async-storage';
import {evmChainIdToDecimalPathSegment} from 'hive-keychain-commons/lib/evm/chain-id.utils';
import {
  normalizeDiscoveryChainKey,
  normalizeDiscoveryWalletKey,
  readDiscoveryCacheEntry,
  type DiscoveryCacheEntry,
} from 'hive-keychain-commons/lib/evm/discovery-cache-key.utils';
import {filterVisibleTokens} from 'hive-keychain-commons/lib/evm/token-identity.utils';
import {KeychainStorageKeyEnum} from 'src/enums/keychainStorageKey.enum';
import {getEvmNetworkCoverage} from './evm-network-coverage.utils';
import {EvmNetwork} from './evm-network.utils';
import {formatEvmNativeBalance} from './evm-transfer.utils';

/**
 * Same host as the extension Light Node client. Discovery is per chain,
 * not the all-chains endpoint.
 */
const LIGHT_NODE_DISCOVERY_URL = 'https://evm.hive-keychain.com';
const DISCOVERY_TIMEOUT_MS = 8_000;
const STORAGE_KEY = KeychainStorageKeyEnum.EVM_DISCOVERED_TOKENS;

/** Match the extension’s default token settings. */
const DEFAULT_VISIBILITY = {
  displayNonVerifiedContracts: false,
  displayPossibleSpam: false,
};

export type EvmDiscoveredErc20 = {
  contractAddress: string;
  symbol: string;
  name: string;
  decimals: number;
  display: string;
  verifiedContract: boolean;
  possibleSpam: boolean;
};

type TokenCache = Record<
  string,
  Record<string, DiscoveryCacheEntry<EvmDiscoveredErc20[]>>
>;

export type EvmTokenListView =
  | {
      status: 'fresh' | 'cached';
      tokens: EvmDiscoveredErc20[];
      updatedAt: number;
      chainId: number;
      address: string;
    }
  | {status: 'unavailable' | 'stale'; chainId: number; address: string}
  | {status: 'unsupported'};

const inflight = new Map<string, Promise<EvmTokenListView>>();
const memory = new Map<string, DiscoveryCacheEntry<EvmDiscoveredErc20[]>>();

const cacheKey = (address: string, chainId: number) =>
  `${normalizeDiscoveryChainKey(chainId)}:${normalizeDiscoveryWalletKey(address)}`;

const isAddress = (value: string) => /^0x[a-fA-F0-9]{40}$/.test(value);

const formatRawBalance = (raw: string, decimals: number): string | null => {
  if (!/^\d+$/.test(raw)) return null;
  try {
    return formatEvmNativeBalance(BigInt(raw), decimals);
  } catch {
    return null;
  }
};

/**
 * ERC-20 rows from a Light Node discovery payload. Native and NFT rows are
 * dropped. Unverified and spam tokens stay hidden, matching the extension.
 * Null means the payload is not for this account and chain.
 */
export const parseDiscoveredErc20s = (
  payload: unknown,
  expected: {chainId: number; address: string},
): EvmDiscoveredErc20[] | null => {
  if (!payload || typeof payload !== 'object') return null;
  const body = payload as {
    address?: unknown;
    chainId?: unknown;
    tokens?: unknown;
  };
  if (typeof body.address !== 'string' || !Array.isArray(body.tokens)) {
    return null;
  }
  if (
    normalizeDiscoveryWalletKey(body.address) !==
      normalizeDiscoveryWalletKey(expected.address) ||
    normalizeDiscoveryChainKey(body.chainId as string | number) !==
      normalizeDiscoveryChainKey(expected.chainId)
  ) {
    return null;
  }
  const parsed: EvmDiscoveredErc20[] = [];
  for (const item of body.tokens) {
    if (!item || typeof item !== 'object') continue;
    const token = item as Record<string, unknown>;
    if (token.type !== 'ERC20') continue;
    if (
      typeof token.contractAddress !== 'string' ||
      !isAddress(token.contractAddress)
    ) {
      continue;
    }
    if (typeof token.symbol !== 'string' || !token.symbol.trim()) continue;
    const decimals =
      typeof token.decimals === 'number' && Number.isInteger(token.decimals)
        ? token.decimals
        : 18;
    const formatted =
      typeof token.formattedBalance === 'string'
        ? token.formattedBalance.trim()
        : '';
    const raw =
      typeof token.balance === 'string' ? token.balance.trim() : '';
    const display = formatted || (raw ? formatRawBalance(raw, decimals) : null);
    if (!display) continue;
    parsed.push({
      contractAddress: token.contractAddress,
      symbol: token.symbol.trim(),
      name:
        typeof token.name === 'string' && token.name.trim()
          ? token.name.trim()
          : token.symbol.trim(),
      decimals,
      display,
      verifiedContract: token.verifiedContract === true,
      possibleSpam: token.possibleSpam === true,
    });
  }
  return filterVisibleTokens(
    parsed.map((token) => ({
      token,
      tokenInfo: {
        type: 'ERC20' as const,
        contractAddress: token.contractAddress,
        verifiedContract: token.verifiedContract,
        possibleSpam: token.possibleSpam,
      },
    })),
    DEFAULT_VISIBILITY,
  ).map((item) => item.token);
};

const readCache = async (): Promise<TokenCache> => {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as TokenCache;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

export const peekDiscoveredErc20s = (
  address: string,
  chainId: number,
): DiscoveryCacheEntry<EvmDiscoveredErc20[]> | null =>
  memory.get(cacheKey(address, chainId)) ?? null;

export const readDiscoveredErc20s = async (
  address: string,
  chainId: number,
): Promise<DiscoveryCacheEntry<EvmDiscoveredErc20[]> | null> => {
  const entry = readDiscoveryCacheEntry(await readCache(), chainId, address);
  if (!entry || !Array.isArray(entry.response)) return null;
  memory.set(cacheKey(address, chainId), entry);
  return entry;
};

const writeDiscoveredErc20s = async (
  address: string,
  chainId: number,
  tokens: EvmDiscoveredErc20[],
): Promise<DiscoveryCacheEntry<EvmDiscoveredErc20[]>> => {
  const cache = await readCache();
  const chainKey = normalizeDiscoveryChainKey(chainId);
  const walletKey = normalizeDiscoveryWalletKey(address);
  const entry = {updatedAt: Date.now(), response: tokens};
  const next = {
    ...cache,
    [chainKey]: {...(cache[chainKey] ?? {}), [walletKey]: entry},
  };
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  memory.set(cacheKey(address, chainId), entry);
  return entry;
};

const fetchDiscoveredTokens = async (
  chainId: number,
  address: string,
): Promise<unknown> => {
  const path = evmChainIdToDecimalPathSegment(chainId);
  const url = `${LIGHT_NODE_DISCOVERY_URL}/discovery/tokens/${path}/${encodeURIComponent(address)}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DISCOVERY_TIMEOUT_MS);
  try {
    const response = await fetch(url, {signal: controller.signal});
    if (!response.ok) throw new Error('evm_token_discovery_failed');
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
};

/**
 * Load ERC-20s for an indexed network. A custom chain is unsupported.
 * A failed request keeps the last success for this account and chain.
 */
export const refreshDiscoveredErc20s = (
  network: EvmNetwork,
  address: string,
  read: (chainId: number, address: string) => Promise<unknown> = fetchDiscoveredTokens,
): Promise<EvmTokenListView> => {
  if (!getEvmNetworkCoverage(network).indexed) {
    return Promise.resolve({status: 'unsupported'});
  }
  const key = cacheKey(address, network.chainId);
  const pending = inflight.get(key);
  if (pending) return pending;
  const promise = loadTokens(network.chainId, address, read).finally(() => {
    if (inflight.get(key) === promise) inflight.delete(key);
  });
  inflight.set(key, promise);
  return promise;
};

const loadTokens = async (
  chainId: number,
  address: string,
  read: (chainId: number, address: string) => Promise<unknown>,
): Promise<EvmTokenListView> => {
  try {
    const payload = await read(chainId, address);
    const tokens = parseDiscoveredErc20s(payload, {chainId, address});
    if (!tokens) {
      return {status: 'stale', chainId, address};
    }
    const entry = await writeDiscoveredErc20s(address, chainId, tokens);
    return {
      status: 'fresh',
      tokens: entry.response,
      updatedAt: entry.updatedAt,
      chainId,
      address,
    };
  } catch {
    const cached = await readDiscoveredErc20s(address, chainId);
    if (cached) {
      return {
        status: 'cached',
        tokens: cached.response,
        updatedAt: cached.updatedAt,
        chainId,
        address,
      };
    }
    return {status: 'unavailable', chainId, address};
  }
};

export const resetDiscoveredErc20sForTests = () => {
  inflight.clear();
  memory.clear();
};
