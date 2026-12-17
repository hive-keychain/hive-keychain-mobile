import AsyncStorage from '@react-native-async-storage/async-storage';
import {addCustomEvmNetwork, resetEvmNetworkCatalogForTests} from '../evm-network.utils';
import {
  addEvmChainToSetup,
  resetEvmSetupChainsForTests,
} from '../evm-setup-chains.utils';
import {
  resetEvmLightNodeRegistrationForTests,
  setEvmRegistrationClockForTests,
  setEvmRegistrationPostForTests,
  syncEvmLightNodeRegistration,
} from '../evm-light-node-registration.utils';

const ADDRESS = '0xabc0000000000000000000000000000000000001';

const registered = (body: {chainIds: number[]; addresses: string[]}) => ({
  results: body.addresses.flatMap((address) =>
    body.chainIds.map((chainId) => ({
      chainId,
      address,
      registered: true,
      registrationStatus: 'REGISTERED',
    })),
  ),
});

describe('Light Node registration', () => {
  let clock = 1_000;

  beforeEach(async () => {
    clock = 1_000;
    resetEvmNetworkCatalogForTests();
    resetEvmSetupChainsForTests();
    resetEvmLightNodeRegistrationForTests();
    setEvmRegistrationClockForTests(() => clock);
    await AsyncStorage.clear();
  });

  afterEach(() => {
    resetEvmLightNodeRegistrationForTests();
  });

  it('registers enabled public chains and skips custom chains', async () => {
    const bodies: {chainIds: number[]; addresses: string[]; new: boolean}[] = [];
    setEvmRegistrationPostForTests(async (body) => {
      bodies.push(body);
      return registered(body);
    });
    await addCustomEvmNetwork(
      {
        name: 'Local',
        symbol: 'LOC',
        chainId: '999',
        rpcUrls: ['https://rpc.example'],
      },
      async () => '0x3e7',
    );
    await addEvmChainToSetup(1);
    await addEvmChainToSetup(11155111);
    await syncEvmLightNodeRegistration([ADDRESS]);

    expect(bodies).toHaveLength(1);
    expect(bodies[0].new).toBe(false);
    expect(bodies[0].addresses).toEqual([ADDRESS]);
    expect(bodies[0].chainIds.sort((left, right) => left - right)).toEqual([
      1, 11155111,
    ]);
  });

  it('does not apply a response after the address was removed and added again', async () => {
    let respondFirst: (value: unknown) => void = () => undefined;
    let respondNext: (value: unknown) => void = () => undefined;
    let calls = 0;
    setEvmRegistrationPostForTests(
      () =>
        new Promise((resolve) => {
          calls += 1;
          if (calls === 1) respondFirst = resolve;
          else respondNext = resolve;
        }),
    );
    await addEvmChainToSetup(1);
    const first = syncEvmLightNodeRegistration([ADDRESS]);
    await waitFor(() => calls === 1);
    const cleared = syncEvmLightNodeRegistration([]);
    await waitFor(async () => {
      const stored = await readQueue();
      return !stored.entries?.[`1:${ADDRESS}`];
    });
    const readded = syncEvmLightNodeRegistration([ADDRESS]);
    await waitFor(async () => {
      const stored = await readQueue();
      return stored.entries?.[`1:${ADDRESS}`]?.status === 'QUEUED';
    });
    respondFirst(
      registered({
        chainIds: [1],
        addresses: [ADDRESS],
      }),
    );
    await waitFor(() => calls === 2);
    expect((await readQueue()).entries[`1:${ADDRESS}`].status).toBe('QUEUED');
    respondNext({results: []});
    await first;
    await cleared;
    await readded;
  });
});

const readQueue = async () =>
  JSON.parse(
    (await AsyncStorage.getItem('evm_light_node_registration')) ?? '{}',
  ) as {entries?: Record<string, {status?: string}>};

const waitFor = async (ready: () => boolean | Promise<boolean>) => {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    if (await ready()) return;
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  throw new Error('timed out');
};
