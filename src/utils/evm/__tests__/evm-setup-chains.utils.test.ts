import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  addEvmChainToSetup,
  ensureEvmSetupChains,
  getEvmSetupChainIds,
  removeEvmChainFromSetup,
  resetEvmSetupChainsForTests,
} from '../evm-setup-chains.utils';

describe('enabled EVM chains', () => {
  beforeEach(async () => {
    resetEvmSetupChainsForTests();
    await AsyncStorage.clear();
  });

  it('keeps chains in the order they were enabled', async () => {
    await addEvmChainToSetup(11155111);
    await addEvmChainToSetup(1);
    await addEvmChainToSetup(11155111);
    expect(getEvmSetupChainIds()).toEqual([11155111, 1]);
    resetEvmSetupChainsForTests();
    expect(await ensureEvmSetupChains()).toEqual([11155111, 1]);
  });

  it('removes a chain without changing the rest of the order', async () => {
    await addEvmChainToSetup(1);
    await addEvmChainToSetup(56);
    await removeEvmChainFromSetup(1);
    expect(getEvmSetupChainIds()).toEqual([56]);
  });
});
