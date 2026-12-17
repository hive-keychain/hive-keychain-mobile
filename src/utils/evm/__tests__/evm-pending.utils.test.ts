import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  getActiveNonceBlockers,
  loadEvmPendingTxs,
  saveEvmPendingTx,
} from '../evm-pending.utils';

describe('evm-pending.utils', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('persists pending txs and reports nonce blockers', async () => {
    const record = {
      id: 'evm_1',
      from: '0xAbc',
      to: '0xDef',
      valueWei: '1',
      chainId: 11155111,
      nonce: 3,
      hash: '0xhash',
      status: 'pending' as const,
      createdAt: 1,
      updatedAt: 1,
    };
    await saveEvmPendingTx(record);
    const loaded = await loadEvmPendingTxs();
    expect(loaded).toHaveLength(1);
    const blockers = await getActiveNonceBlockers('0xabc', 11155111);
    expect(blockers).toHaveLength(1);
    expect(blockers[0].nonce).toBe(3);
    expect(await getActiveNonceBlockers('0xabc', 1)).toHaveLength(0);
    expect(await getActiveNonceBlockers('0xother', 11155111)).toHaveLength(0);
  });
});
