import {EvmNetwork} from './evm-network.utils';

export type EvmAccountChain = {
  chainId: number;
  address: string;
};

/**
 * Catalog chains are indexed: Light Node supplies the chain list, and later
 * token and history reads belong there. Custom chains are RPC-only.
 * Native balance, send, and pending receipts always use RPC.
 */
export type EvmNetworkCoverage = {
  indexed: boolean;
  chainMetadata: 'light_node' | 'rpc';
  nativeBalance: 'rpc';
  nativeSend: 'rpc';
  pending: 'rpc';
  tokenDiscovery: 'light_node' | 'unavailable';
  activity: 'light_node' | 'unavailable';
};

export const getEvmNetworkCoverage = (
  network: EvmNetwork,
): EvmNetworkCoverage => {
  const indexed = network.custom !== true;
  return {
    indexed,
    chainMetadata: indexed ? 'light_node' : 'rpc',
    nativeBalance: 'rpc',
    nativeSend: 'rpc',
    pending: 'rpc',
    tokenDiscovery: indexed ? 'light_node' : 'unavailable',
    activity: indexed ? 'light_node' : 'unavailable',
  };
};

export const matchesEvmAccountChain = (
  expected: EvmAccountChain,
  actual: EvmAccountChain,
): boolean =>
  expected.chainId === actual.chainId &&
  expected.address.toLowerCase() === actual.address.toLowerCase();
