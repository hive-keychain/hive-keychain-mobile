/** Cross-wallet account presence helpers for M2 reset protection. */
export type EvmAccountsState = {
  evmAccounts?: readonly unknown[];
};

export const getEvmAccountCount = (state: EvmAccountsState): number =>
  Array.isArray(state.evmAccounts) ? state.evmAccounts.length : 0;

export const hasEvmAccounts = (state: EvmAccountsState): boolean =>
  getEvmAccountCount(state) > 0;

/** Matches the extension: wipe only when both ecosystems are empty. */
export const isLastKeychainAccount = (
  remainingHiveCount: number,
  remainingEvmCount: number,
): boolean => remainingHiveCount === 0 && remainingEvmCount === 0;
