import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  matchesRpcChainId,
  normalizeEvmChainIdInput,
  toDecimalChainId,
  toHexChainId,
} from 'hive-keychain-commons/lib/evm/chain-id.utils';
import {createRpcUrlPredicates} from 'hive-keychain-commons/lib/evm/rpc-url.utils';
import {KeychainStorageKeyEnum} from 'src/enums/keychainStorageKey.enum';
import {
  addEvmChainToSetup,
  removeEvmChainFromSetup,
  resetEvmSetupChainsForTests,
} from './evm-setup-chains.utils';

const {isValidHttpOrHttpsRpcUrl} = createRpcUrlPredicates(URL);

/**
 * Same Light Node catalog the extension loads. The bundled list is the
 * fallback when the request and the saved copy both fail. Sepolia stays
 * the default so a new install does not open on mainnet.
 */
const LIGHT_NODE_CHAINS_URL = 'https://evm.hive-keychain.com/chains';
const CATALOG_TIMEOUT_MS = 8000;

export type EvmNetwork = {
  chainId: number;
  name: string;
  symbol: string;
  decimals: number;
  /** Preferred endpoint. Failover tries `rpcUrls` after this one. */
  rpcUrl: string;
  /** Catalog endpoints, default RPCs first. Omitted on older cached rows. */
  rpcUrls?: string[];
  explorerUrl: string;
  testnet?: boolean;
  /**
   * Added by the user. Catalog chains with the same id take precedence.
   * A custom chain is not indexed, so token discovery and history stay off.
   */
  custom?: boolean;
};

const bundledNetwork = (
  network: Omit<EvmNetwork, 'decimals' | 'rpcUrl'> & {rpcUrls: string[]},
): EvmNetwork => ({
  decimals: 18,
  ...network,
  rpcUrl: network.rpcUrls[0],
});

/** Snapshot of the Light Node EVM catalog, used only as the last resort. */
export const EVM_NETWORKS: EvmNetwork[] = [
  bundledNetwork({
    chainId: 1,
    name: 'Ethereum',
    symbol: 'ETH',
    explorerUrl: 'https://etherscan.io',
    rpcUrls: [
      'https://ethereum-rpc.publicnode.com',
      'https://eth.api.pocket.network',
      'https://eth.drpc.org',
    ],
  }),
  bundledNetwork({
    chainId: 11155111,
    name: 'Sepolia',
    symbol: 'ETH',
    explorerUrl: 'https://sepolia.etherscan.io',
    testnet: true,
    rpcUrls: [
      'https://ethereum-sepolia-rpc.publicnode.com',
      'https://eth-sepolia-testnet.api.pocket.network',
    ],
  }),
  bundledNetwork({
    chainId: 56,
    name: 'Binance Smart Chain',
    symbol: 'BNB',
    explorerUrl: 'https://bscscan.com',
    rpcUrls: [
      'https://bsc-dataseed.bnbchain.org',
      'https://bsc-dataseed-public.bnbchain.org',
      'https://bsc.nodereal.io',
      'https://bsc.api.pocket.network',
      'https://bsc.drpc.org',
    ],
  }),
  bundledNetwork({
    chainId: 43114,
    name: 'Avalanche C-Chain',
    symbol: 'AVAX',
    explorerUrl: 'https://snowtrace.io',
    rpcUrls: [
      'https://avalanche-c-chain-rpc.publicnode.com',
      'https://avax.api.pocket.network',
      'https://avalanche.drpc.org',
    ],
  }),
  bundledNetwork({
    chainId: 43113,
    name: 'Avalanche Fuji',
    symbol: 'AVAX',
    explorerUrl: 'https://testnet.snowtrace.io',
    testnet: true,
    rpcUrls: [
      'https://avalanche-fuji-c-chain-rpc.publicnode.com',
      'https://avalanche-fuji.drpc.org',
    ],
  }),
  bundledNetwork({
    chainId: 42161,
    name: 'Arbitrum One',
    symbol: 'ETH',
    explorerUrl: 'http://arbitrum.blockscout.com',
    rpcUrls: [
      'https://arbitrum-one-rpc.publicnode.com',
      'https://arb-one.api.pocket.network',
      'https://arbitrum.drpc.org',
    ],
  }),
  bundledNetwork({
    chainId: 421614,
    name: 'Arbitrum Sepolia',
    symbol: 'ETH',
    explorerUrl: 'https://arbitrum-sepolia.blockscout.com',
    testnet: true,
    rpcUrls: [
      'https://arbitrum-sepolia-rpc.publicnode.com',
      'https://arb-sepolia-testnet.api.pocket.network',
      'https://arbitrum-sepolia.drpc.org',
    ],
  }),
  bundledNetwork({
    chainId: 8453,
    name: 'Base',
    symbol: 'ETH',
    explorerUrl: 'https://base.blockscout.com',
    rpcUrls: [
      'https://base-rpc.publicnode.com',
      'https://base.api.pocket.network',
      'https://base.drpc.org',
    ],
  }),
  bundledNetwork({
    chainId: 84532,
    name: 'Base Sepolia',
    symbol: 'ETH',
    explorerUrl: 'https://base-sepolia.blockscout.com',
    testnet: true,
    rpcUrls: [
      'https://base-sepolia-rpc.publicnode.com',
      'https://base-sepolia-testnet.api.pocket.network',
      'https://base-sepolia.drpc.org',
    ],
  }),
  bundledNetwork({
    chainId: 11155420,
    name: 'Optimism Sepolia',
    symbol: 'ETH',
    explorerUrl: 'https://testnet-explorer.optimism.io',
    testnet: true,
    rpcUrls: [
      'https://optimism-sepolia-rpc.publicnode.com',
      'https://op-sepolia-testnet.api.pocket.network',
      'https://optimism-sepolia.drpc.org',
    ],
  }),
  bundledNetwork({
    chainId: 137,
    name: 'Polygon PoS',
    symbol: 'POL',
    explorerUrl: 'https://polygon.blockscout.com',
    rpcUrls: [
      'https://polygon-bor-rpc.publicnode.com',
      'https://poly.api.pocket.network',
      'https://polygon.drpc.org',
    ],
  }),
  bundledNetwork({
    chainId: 10,
    name: 'Optimism',
    symbol: 'ETH',
    explorerUrl: 'https://explorer.optimism.io',
    rpcUrls: [
      'https://optimism-rpc.publicnode.com',
      'https://op.api.pocket.network',
      'https://optimism.drpc.org',
    ],
  }),
];

