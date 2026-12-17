import {EvmNetwork} from '../evm-network.utils';
import {
  getEvmNetworkCoverage,
  matchesEvmAccountChain,
} from '../evm-network-coverage.utils';

const catalog: EvmNetwork = {
  chainId: 11155111,
  name: 'Sepolia',
  symbol: 'ETH',
  decimals: 18,
  rpcUrl: 'https://sepolia.example',
  explorerUrl: 'https://sepolia.etherscan.io',
  testnet: true,
};

const custom: EvmNetwork = {
  ...catalog,
  chainId: 999,
  name: 'Local',
  custom: true,
};

describe('EVM network coverage', () => {
  it('treats a catalog chain as indexed and keeps native reads on RPC', () => {
    expect(getEvmNetworkCoverage(catalog)).toEqual({
      indexed: true,
      chainMetadata: 'light_node',
      nativeBalance: 'rpc',
      nativeSend: 'rpc',
      pending: 'rpc',
      tokenDiscovery: 'light_node',
      activity: 'light_node',
    });
  });

  it('keeps a custom chain on RPC and without Light Node account data', () => {
    const coverage = getEvmNetworkCoverage(custom);
    expect(coverage.indexed).toBe(false);
    expect(coverage.chainMetadata).toBe('rpc');
    expect(coverage.nativeBalance).toBe('rpc');
    expect(coverage.tokenDiscovery).toBe('unavailable');
    expect(coverage.activity).toBe('unavailable');
  });

  it('matches a read only for the same account and chain', () => {
    const expected = {chainId: 1, address: '0xAbC'};
    expect(
      matchesEvmAccountChain(expected, {chainId: 1, address: '0xabc'}),
    ).toBe(true);
    expect(
      matchesEvmAccountChain(expected, {chainId: 10, address: '0xabc'}),
    ).toBe(false);
    expect(
      matchesEvmAccountChain(expected, {chainId: 1, address: '0xdef'}),
    ).toBe(false);
  });
});
