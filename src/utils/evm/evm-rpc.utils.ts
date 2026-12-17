import AsyncStorage from '@react-native-async-storage/async-storage';
import {FetchRequest, JsonRpcProvider} from 'ethers';
import {
  matchesRpcChainId,
  toHexChainId,
} from 'hive-keychain-commons/lib/evm/chain-id.utils';
import {isEvmRpcInfrastructureFailure} from 'hive-keychain-commons/lib/evm/rpc-failure.utils';
import {createRpcUrlPredicates} from 'hive-keychain-commons/lib/evm/rpc-url.utils';
import {KeychainStorageKeyEnum} from 'src/enums/keychainStorageKey.enum';
import {
  EvmNetwork,
  listEvmRpcUrls,
  PROVISIONAL_EVM_NETWORK,
} from './evm-network.utils';

/**
 * Sepolia RPC used only when a caller does not pass the selected network.
 * Discovery and balance pass the active catalog network.
 */
export const PROVISIONAL_EVM_DISCOVERY_RPC_URL = PROVISIONAL_EVM_NETWORK.rpcUrl;

/** Match the extension derive-wallet balance probe timeout. */
const BALANCE_TIMEOUT_MS = 2_000;
const CHAIN_ID_PROBE_TIMEOUT_MS = 2_000;
const RPC_REQUEST_TIMEOUT_MS = 8_000;

const {isValidHttpOrHttpsRpcUrl, isHttpRpcUrl} = createRpcUrlPredicates(URL);

const ACTIVE_RPCS_KEY = KeychainStorageKeyEnum.EVM_ACTIVE_RPCS;
const CUSTOM_RPCS_KEY = KeychainStorageKeyEnum.EVM_CUSTOM_RPCS;
const RPC_AUTO_KEY = KeychainStorageKeyEnum.EVM_RPC_AUTO;

export type EvmRpcEndpoint = {
  url: string;
  /** Catalog or custom-chain URL. User-added endpoints can be removed. */
  isDefault: boolean;
};

export type EvmRpcEditErrorCode = 'rpc' | 'duplicate' | 'invalid_chain';

export class EvmRpcEditError extends Error {
  readonly code: EvmRpcEditErrorCode;

  constructor(code: EvmRpcEditErrorCode) {
    super(code);
    this.name = 'EvmRpcEditError';
    this.code = code;
  }
}

const readStringListMap = async (
  key: string,
): Promise<Record<string, string[]>> => {
  const raw = await AsyncStorage.getItem(key);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const lists: Record<string, string[]> = {};
    for (const [chainId, value] of Object.entries(parsed ?? {})) {
      if (!Array.isArray(value)) continue;
      const urls = value.filter(
        (item): item is string =>
          typeof item === 'string' && isValidHttpOrHttpsRpcUrl(item),
      );
      if (urls.length > 0) lists[chainId] = urls;
    }
    return lists;
  } catch {
    return {};
  }
};

export const createEvmJsonRpcProvider = (
  rpcUrl: string,
  chainId: number,
): JsonRpcProvider => {
  const connection = new FetchRequest(rpcUrl);
  connection.timeout = RPC_REQUEST_TIMEOUT_MS;
  connection.setThrottleParams({maxAttempts: 1});
  return new JsonRpcProvider(connection, chainId, {staticNetwork: true});
};

/** Ask the endpoint which chain it serves. Null means it did not answer. */
export const probeEvmRpcChainId = async (
  rpcUrl: string,
): Promise<unknown> => {
  const provider = new JsonRpcProvider(rpcUrl);
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      provider.send('eth_chainId', []),
      new Promise<null>((resolve) => {
        timeoutId = setTimeout(() => resolve(null), CHAIN_ID_PROBE_TIMEOUT_MS);
      }),
    ]);
  } catch {
    return null;
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
    try {
      provider.destroy();
    } catch {
      // The probe result is what matters.
    }
  }
};

const readActiveRpc = async (chainId: number): Promise<string | null> => {
  const raw = await AsyncStorage.getItem(ACTIVE_RPCS_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const url = parsed[String(chainId)];
    return typeof url === 'string' ? url : null;
  } catch {
    return null;
  }
};