export const PROVISIONAL_EVM_NETWORK =
  EVM_NETWORKS.find((network) => network.chainId === 11155111) ??
  EVM_NETWORKS[0];

const ACTIVE_KEY = KeychainStorageKeyEnum.EVM_ACTIVE_NETWORK;
const CATALOG_KEY = KeychainStorageKeyEnum.EVM_NETWORK_CATALOG;
const CUSTOM_KEY = KeychainStorageKeyEnum.EVM_CUSTOM_NETWORKS;

let baseCatalog: EvmNetwork[] = EVM_NETWORKS;
let customNetworks: EvmNetwork[] = [];
let customRevision = 0;
let customReady = false;
let customPromise: Promise<void> | null = null;
let catalog: EvmNetwork[] = EVM_NETWORKS;
let catalogPromise: Promise<EvmNetwork[]> | null = null;
let selected: EvmNetwork = PROVISIONAL_EVM_NETWORK;
let selectionVersion = 0;
const listeners = new Set<(network: EvmNetwork) => void>();
const catalogListeners = new Set<(networks: EvmNetwork[]) => void>();

const isHttpUrl = (value: string): boolean => isValidHttpOrHttpsRpcUrl(value);

/** Default catalog endpoints first, then any saved active URL is applied by failover. */
export const listEvmRpcUrls = (network: EvmNetwork): string[] => {
  const urls = (network.rpcUrls?.length ? network.rpcUrls : [network.rpcUrl])
    .map((url) => url.trim())
    .filter(isHttpUrl);
  return [...new Set(urls)];
};

const notify = () => {
  listeners.forEach((listener) => listener(selected));
};

const notifyCatalog = () => {
  catalogListeners.forEach((listener) => listener(catalog));
};

const isSafeChainId = (chainId: number): boolean =>
  Number.isSafeInteger(chainId) && chainId > 0;

