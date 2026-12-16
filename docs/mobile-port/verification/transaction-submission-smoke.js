// Standalone Metro entry, not imported by the wallet.
import {
  EvmTransactionType,
  coerceWalletTransactionType,
  getTransactionData,
  hasUnsupportedTransactionPayload,
  isBlobOrDelegationTransactionType,
} from 'hive-keychain-commons/lib/evm/transaction-data.utils';
import {
  blocksNonceReservation,
  getNextSubmissionNonce,
  hasSameSubmissionCall,
  isDefinitiveSubmissionError,
  matchesReservedTransaction,
} from 'hive-keychain-commons/lib/evm/transaction-submission.utils';

if (
  !isBlobOrDelegationTransactionType(EvmTransactionType.EIP_4844) ||
  !hasUnsupportedTransactionPayload({
    type: EvmTransactionType.EIP_7702,
  }) ||
  coerceWalletTransactionType(EvmTransactionType.EIP_4844) !==
    EvmTransactionType.EIP_1559 ||
  getTransactionData('') !== '0x' ||
  getTransactionData(null) !== undefined
) {
  throw new Error('Transaction type or calldata mismatch');
}

const reservation = {
  from: '0xabc',
  chainId: '1',
  nonce: 7,
};
if (
  !matchesReservedTransaction(reservation, 0, {
    from: '0xAbC',
    chainId: BigInt(1),
    nonce: 7,
  }) ||
  matchesReservedTransaction(reservation, 1, {
    from: '0xabc',
    chainId: BigInt(1),
    nonce: 7,
  }) ||
  !hasSameSubmissionCall(
    {to: '0x1', value: BigInt(0), data: '0x'},
    {to: '0x1', value: BigInt(0), data: '0x'},
  ) ||
  !blocksNonceReservation({
    from: '0xabc',
    chainId: '1',
    nonce: 7,
    transactions: [{broadcast: false}],
  }) ||
  getNextSubmissionNonce(5, [
    {
      from: '0xabc',
      chainId: '1',
      nonce: 5,
      transactions: [{failed: false}, {failed: false}],
    },
  ]) !== 7 ||
  !isDefinitiveSubmissionError({code: 'INSUFFICIENT_FUNDS'}) ||
  isDefinitiveSubmissionError({code: 'NETWORK_ERROR'})
) {
  throw new Error('Submission matching or nonce mismatch');
}

globalThis.print('Transaction and submission vectors passed');