const writeActiveRpc = async (chainId: number, rpcUrl: string) => {
  let parsed: Record<string, string> = {};
  const raw = await AsyncStorage.getItem(ACTIVE_RPCS_KEY);
  if (raw) {
    try {
      const value = JSON.parse(raw) as Record<string, unknown>;
      if (value && typeof value === 'object') {
        for (const [key, item] of Object.entries(value)) {
          if (typeof item === 'string') parsed[key] = item;
        }
      }
    } catch {
      parsed = {};
    }
  }
  if (parsed[String(chainId)] === rpcUrl) return;
  parsed[String(chainId)] = rpcUrl;
  await AsyncStorage.setItem(ACTIVE_RPCS_KEY, JSON.stringify(parsed));
};

export const getEvmRpcAuto = async (chainId: number): Promise<boolean> => {
  const raw = await AsyncStorage.getItem(RPC_AUTO_KEY);
  if (!raw) return true;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const value = parsed[String(chainId)];
    return typeof value === 'boolean' ? value : true;
  } catch {
    return true;
  }
};

export const setEvmRpcAuto = async (chainId: number, enabled: boolean) => {
  let parsed: Record<string, boolean> = {};
  const raw = await AsyncStorage.getItem(RPC_AUTO_KEY);
  if (raw) {
    try {
      const value = JSON.parse(raw) as Record<string, unknown>;
      for (const [key, item] of Object.entries(value ?? {})) {
        if (typeof item === 'boolean') parsed[key] = item;
      }
    } catch {
      parsed = {};
    }
  }
  parsed[String(chainId)] = enabled;
  await AsyncStorage.setItem(RPC_AUTO_KEY, JSON.stringify(parsed));
};

/** Catalog endpoints plus RPCs the user added for this chain. */
export const listEvmRpcEndpoints = async (
  network: EvmNetwork,
): Promise<EvmRpcEndpoint[]> => {
  const defaults = listEvmRpcUrls(network);
  const custom = (await readStringListMap(CUSTOM_RPCS_KEY))[
    String(network.chainId)
  ] ?? [];
  const seen = new Set<string>();
  const endpoints: EvmRpcEndpoint[] = [];
  for (const url of [...defaults, ...custom]) {
    const key = url.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    endpoints.push({url, isDefault: defaults.includes(url)});
  }
  return endpoints;
};

const orderedRpcUrls = async (network: EvmNetwork): Promise<string[]> => {
  const endpoints = await listEvmRpcEndpoints(network);
  const urls = endpoints.map((endpoint) => endpoint.url);
  if (urls.length === 0) return [];
  const active = await readActiveRpc(network.chainId);
  const first = active && urls.includes(active) ? active : urls[0];
  const auto = await getEvmRpcAuto(network.chainId);
  if (!auto) return [first];
  return [first, ...urls.filter((url) => url !== first)];
};

export const getActiveEvmRpcUrl = async (
  network: EvmNetwork,
): Promise<string | null> => {
  const endpoints = await listEvmRpcEndpoints(network);
  if (endpoints.length === 0) return null;
  const active = await readActiveRpc(network.chainId);
  if (active && endpoints.some((endpoint) => endpoint.url === active)) {
    return active;
  }
  return endpoints[0].url;
};

export const setActiveEvmRpc = async (network: EvmNetwork, rpcUrl: string) => {
  const endpoints = await listEvmRpcEndpoints(network);
  if (!endpoints.some((endpoint) => endpoint.url === rpcUrl)) return;
  await writeActiveRpc(network.chainId, rpcUrl);
};

/**
 * Add an endpoint after it reports this network's chain ID.
 * HTTP is allowed; the screen warns before calling this.
 */