const isStoredNetwork = (value: unknown): value is EvmNetwork => {
  if (!value || typeof value !== 'object') return false;
  const network = value as EvmNetwork;
  return (
    isSafeChainId(network.chainId) &&
    typeof network.name === 'string' &&
    network.name.trim().length > 0 &&
    typeof network.symbol === 'string' &&
    network.symbol.trim().length > 0 &&
    typeof network.decimals === 'number' &&
    typeof network.rpcUrl === 'string' &&
    isHttpUrl(network.rpcUrl) &&
    typeof network.explorerUrl === 'string' &&
    (network.rpcUrls === undefined ||
      (Array.isArray(network.rpcUrls) &&
        network.rpcUrls.length > 0 &&
        network.rpcUrls.every(
          (url) => typeof url === 'string' && isHttpUrl(url),
        )))
  );
};

export const mapLightNodeChains = (payload: unknown): EvmNetwork[] => {
  if (!Array.isArray(payload)) return [];
  const seen = new Set<number>();
  const networks: EvmNetwork[] = [];

  for (const entry of payload) {
    if (!entry || typeof entry !== 'object') continue;
    const chain = entry as {
      type?: unknown;
      active?: unknown;
      name?: unknown;
      chainId?: unknown;
      mainToken?: unknown;
      testnet?: unknown;
      rpcs?: {url?: unknown; isDefault?: unknown}[];
      blockExplorer?: {url?: unknown};
    };
    if (chain.type !== 'EVM' || chain.active === false) continue;
    if (typeof chain.name !== 'string' || !chain.name.trim()) continue;
    if (typeof chain.mainToken !== 'string' || !chain.mainToken.trim()) continue;

    const decimal = toDecimalChainId(chain.chainId);
    const chainId = decimal === null ? NaN : Number(decimal);
    if (!isSafeChainId(chainId) || seen.has(chainId)) continue;

    const rpcs = Array.isArray(chain.rpcs) ? chain.rpcs : [];
    const urls = rpcs.filter(
      (rpc): rpc is {url: string; isDefault?: boolean} =>
        !!rpc && typeof rpc.url === 'string' && isHttpUrl(rpc.url.trim()),
    );
    const rpcUrls = [
      ...new Set([
        ...urls.filter((item) => item.isDefault).map((item) => item.url.trim()),
        ...urls.filter((item) => !item.isDefault).map((item) => item.url.trim()),
      ]),
    ];
    if (rpcUrls.length === 0) continue;

    const explorer =
      chain.blockExplorer &&
      typeof chain.blockExplorer.url === 'string' &&
      isHttpUrl(chain.blockExplorer.url.trim())
        ? chain.blockExplorer.url.trim()
        : '';

    seen.add(chainId);
    networks.push({
      chainId,
      name: chain.name.trim(),
      symbol: chain.mainToken.trim(),
      decimals: 18,
      rpcUrl: rpcUrls[0],
      rpcUrls,
      explorerUrl: explorer,
      ...(chain.testnet === true ? {testnet: true} : {}),
    });
  }

  return networks;
};

const readCachedCatalog = async (): Promise<EvmNetwork[] | null> => {
  const raw = await AsyncStorage.getItem(CATALOG_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    if (!parsed.every(isStoredNetwork)) return null;
    return parsed;
  } catch {
    return null;
  }
};

const publishNetworks = () => {
  const baseIds = new Set(baseCatalog.map((network) => network.chainId));
  catalog = [
    ...baseCatalog,
    ...customNetworks.filter((network) => !baseIds.has(network.chainId)),
  ];
  const version = selectionVersion;
  const refreshed = catalog.find(
    (network) => network.chainId === selected.chainId,
  );
  if (version === selectionVersion && refreshed) {
    selected = refreshed;
    notify();
  }
  notifyCatalog();
};

const applyCatalog = (networks: EvmNetwork[]) => {
  baseCatalog = networks;
  publishNetworks();
};

const readCustomNetworks = async (): Promise<EvmNetwork[]> => {
  const raw = await AsyncStorage.getItem(CUSTOM_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    if (!parsed.every(isStoredNetwork)) return [];
    return parsed.map((network) => ({...network, custom: true}));
  } catch {
    return [];
  }
};

const writeCustomNetworks = async (networks: EvmNetwork[]) => {
  customRevision += 1;
  await AsyncStorage.setItem(CUSTOM_KEY, JSON.stringify(networks));
  customNetworks = networks;
  publishNetworks();
};

