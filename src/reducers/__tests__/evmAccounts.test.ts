import {FORGET_ACCOUNTS, INIT_EVM_ACCOUNTS, LOCK} from 'actions/types';
import {EvmAccountSource} from 'utils/evm/evm-wallet.types';
import evmAccountsReducer, {EvmAccountRecord} from '../evmAccounts';

describe('evmAccounts reducer', () => {
  const account: EvmAccountRecord = {
    address: '0xabc',
    seedId: 1,
    id: 0,
    path: "44'/60'/0'/0/0",
    source: EvmAccountSource.SEED,
  };

  it('returns an empty list by default', () => {
    expect(evmAccountsReducer(undefined, {type: 'UNKNOWN'})).toEqual([]);
  });

  it('stores public accounts from INIT_EVM_ACCOUNTS', () => {
    expect(
      evmAccountsReducer([], {
        type: INIT_EVM_ACCOUNTS,
        payload: {accounts: [account]},
      }),
    ).toEqual([account]);
  });

  it('clears accounts on LOCK', () => {
    expect(
      evmAccountsReducer([account], {type: LOCK, payload: {}}),
    ).toEqual([]);
  });

  it('clears accounts on FORGET_ACCOUNTS', () => {
    expect(
      evmAccountsReducer([account], {type: FORGET_ACCOUNTS, payload: {}}),
    ).toEqual([]);
  });
});
