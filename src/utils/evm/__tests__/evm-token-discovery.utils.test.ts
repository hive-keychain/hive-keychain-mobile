import AsyncStorage from '@react-native-async-storage/async-storage';
import {EvmNetwork} from '../evm-network.utils';
import {
  parseDiscoveredErc20s,
  refreshDiscoveredErc20s,
  resetDiscoveredErc20sForTests,
} from '../evm-token-discovery.utils';

const network: EvmNetwork = {
  chainId: 1,
  name: 'Ethereum',
  symbol: 'ETH',
  decimals: 18,
  rpcUrl: 'https://rpc.example',
  explorerUrl: 'https://etherscan.io',
};

const custom: EvmNetwork = {...network, chainId: 999, custom: true};

const payload = {
  address: '0xAbC0000000000000000000000000000000000001',
  chainId: '1',
  tokens: [
    {
      type: 'NATIVE',
      symbol: 'ETH',
      name: 'Ether',
    },
    {
      type: 'ERC20',
      contractAddress: '0x1111111111111111111111111111111111111111',
      symbol: 'USDC',
      name: 'USD Coin',
      decimals: 6,
      formattedBalance: '12.5',
      verifiedContract: true,
      possibleSpam: false,
    },
    {
      type: 'ERC20',
      contractAddress: '0x2222222222222222222222222222222222222222',
      symbol: 'SPAM',
      name: 'Spam',
      decimals: 18,
      balance: '1',
      verifiedContract: true,
      possibleSpam: true,
    },
    {
      type: 'ERC20',
      contractAddress: '0x3333333333333333333333333333333333333333',
      symbol: 'UNK',
      name: 'Unknown',
      decimals: 18,
      formattedBalance: '4',
      verifiedContract: false,
      possibleSpam: false,
    },
  ],
};

describe('ERC-20 discovery', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    resetDiscoveredErc20sForTests();
  });

  it('keeps verified ERC-20s and drops native, spam, and unverified rows', () => {
    const tokens = parseDiscoveredErc20s(payload, {
      chainId: 1,
      address: '0xabc0000000000000000000000000000000000001',
    });
    expect(tokens?.map((token) => token.symbol)).toEqual(['USDC']);
    expect(tokens?.[0].display).toBe('12.5');
  });

  it('rejects a payload for another chain', () => {
    expect(
      parseDiscoveredErc20s(payload, {
        chainId: 10,
        address: payload.address,
      }),
    ).toBeNull();
  });

  it('does not discover tokens on a custom chain', async () => {
    let calls = 0;
    const view = await refreshDiscoveredErc20s(custom, payload.address, async () => {
      calls += 1;
      return payload;
    });
    expect(view.status).toBe('unsupported');
    expect(calls).toBe(0);
  });

  it('keeps the last list when discovery fails', async () => {
    await refreshDiscoveredErc20s(network, payload.address, async () => payload);
    const next = await refreshDiscoveredErc20s(network, payload.address, async () => {
      throw new Error('offline');
    });
    expect(next.status).toBe('cached');
    if (next.status === 'cached') {
      expect(next.tokens.map((token) => token.symbol)).toEqual(['USDC']);
    }
  });

  it('does not replace the list with another chain’s payload', async () => {
    await refreshDiscoveredErc20s(network, payload.address, async () => payload);
    const next = await refreshDiscoveredErc20s(network, payload.address, async () => ({
      ...payload,
      chainId: '10',
      tokens: [
        {
          type: 'ERC20',
          contractAddress: '0x4444444444444444444444444444444444444444',
          symbol: 'OTHER',
          name: 'Other',
          decimals: 18,
          formattedBalance: '9',
          verifiedContract: true,
          possibleSpam: false,
        },
      ],
    }));
    expect(next.status).toBe('stale');
    const kept = await refreshDiscoveredErc20s(network, payload.address, async () => {
      throw new Error('offline');
    });
    expect(kept.status).toBe('cached');
    if (kept.status === 'cached') {
      expect(kept.tokens.map((token) => token.symbol)).toEqual(['USDC']);
    }
  });
});
