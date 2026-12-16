import {
  getEvmAccountCount,
  hasEvmAccounts,
  isLastKeychainAccount,
} from '../evm-accounts.utils';

describe('evm-accounts.utils', () => {
  it('reports zero when evmAccounts is missing or empty', () => {
    expect(getEvmAccountCount({})).toBe(0);
    expect(getEvmAccountCount({evmAccounts: []})).toBe(0);
    expect(hasEvmAccounts({})).toBe(false);
  });

  it('reports presence from the EVM account list', () => {
    const state = {evmAccounts: [{address: '0xabc'}]};
    expect(getEvmAccountCount(state)).toBe(1);
    expect(hasEvmAccounts(state)).toBe(true);
  });

  it('treats the wallet as last only when both ecosystems are empty', () => {
    expect(isLastKeychainAccount(0, 0)).toBe(true);
    expect(isLastKeychainAccount(0, 1)).toBe(false);
    expect(isLastKeychainAccount(1, 0)).toBe(false);
  });
});
