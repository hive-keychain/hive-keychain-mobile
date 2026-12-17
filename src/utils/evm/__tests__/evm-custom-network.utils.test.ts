import AsyncStorage from '@react-native-async-storage/async-storage';
import {toHexChainId} from 'hive-keychain-commons/lib/evm/chain-id.utils';
import {KeychainStorageKeyEnum} from 'src/enums/keychainStorageKey.enum';
import {
  CustomEvmNetworkError,
  addCustomEvmNetwork,
  getEvmNetworks,
  getSelectedEvmNetwork,
  removeCustomEvmNetwork,
  resetEvmNetworkCatalogForTests,
  selectEvmNetwork,
} from '../evm-network.utils';

const draft = {
  name: 'Local',
  symbol: 'LOC',
  chainId: '999',
  rpcUrls: ['https://rpc.example'],
  explorerUrl: 'https://explorer.example',
  testnet: true,
};

describe('custom EVM networks', () => {
  beforeEach(async () => {
    resetEvmNetworkCatalogForTests();
    await AsyncStorage.clear();
  });

  it('rejects a chain that is already in the catalog', async () => {
    const probe = jest.fn();
    await expect(
      addCustomEvmNetwork({...draft, chainId: '1'}, probe),
    ).rejects.toMatchObject({code: 'default_exists'});
    expect(probe).not.toHaveBeenCalled();
  });

  it('rejects an RPC that reports a different chain id', async () => {
    await expect(
      addCustomEvmNetwork(draft, async () => '0x1'),
    ).rejects.toBeInstanceOf(CustomEvmNetworkError);
    await expect(
      addCustomEvmNetwork(draft, async () => '0x1'),
    ).rejects.toMatchObject({code: 'rpc_mismatch'});
    expect(getEvmNetworks().some((network) => network.chainId === 999)).toBe(
      false,
    );
  });

  it('rejects an RPC that does not answer', async () => {
    await expect(
      addCustomEvmNetwork(draft, async () => null),
    ).rejects.toMatchObject({code: 'rpc_unreachable'});
  });

  it('saves a custom chain and removes it', async () => {
    const saved = await addCustomEvmNetwork(
      draft,
      async () => toHexChainId(999),
    );
    expect(saved.custom).toBe(true);
    expect(saved.rpcUrl).toBe('https://rpc.example');
    expect(getEvmNetworks().some((network) => network.chainId === 999)).toBe(
      true,
    );

    const stored = JSON.parse(
      (await AsyncStorage.getItem(
        KeychainStorageKeyEnum.EVM_CUSTOM_NETWORKS,
      )) ?? '[]',
    );
    expect(stored).toHaveLength(1);

    await selectEvmNetwork(999);
    await removeCustomEvmNetwork(999);
    expect(getEvmNetworks().some((network) => network.chainId === 999)).toBe(
      false,
    );
    expect(getSelectedEvmNetwork().chainId).toBe(11155111);
  });

  it('rejects a second custom chain with the same id', async () => {
    const probe = async () => toHexChainId(999);
    await addCustomEvmNetwork(draft, probe);
    await expect(addCustomEvmNetwork(draft, probe)).rejects.toMatchObject({
      code: 'duplicate',
    });
  });
});
