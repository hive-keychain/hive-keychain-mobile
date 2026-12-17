import AsyncStorage from '@react-native-async-storage/async-storage';
import {EvmNativeBalanceRead} from 'actions/evmWallet';
import {
  peekCachedEvmNativeBalance,
  readCachedEvmNativeBalance,
  refreshEvmNativeBalance,
  resetEvmNativeBalanceCacheForTests,
} from '../evm-balance-cache.utils';

const readOf = (
  partial: Partial<EvmNativeBalanceRead> & Pick<EvmNativeBalanceRead, 'chainId'>,
): EvmNativeBalanceRead => ({
  ok: true,
  address: '0xabc',
  display: '1.5',
  wei: 1500000000000000000n,
  ...partial,
});

describe('EVM native balance cache', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    resetEvmNativeBalanceCacheForTests();
  });

  it('stores a successful read for that account and chain, including zero', async () => {
    const saved = await refreshEvmNativeBalance('0xAbC', 1, async () =>
      readOf({chainId: 1, display: '0', wei: 0n}),
    );
    expect(saved.status).toBe('fresh');
    const cached = await readCachedEvmNativeBalance('0xabc', 1);
    expect(cached?.display).toBe('0');
    expect(peekCachedEvmNativeBalance('0xabc', 1)?.display).toBe('0');
    expect(await readCachedEvmNativeBalance('0xabc', 10)).toBeNull();
    expect(await readCachedEvmNativeBalance('0xdef', 1)).toBeNull();
  });

  it('keeps the last success when the next read fails', async () => {
    await refreshEvmNativeBalance('0xabc', 1, async () =>
      readOf({chainId: 1, display: '2'}),
    );
    const next = await refreshEvmNativeBalance('0xabc', 1, async () =>
      readOf({chainId: 1, ok: false, display: undefined, wei: undefined}),
    );
    expect(next.status).toBe('cached');
    if (next.status === 'cached') expect(next.balance.display).toBe('2');
  });

  it('does not store a read for a different chain', async () => {
    await refreshEvmNativeBalance('0xabc', 1, async () =>
      readOf({chainId: 1, display: '2'}),
    );
    const next = await refreshEvmNativeBalance('0xabc', 1, async () =>
      readOf({chainId: 10, display: '9'}),
    );
    expect(next.status).toBe('stale');
    expect((await readCachedEvmNativeBalance('0xabc', 1))?.display).toBe('2');
    expect(await readCachedEvmNativeBalance('0xabc', 10)).toBeNull();
  });

  it('shares one in-flight read for the same account and chain', async () => {
    let calls = 0;
    const read = async (): Promise<EvmNativeBalanceRead> => {
      calls += 1;
      await new Promise((resolve) => setTimeout(resolve, 20));
      return readOf({chainId: 1});
    };
    const [first, second] = await Promise.all([
      refreshEvmNativeBalance('0xabc', 1, read),
      refreshEvmNativeBalance('0xabc', 1, read),
    ]);
    expect(calls).toBe(1);
    expect(first.status).toBe('fresh');
    expect(second.status).toBe('fresh');
  });

  it('reports unavailable when there has never been a success', async () => {
    const next = await refreshEvmNativeBalance('0xabc', 1, async () =>
      readOf({chainId: 1, ok: false, display: undefined, wei: undefined}),
    );
    expect(next.status).toBe('unavailable');
  });
});