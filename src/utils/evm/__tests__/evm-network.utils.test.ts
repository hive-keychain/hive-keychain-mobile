import AsyncStorage from '@react-native-async-storage/async-storage';
import {KeychainStorageKeyEnum} from 'src/enums/keychainStorageKey.enum';
import {
  PROVISIONAL_EVM_NETWORK,
  ensureSelectedEvmNetwork,
  getEvmExplorerTxUrl,
  getSelectedEvmNetwork,
  selectEvmNetwork,
} from '../evm-network.utils';

describe('evm-network.utils', () => {
  afterEach(async () => {
    await AsyncStorage.removeItem(KeychainStorageKeyEnum.EVM_ACTIVE_NETWORK);
    await selectEvmNetwork(PROVISIONAL_EVM_NETWORK.chainId);
  });

  it('defaults to Sepolia', () => {
    expect(getSelectedEvmNetwork().chainId).toBe(11155111);
    expect(getSelectedEvmNetwork().testnet).toBe(true);
  });

  it('persists a network choice and restores it', async () => {
    await selectEvmNetwork(1);
    expect(getSelectedEvmNetwork().name).toBe('Ethereum');
    expect(getEvmExplorerTxUrl('0xabc')).toBe('https://etherscan.io/tx/0xabc');

    await ensureSelectedEvmNetwork();
    expect(getSelectedEvmNetwork().chainId).toBe(1);
  });

  it('ignores an unknown chain id', async () => {
    await selectEvmNetwork(999999);
    expect(getSelectedEvmNetwork().chainId).toBe(
      PROVISIONAL_EVM_NETWORK.chainId,
    );
  });
});
