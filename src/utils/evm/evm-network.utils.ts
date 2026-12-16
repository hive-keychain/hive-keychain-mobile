import AsyncStorage from '@react-native-async-storage/async-storage';
import {KeychainStorageKeyEnum} from 'src/enums/keychainStorageKey.enum';

/**
 * Bundled EVM networks for the chain switcher.
 * The extension loads its full catalog from the light node; this is the
 * mobile set until that fetch and custom chains land. Sepolia stays the
 * default so existing DEV balances keep working.
 */
export type EvmNetwork = {
  chainId: number;
  name: string;
  symbol: string;
  decimals: number;
  rpcUrl: string;
  explorerUrl: string;
  testnet?: boolean;
};

export const EVM_NETWORKS: EvmNetwork[] = [
  {
    chainId: 1,
    name: 'Ethereum',
    symbol: 'ETH',
    decimals: 18,
    rpcUrl: 'https://ethereum-rpc.publicnode.com',
    explorerUrl: 'https://etherscan.io',
  },
  {
    chainId: 11155111,
    name: 'Sepolia',
    symbol: 'SEP',
    decimals: 18,
    rpcUrl: 'https://ethereum-sepolia-rpc.publicnode.com',
    explorerUrl: 'https://sepolia.etherscan.io',
    testnet: true,
  },
  {
    chainId: 8453,
    name: 'Base',
    symbol: 'ETH',
    decimals: 18,
    rpcUrl: 'https://base-rpc.publicnode.com',
    explorerUrl: 'https://basescan.org',
  },
  {
    chainId: 137,
    name: 'Polygon',
    symbol: 'POL',
    decimals: 18,
    rpcUrl: 'https://polygon-bor-rpc.publicnode.com',
    explorerUrl: 'https://polygonscan.com',
  },
  {
    chainId: 42161,
    name: 'Arbitrum',
    symbol: 'ETH',
    decimals: 18,
    rpcUrl: 'https://arbitrum-one-rpc.publicnode.com',
    explorerUrl: 'https://arbiscan.io',
  },
  {
    chainId: 56,
    name: 'BNB Smart Chain',
    symbol: 'BNB',
    decimals: 18,
    rpcUrl: 'https://bsc-rpc.publicnode.com',
    explorerUrl: 'https://bscscan.com',
  },
];

export const PROVISIONAL_EVM_NETWORK =
  EVM_NETWORKS.find((network) => network.chainId === 11155111) ??
  EVM_NETWORKS[0];

const STORAGE_KEY = KeychainStorageKeyEnum.EVM_ACTIVE_NETWORK;

let selected: EvmNetwork = PROVISIONAL_EVM_NETWORK;
let selectionVersion = 0;
const listeners = new Set<(network: EvmNetwork) => void>();

export const getEvmNetworkByChainId = (
  chainId: number,
): EvmNetwork | undefined =>
  EVM_NETWORKS.find((network) => network.chainId === chainId);

export const getSelectedEvmNetwork = (): EvmNetwork => selected;

const notify = () => {
  listeners.forEach((listener) => listener(selected));
};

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
  const saved = await AsyncStorage.getItem(STORAGE_KEY);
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

export const selectEvmNetwork = async (
  chainId: number,
): Promise<EvmNetwork> => {
  const network = getEvmNetworkByChainId(chainId);
  if (!network) {
    return selected;
  }
  selectionVersion += 1;
  selected = network;
  await AsyncStorage.setItem(STORAGE_KEY, String(network.chainId));
  notify();
  return network;
};

export const getEvmExplorerTxUrl = (
  hash: string,
  network: EvmNetwork = selected,
): string => `${network.explorerUrl}/tx/${hash}`;

export const getEvmExplorerAddressUrl = (
  address: string,
  network: EvmNetwork = selected,
): string => `${network.explorerUrl}/address/${address}`;
