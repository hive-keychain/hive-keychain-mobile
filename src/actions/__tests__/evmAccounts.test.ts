jest.mock('react-native-root-toast', () => ({
  show: jest.fn(),
  durations: {LONG: 3500},
}));

jest.mock('utils/localize', () => ({
  translate: jest.fn((key: string) => key),
}));

jest.mock('utils/storage/storage.utils', () => ({
  __esModule: true,
  default: {
    requireBiometricsLogin: jest.fn(),
  },
}));

jest.mock('utils/evm/evm-storage.utils', () => ({
  removeEvmAccount: jest.fn(),
  createEvmWalletOffline: jest.fn(),
  generateEvmRecoveryPhrase: jest.fn(),
  restoreEvmSeedOffline: jest.fn(),
  importEvmPrivateKeyOffline: jest.fn(),
  addNextDerivedEvmAddress: jest.fn(),
  discoverAndPersistEvmSeedAddresses: jest.fn(),
  createEvmBalanceReader: jest.fn(),
}));

jest.mock('../accounts', () => ({
  forgetAccounts: jest.fn(() => ({type: 'FORGET_ACCOUNTS_THUNK'})),
}));

import Toast from 'react-native-root-toast';
import {forgetAccounts} from '../accounts';
import {INIT_EVM_ACCOUNTS} from '../types';
import {
  confirmEvmWalletCreate,
  createEvmWallet,
  forgetEvmAccount,
} from '../evmAccounts';
import {
  generateEvmRecoveryPhrase,
  removeEvmAccount,
  restoreEvmSeedOffline,
} from 'utils/evm/evm-storage.utils';
import {EvmAccountSource} from 'utils/evm/evm-wallet.types';
import StorageUtils from 'utils/storage/storage.utils';

describe('createEvmWallet / confirmEvmWalletCreate', () => {
  const mockDispatch = jest.fn();
  const phrase =
    'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('generates a phrase without persisting on create', async () => {
    (generateEvmRecoveryPhrase as jest.Mock).mockReturnValue(phrase);
    const getState = jest.fn(() => ({
      auth: {mk: 'master-key'},
      accounts: [],
      evmAccounts: [],
    }));

    const result = await createEvmWallet(12)(
      mockDispatch,
      getState as any,
      undefined,
    );

    expect(result).toBe(phrase);
    expect(generateEvmRecoveryPhrase).toHaveBeenCalledWith(12);
    expect(restoreEvmSeedOffline).not.toHaveBeenCalled();
    expect(mockDispatch).not.toHaveBeenCalled();
  });

  it('persists and loads accounts only after confirm', async () => {
    (restoreEvmSeedOffline as jest.Mock).mockResolvedValue({
      ok: true,
      accounts: [
        {
          address: '0xabc',
          seedId: 0,
          id: 0,
          path: "m/44'/60'/0'/0/0",
          source: EvmAccountSource.SEED,
        },
      ],
    });
    const getState = jest.fn(() => ({
      auth: {mk: 'master-key'},
      accounts: [],
      evmAccounts: [],
    }));

    const ok = await confirmEvmWalletCreate(phrase)(
      mockDispatch,
      getState as any,
      undefined,
    );

    expect(ok).toBe(true);
    expect(restoreEvmSeedOffline).toHaveBeenCalledWith('master-key', phrase);
    expect(StorageUtils.requireBiometricsLogin).toHaveBeenCalled();
    expect(mockDispatch).toHaveBeenCalledWith({
      type: INIT_EVM_ACCOUNTS,
      payload: {
        accounts: [
          {
            address: '0xabc',
            seedId: 0,
            id: 0,
            path: "m/44'/60'/0'/0/0",
            source: EvmAccountSource.SEED,
          },
        ],
      },
    });
    expect(Toast.show).toHaveBeenCalledWith('evm.create.success');
  });
});

describe('forgetEvmAccount', () => {
  const mockDispatch = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('keeps Hive accounts when the last EVM account is removed', async () => {
    (removeEvmAccount as jest.Mock).mockResolvedValue({
      ok: true,
      accounts: [],
    });
    const getState = jest.fn(() => ({
      auth: {mk: 'master-key'},
      accounts: [{name: 'alice', keys: {}}],
      evmAccounts: [
        {
          address: '0xabc',
          seedId: 0,
          id: 0,
          path: "m/44'/60'/0'/0/0",
          source: EvmAccountSource.SEED,
        },
      ],
    }));

    await forgetEvmAccount(0, 0)(mockDispatch, getState as any, undefined);

    expect(removeEvmAccount).toHaveBeenCalledWith('master-key', 0, 0);
    expect(forgetAccounts).not.toHaveBeenCalled();
    expect(mockDispatch).toHaveBeenCalledWith({
      type: INIT_EVM_ACCOUNTS,
      payload: {accounts: []},
    });
    expect(Toast.show).toHaveBeenCalledWith('evm.manage.removed');
  });

  it('wipes the wallet when the last EVM account is removed and Hive is empty', async () => {
    (removeEvmAccount as jest.Mock).mockResolvedValue({
      ok: true,
      accounts: [],
    });
    const getState = jest.fn(() => ({
      auth: {mk: 'master-key'},
      accounts: [],
      evmAccounts: [
        {
          address: '0xabc',
          seedId: 0,
          id: 0,
          path: "m/44'/60'/0'/0/0",
          source: EvmAccountSource.SEED,
        },
      ],
    }));

    await forgetEvmAccount(0, 0)(mockDispatch, getState as any, undefined);

    expect(forgetAccounts).toHaveBeenCalled();
    expect(Toast.show).toHaveBeenCalledWith('evm.manage.removed_last');
  });
});
