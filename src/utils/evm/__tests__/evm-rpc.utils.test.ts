import AsyncStorage from '@react-native-async-storage/async-storage';
import {KeychainStorageKeyEnum} from 'src/enums/keychainStorageKey.enum';
import {EvmNetwork} from '../evm-network.utils';
import {
  EvmRpcEditError,
  addEvmCustomRpc,
  listEvmRpcEndpoints,
  removeEvmCustomRpc,
  runWithEvmRpcFailover,
  setEvmRpcAuto,
} from '../evm-rpc.utils';

const network: EvmNetwork = {
  chainId: 1,
  name: 'Ethereum',
  symbol: 'ETH',
  decimals: 18,
  rpcUrl: 'https://first.example',
  rpcUrls: ['https://first.example', 'https://second.example'],
  explorerUrl: 'https://etherscan.io',
};

describe('runWithEvmRpcFailover', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('skips an endpoint that reports another chain', async () => {
    const tried: string[] = [];
    const result = await runWithEvmRpcFailover(
      network,
      async (rpcUrl) => {
        tried.push(rpcUrl);
        return rpcUrl;
      },
      async (rpcUrl) => (rpcUrl.includes('first') ? '0x2' : '0x1'),
    );

    expect(result).toBe('https://second.example');
    expect(tried).toEqual(['https://second.example']);
    expect(
      JSON.parse(
        (await AsyncStorage.getItem(KeychainStorageKeyEnum.EVM_ACTIVE_RPCS)) ??
          '{}',
      ),
    ).toEqual({'1': 'https://second.example'});
  });

  it('retries a read after a transport failure and remembers the working URL', async () => {
    const result = await runWithEvmRpcFailover(
      network,
      async (rpcUrl) => {
        if (rpcUrl.includes('first')) {
          throw Object.assign(new Error('socket timeout'), {code: 'TIMEOUT'});
        }
        return 'ok';
      },
      async () => '0x1',
    );

    expect(result).toBe('ok');
    const saved = JSON.parse(
      (await AsyncStorage.getItem(KeychainStorageKeyEnum.EVM_ACTIVE_RPCS)) ??
        '{}',
    );
    expect(saved['1']).toBe('https://second.example');
  });

  it('tries the remembered endpoint first', async () => {
    await AsyncStorage.setItem(
      KeychainStorageKeyEnum.EVM_ACTIVE_RPCS,
      JSON.stringify({'1': 'https://second.example'}),
    );
    const probed: string[] = [];
    await runWithEvmRpcFailover(
      network,
      async (rpcUrl) => rpcUrl,
      async (rpcUrl) => {
        probed.push(rpcUrl);
        return '0x1';
      },
    );
    expect(probed[0]).toBe('https://second.example');
  });

  it('does not try the next endpoint after an application error', async () => {
    const tried: string[] = [];
    await expect(
      runWithEvmRpcFailover(
        network,
        async (rpcUrl) => {
          tried.push(rpcUrl);
          throw new Error('execution reverted');
        },
        async () => '0x1',
      ),
    ).rejects.toThrow('execution reverted');
    expect(tried).toEqual(['https://first.example']);
  });

  it('rejects when every endpoint reports the wrong chain', async () => {
    await expect(
      runWithEvmRpcFailover(
        network,
        async (rpcUrl) => rpcUrl,
        async () => '0x5',
      ),
    ).rejects.toThrow('evm_chain_mismatch');
  });

  it('rejects when every endpoint is unavailable', async () => {
    await expect(
      runWithEvmRpcFailover(
        network,
        async (rpcUrl) => rpcUrl,
        async () => null,
      ),
    ).rejects.toThrow('evm_rpc_unavailable');
  });

  it('stays on the selected endpoint when automatic switching is off', async () => {
    await setEvmRpcAuto(network.chainId, false);
    const probed: string[] = [];
    await expect(
      runWithEvmRpcFailover(
        network,
        async (rpcUrl) => rpcUrl,
        async (rpcUrl) => {
          probed.push(rpcUrl);
          return '0x2';
        },
      ),
    ).rejects.toThrow('evm_chain_mismatch');
    expect(probed).toEqual(['https://first.example']);
  });
});

describe('custom EVM RPCs', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('saves a matching endpoint and includes it in failover', async () => {
    await addEvmCustomRpc(network, 'https://third.example', {
      setActive: true,
      probe: async () => '0x1',
    });
    const endpoints = await listEvmRpcEndpoints(network);
    expect(endpoints.map((item) => item.url)).toContain('https://third.example');
    expect(
      endpoints.find((item) => item.url === 'https://third.example')?.isDefault,
    ).toBe(false);

    const probed: string[] = [];
    await runWithEvmRpcFailover(
      network,
      async (rpcUrl) => rpcUrl,
      async (rpcUrl) => {
        probed.push(rpcUrl);
        return '0x1';
      },
    );
    expect(probed[0]).toBe('https://third.example');
  });

  it('rejects a URL that reports another chain and does not store it', async () => {
    await expect(
      addEvmCustomRpc(network, 'https://wrong.example', {
        probe: async () => '0x5',
      }),
    ).rejects.toBeInstanceOf(EvmRpcEditError);
    const endpoints = await listEvmRpcEndpoints(network);
    expect(endpoints.map((item) => item.url)).not.toContain(
      'https://wrong.example',
    );
  });

  it('rejects a duplicate URL', async () => {
    await expect(
      addEvmCustomRpc(network, 'https://FIRST.example', {
        probe: async () => '0x1',
      }),
    ).rejects.toMatchObject({code: 'duplicate'});
  });

  it('removes a user-added URL and leaves catalog URLs in place', async () => {
    await addEvmCustomRpc(network, 'https://third.example', {
      probe: async () => '0x1',
    });
    await removeEvmCustomRpc(network, 'https://first.example');
    await removeEvmCustomRpc(network, 'https://third.example');
    const urls = (await listEvmRpcEndpoints(network)).map((item) => item.url);
    expect(urls).toEqual(['https://first.example', 'https://second.example']);
  });

  it('does not remove the active user-added URL', async () => {
    await addEvmCustomRpc(network, 'https://third.example', {
      setActive: true,
      probe: async () => '0x1',
    });
    await removeEvmCustomRpc(network, 'https://third.example');
    const urls = (await listEvmRpcEndpoints(network)).map((item) => item.url);
    expect(urls).toContain('https://third.example');
  });
});
