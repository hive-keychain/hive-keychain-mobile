import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  consumeEvmUiIntent,
  setEvmUiIntent,
  subscribeEvmUiIntent,
} from '../evm-ui-intent.utils';

describe('evm-ui-intent.utils', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('stores and consumes a one-shot intent', async () => {
    await setEvmUiIntent('manage');
    await expect(consumeEvmUiIntent()).resolves.toBe('manage');
    await expect(consumeEvmUiIntent()).resolves.toBeNull();
  });

  it('notifies live subscribers when already on EVM', async () => {
    const seen: string[] = [];
    const unsubscribe = subscribeEvmUiIntent((intent) => {
      seen.push(intent);
    });
    await setEvmUiIntent('export');
    expect(seen).toEqual(['export']);
    unsubscribe();
  });

  it('rejects unknown stored values', async () => {
    await AsyncStorage.setItem('evm_ui_intent', 'nope');
    await expect(consumeEvmUiIntent()).resolves.toBeNull();
  });
});