/** Restore user-added chains. A write during the read wins. */
export const ensureCustomEvmNetworks = (): Promise<void> => {
  if (customReady) return Promise.resolve();
  if (!customPromise) {
    customPromise = (async () => {
      const revision = customRevision;
      const stored = await readCustomNetworks();
      if (revision !== customRevision) {
        customReady = true;
        return;
      }
      customNetworks = stored;
      customReady = true;
      publishNetworks();
      for (const network of customNetworks) {
        await addEvmChainToSetup(network.chainId);
      }
    })().catch(() => {
      customPromise = null;
      customReady = true;
    });
  }
  return customPromise;
};

/** Load the Light Node catalog once per session. Cache, then the bundle. */
export const ensureEvmNetworkCatalog = (): Promise<EvmNetwork[]> => {
  if (catalogPromise) return catalogPromise;

  catalogPromise = (async () => {
    await ensureCustomEvmNetworks();
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), CATALOG_TIMEOUT_MS);
      try {
        const response = await fetch(LIGHT_NODE_CHAINS_URL, {
          signal: controller.signal,
        });
        if (response.ok) {
          const mapped = mapLightNodeChains(await response.json());
          if (mapped.length > 0) {
            try {
              await AsyncStorage.setItem(CATALOG_KEY, JSON.stringify(mapped));
            } catch {
              // The in-memory catalog still drives this session.
            }
            applyCatalog(mapped);
            return catalog;
          }
        }
      } finally {
        clearTimeout(timer);
      }
    } catch {
      // Fall through to the saved catalog, then the bundle.
    }

    try {
      const cached = await readCachedCatalog();
      if (cached) {
        applyCatalog(cached);
        return catalog;
      }
    } catch {
      // Use the bundled snapshot.
    }

    applyCatalog(EVM_NETWORKS);
    return catalog;
  })();

  return catalogPromise;
};

export const getEvmNetworks = (): EvmNetwork[] => catalog;

export const subscribeEvmNetworks = (
  listener: (networks: EvmNetwork[]) => void,
): (() => void) => {
  catalogListeners.add(listener);
  return () => {
    catalogListeners.delete(listener);
  };
};

export const getEvmNetworkByChainId = (
  chainId: number,
): EvmNetwork | undefined =>
  catalog.find((network) => network.chainId === chainId);

export const getSelectedEvmNetwork = (): EvmNetwork => selected;

export const subscribeEvmNetwork = (
  listener: (network: EvmNetwork) => void,
): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Restore the last EVM network. A selection made during the read wins. */
export const ensureSelectedEvmNetwork = async (): Promise<EvmNetwork> => {
  const version = selectionVersion;
  const saved = await AsyncStorage.getItem(ACTIVE_KEY);
  if (version !== selectionVersion) {
    return selected;
  }
  const match = saved ? getEvmNetworkByChainId(Number(saved)) : undefined;
  if (match) {
    selected = match;
    notify();
  }
  return selected;
};

/** Catalog first, then the saved chain, so balance and send use its RPC. */
export const ensureActiveEvmNetwork = async (): Promise<EvmNetwork> => {
  await ensureEvmNetworkCatalog();
  return ensureSelectedEvmNetwork();
};

export const selectEvmNetwork = async (
  chainId: number,
): Promise<EvmNetwork> => {
  const network = getEvmNetworkByChainId(chainId);
  if (!network) {
    return selected;
  }
  selectionVersion += 1;
  selected = network;
  await AsyncStorage.setItem(ACTIVE_KEY, String(network.chainId));
  notify();
  return network;
};

export const getEvmExplorerTxUrl = (
  hash: string,
  network: EvmNetwork = selected,
): string =>
  network.explorerUrl ? `${network.explorerUrl}/tx/${hash}` : '';

export const getEvmExplorerAddressUrl = (
  address: string,
  network: EvmNetwork = selected,
): string =>
  network.explorerUrl ? `${network.explorerUrl}/address/${address}` : '';

export type CustomEvmNetworkDraft = {
  name: string;
  symbol: string;
  chainId: string;
  rpcUrls: string[];
  explorerUrl?: string;
  testnet?: boolean;
};

export type CustomEvmNetworkErrorCode =
  | 'name'
  | 'symbol'
  | 'chain_id'
  | 'rpc'
  | 'rpc_duplicate'
  | 'rpc_unreachable'
  | 'rpc_mismatch'
  | 'duplicate'
  | 'default_exists'
  | 'explorer';

export class CustomEvmNetworkError extends Error {
  readonly code: CustomEvmNetworkErrorCode;