export const addEvmCustomRpc = async (
  network: EvmNetwork,
  rpcUrl: string,
  options?: {
    setActive?: boolean;
    probe?: (rpcUrl: string) => Promise<unknown>;
  },
): Promise<void> => {
  const url = rpcUrl.trim();
  if (!isValidHttpOrHttpsRpcUrl(url)) {
    throw new EvmRpcEditError('rpc');
  }
  const endpoints = await listEvmRpcEndpoints(network);
  if (endpoints.some((endpoint) => endpoint.url.toLowerCase() === url.toLowerCase())) {
    throw new EvmRpcEditError('duplicate');
  }
  const probe = options?.probe ?? probeEvmRpcChainId;
  const expected = toHexChainId(network.chainId);
  let reported: unknown;
  try {
    reported = await probe(url);
  } catch {
    throw new EvmRpcEditError('invalid_chain');
  }
  if (
    typeof reported !== 'string' ||
    !expected ||
    !matchesRpcChainId(reported, expected)
  ) {
    throw new EvmRpcEditError('invalid_chain');
  }
  const lists = await readStringListMap(CUSTOM_RPCS_KEY);
  const key = String(network.chainId);
  lists[key] = [...(lists[key] ?? []), url];
  await AsyncStorage.setItem(CUSTOM_RPCS_KEY, JSON.stringify(lists));
  if (options?.setActive) {
    await writeActiveRpc(network.chainId, url);
  }
};

export const removeEvmCustomRpc = async (
  network: EvmNetwork,
  rpcUrl: string,
): Promise<void> => {
  const defaults = new Set(listEvmRpcUrls(network));
  if (defaults.has(rpcUrl)) return;
  const active = await readActiveRpc(network.chainId);
  if (active === rpcUrl) return;
  const lists = await readStringListMap(CUSTOM_RPCS_KEY);
  const key = String(network.chainId);
  const next = (lists[key] ?? []).filter((url) => url !== rpcUrl);
  if (next.length > 0) lists[key] = next;
  else delete lists[key];
  await AsyncStorage.setItem(CUSTOM_RPCS_KEY, JSON.stringify(lists));
};

export const isInsecureEvmRpcUrl = (rpcUrl: string): boolean =>
  isHttpRpcUrl(rpcUrl.trim());

/**
 * Run a read against the network's endpoints. With automatic switching on,
 * a chain-id mismatch or a transport failure tries the next URL. With it
 * off, only the selected URL is used. Broadcast still submits once.
 */
export const runWithEvmRpcFailover = async <T>(
  network: EvmNetwork,
  run: (rpcUrl: string) => Promise<T>,
  probe: (rpcUrl: string) => Promise<unknown> = probeEvmRpcChainId,
): Promise<T> => {
  const expected = toHexChainId(network.chainId);
  if (!expected) {
    throw new Error('evm_chain_mismatch');
  }
  const ordered = await orderedRpcUrls(network);
  if (ordered.length === 0) {
    throw new Error('evm_rpc_unavailable');
  }

  let sawMismatch = false;
  for (const rpcUrl of ordered) {
    let reported: unknown;
    try {
      reported = await probe(rpcUrl);
    } catch (error) {
      if (isEvmRpcInfrastructureFailure(error)) continue;
      throw error;
    }
    if (typeof reported !== 'string' || reported.trim() === '') {
      continue;
    }
    if (!matchesRpcChainId(reported, expected)) {
      sawMismatch = true;
      continue;
    }
    try {
      const result = await run(rpcUrl);
      try {
        await writeActiveRpc(network.chainId, rpcUrl);
      } catch {
        // The successful read still stands.
      }
      return result;
    } catch (error) {
      if (!isEvmRpcInfrastructureFailure(error)) throw error;
    }
  }

  if (sawMismatch) {
    throw new Error('evm_chain_mismatch');
  }
  throw new Error('evm_rpc_unavailable');
};

export const readEvmAddressBalance = async (
  rpcUrl: string,
  address: string,
  chainId: number,
): Promise<bigint> => {
  const provider = createEvmJsonRpcProvider(rpcUrl, chainId);
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      provider.getBalance(address),
      new Promise<never>((_, reject) => {
        timeoutId = setTimeout(
          () => reject(new Error('evm_discovery_rpc_timeout')),
          BALANCE_TIMEOUT_MS,
        );
      }),
    ]);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
    try {
      provider.destroy();
    } catch {
      // Balance result is already settled.
    }
  }
};

export const createEvmBalanceReader = (
  rpcUrl: string = PROVISIONAL_EVM_DISCOVERY_RPC_URL,
  chainId: number = PROVISIONAL_EVM_NETWORK.chainId,
) => {
  return (address: string): Promise<bigint> =>
    readEvmAddressBalance(rpcUrl, address, chainId);
};
