import AsyncStorage from '@react-native-async-storage/async-storage';
import {KeychainStorageKeyEnum} from 'src/enums/keychainStorageKey.enum';
import {
  EVM_NETWORKS,
  PROVISIONAL_EVM_NETWORK,
  ensureEvmNetworkCatalog,
  ensureSelectedEvmNetwork,
  getEvmExplorerTxUrl,
  getEvmNetworks,
  getSelectedEvmNetwork,
  mapLightNodeChains,
  resetEvmNetworkCatalogForTests,
  selectEvmNetwork,
} from '../evm-network.utils';

const lightNodePayload = [
  {
    name: 'HIVE',
    type: 'HIVE',
    chainId: 'beeab0de00000000000000000000000000000000000000000000000000000000',
    rpcs: [],
  },
  {
    name: 'Sepolia',
    type: 'EVM',
    chainId: '0xaa36a7',
    mainToken: 'ETH',
    testnet: true,
    active: true,
    blockExplorer: {url: 'https://sepolia.etherscan.io'},
    rpcs: [
      {url: 'https://catalog-sepolia.example', isDefault: true},
      {url: 'https://catalog-sepolia-backup.example', isDefault: true},
    ],
  },
  {
    name: 'Inactive',
    type: 'EVM',
    chainId: '0x99',
    mainToken: 'ETH',
    active: false,
    rpcs: [{url: 'https://inactive.example', isDefault: true}],
  },
];

describe('evm-network.utils', () => {
  const originalFetch = global.fetch;

  afterEach(async () => {
    global.fetch = originalFetch;
    resetEvmNetworkCatalogForTests();
    await AsyncStorage.multiRemove([
      KeychainStorageKeyEnum.EVM_ACTIVE_NETWORK,
      KeychainStorageKeyEnum.EVM_NETWORK_CATALOG,
    ]);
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

  it('maps the light-node catalog and drops Hive and inactive chains', () => {
    const networks = mapLightNodeChains(lightNodePayload);
    expect(networks).toEqual([
      {
        chainId: 11155111,
        name: 'Sepolia',
        symbol: 'ETH',
        decimals: 18,
        rpcUrl: 'https://catalog-sepolia.example',
        rpcUrls: [
          'https://catalog-sepolia.example',
          'https://catalog-sepolia-backup.example',
        ],
        explorerUrl: 'https://sepolia.etherscan.io',
        testnet: true,
      },
    ]);
  });

  it('uses the light-node catalog and saves it', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => lightNodePayload,
    }) as unknown as typeof fetch;

    const networks = await ensureEvmNetworkCatalog();
    expect(networks.map((network) => network.chainId)).toEqual([11155111]);
    expect(getSelectedEvmNetwork().rpcUrl).toBe(
      'https://catalog-sepolia.example',
    );

    const saved = await AsyncStorage.getItem(
      KeychainStorageKeyEnum.EVM_NETWORK_CATALOG,
    );
    expect(JSON.parse(saved ?? '[]')).toEqual(networks);
  });

  it('keeps a selection made while the catalog is loading', async () => {
    let resolveFetch: (value: unknown) => void = () => undefined;
    let markFetchStarted: () => void = () => undefined;
    const fetchStarted = new Promise<void>((resolve) => {
      markFetchStarted = resolve;
    });
    global.fetch = jest.fn(() => {
      markFetchStarted();
      return new Promise((resolve) => {
        resolveFetch = resolve;
      });
    }) as unknown as typeof fetch;

    const pending = ensureEvmNetworkCatalog();
    await selectEvmNetwork(1);
    await fetchStarted;
    resolveFetch({
      ok: true,
      json: async () => lightNodePayload,
    });
    await pending;

    expect(getSelectedEvmNetwork().chainId).toBe(1);
    expect(getEvmNetworks().map((network) => network.name)).toEqual(['Sepolia']);
  });

  it('falls back to the saved catalog when the request fails', async () => {
    const cached = [
      {
        chainId: 10,
        name: 'Optimism',
        symbol: 'ETH',
        decimals: 18,
        rpcUrl: 'https://cached.example',
        explorerUrl: 'https://explorer.optimism.io',
      },
    ];
    await AsyncStorage.setItem(
      KeychainStorageKeyEnum.EVM_NETWORK_CATALOG,
      JSON.stringify(cached),
    );
    global.fetch = jest.fn().mockRejectedValue(new Error('offline'));

    const networks = await ensureEvmNetworkCatalog();
    expect(networks).toEqual(cached);
  });

  it('falls back to the bundled snapshot when the request and cache fail', async () => {
    await AsyncStorage.setItem(
      KeychainStorageKeyEnum.EVM_NETWORK_CATALOG,
      '{"not":"a list"}',
    );
    global.fetch = jest.fn().mockRejectedValue(new Error('offline'));

    const networks = await ensureEvmNetworkCatalog();
    expect(networks).toEqual(EVM_NETWORKS);
    expect(getSelectedEvmNetwork().chainId).toBe(11155111);
    expect(getSelectedEvmNetwork().symbol).toBe('ETH');
  });
});