  constructor(code: CustomEvmNetworkErrorCode) {
    super(code);
    this.name = 'CustomEvmNetworkError';
    this.code = code;
  }
};

const defaultRpcProbe = async (rpcUrl: string): Promise<unknown> => {
  const {probeEvmRpcChainId} = await import('./evm-rpc.utils');
  return probeEvmRpcChainId(rpcUrl);
};

/**
 * Save a user chain after every RPC reports the entered chain ID.
 * A catalog chain with that id is rejected instead of duplicated.
 */
export const addCustomEvmNetwork = async (
  draft: CustomEvmNetworkDraft,
  probe: (rpcUrl: string) => Promise<unknown> = defaultRpcProbe,
): Promise<EvmNetwork> => {
  await ensureCustomEvmNetworks();
  const name = draft.name.trim();
  const symbol = draft.symbol.trim();
  if (!name) throw new CustomEvmNetworkError('name');
  if (!symbol) throw new CustomEvmNetworkError('symbol');

  let chainIdHex: string;
  try {
    chainIdHex = normalizeEvmChainIdInput(draft.chainId);
  } catch {
    throw new CustomEvmNetworkError('chain_id');
  }
  const decimal = toDecimalChainId(chainIdHex);
  const chainId = decimal === null ? NaN : Number(decimal);
  if (!isSafeChainId(chainId)) throw new CustomEvmNetworkError('chain_id');

  const rpcUrls = draft.rpcUrls.map((url) => url.trim()).filter(Boolean);
  if (rpcUrls.length === 0 || rpcUrls.some((url) => !isHttpUrl(url))) {
    throw new CustomEvmNetworkError('rpc');
  }
  const seen = new Set<string>();
  for (const url of rpcUrls) {
    const key = url.toLowerCase();
    if (seen.has(key)) throw new CustomEvmNetworkError('rpc_duplicate');
    seen.add(key);
  }

  const explorerUrl = draft.explorerUrl?.trim() ?? '';
  if (explorerUrl && !isHttpUrl(explorerUrl)) {
    throw new CustomEvmNetworkError('explorer');
  }

  if (customNetworks.some((network) => network.chainId === chainId)) {
    throw new CustomEvmNetworkError('duplicate');
  }
  if (baseCatalog.some((network) => network.chainId === chainId)) {
    throw new CustomEvmNetworkError('default_exists');
  }

  const expected = toHexChainId(chainId);
  for (const rpcUrl of rpcUrls) {
    let reported: unknown;
    try {
      reported = await probe(rpcUrl);
    } catch {
      throw new CustomEvmNetworkError('rpc_unreachable');
    }
    if (typeof reported !== 'string' || !reported.trim()) {
      throw new CustomEvmNetworkError('rpc_unreachable');
    }
    if (!expected || !matchesRpcChainId(reported, expected)) {
      throw new CustomEvmNetworkError('rpc_mismatch');
    }
  }

  const network: EvmNetwork = {
    chainId,
    name,
    symbol,
    decimals: 18,
    rpcUrl: rpcUrls[0],
    rpcUrls,
    explorerUrl,
    custom: true,
    ...(draft.testnet ? {testnet: true} : {}),
  };
  await writeCustomNetworks([...customNetworks, network]);
  await addEvmChainToSetup(network.chainId);
  return network;
};

export const removeCustomEvmNetwork = async (chainId: number): Promise<void> => {
  await ensureCustomEvmNetworks();
  if (!customNetworks.some((network) => network.chainId === chainId)) return;
  const wasSelected = selected.chainId === chainId;
  await writeCustomNetworks(
    customNetworks.filter((network) => network.chainId !== chainId),
  );
  await removeEvmChainFromSetup(chainId);
  if (wasSelected) {
    await selectEvmNetwork(PROVISIONAL_EVM_NETWORK.chainId);
  }
};

/** Test hook. Production loads the catalog once and keeps it for the session. */
export const resetEvmNetworkCatalogForTests = () => {
  baseCatalog = EVM_NETWORKS;
  customNetworks = [];
  customRevision = 0;
  customReady = false;
  customPromise = null;
  catalog = EVM_NETWORKS;
  catalogPromise = null;
  selected = PROVISIONAL_EVM_NETWORK;
  selectionVersion = 0;
  resetEvmSetupChainsForTests();
};
