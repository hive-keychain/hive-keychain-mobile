// Standalone Metro entry, not imported by the wallet.
import {
  EVM_INCOMING_TRANSACTION_COMMAND,
  resolvePortfolioEvmBalanceRefreshAddress,
  shouldRefreshPortfolioBalancesForEvmAddress,
} from 'hive-keychain-commons/lib/portfolio/balance-refresh.utils';
import {
  createPortfolioRecipientValidation,
  isDestinationOnlyPortfolioEcosystem,
  normalizePortfolioRecipientAddress,
  requiresPortfolioRecipientAddress,
  resolvePortfolioQuotePlaceholderAddress,
  resolvePortfolioRecipientAddressLabelKey,
} from 'hive-keychain-commons/lib/portfolio/portfolio-recipient.utils';

const isAddress = (value) => /^0x[a-fA-F0-9]{40}$/.test(value);
const {isValidPortfolioRecipientAddress, resolvePortfolioQuoteToAddress} =
  createPortfolioRecipientValidation(isAddress);

const hive = {ecosystem: 'hive', chainId: 'hive'};
const eth = {ecosystem: 'evm', chainId: 'ethereum'};
const btc = {ecosystem: 'utxo', chainId: 'bitcoin'};

if (
  !requiresPortfolioRecipientAddress(hive, eth) ||
  requiresPortfolioRecipientAddress(eth, eth) ||
  !isDestinationOnlyPortfolioEcosystem('utxo') ||
  resolvePortfolioRecipientAddressLabelKey(btc) !==
    'portfolio_recipient_bitcoin_address' ||
  normalizePortfolioRecipientAddress(' @alice') !== 'alice' ||
  !isValidPortfolioRecipientAddress('alice', 'hive') ||
  isValidPortfolioRecipientAddress('ALICE', 'hive') ||
  !isValidPortfolioRecipientAddress(
    '0x0000000000000000000000000000000000000001',
    'evm',
  )
) {
  throw new Error('Recipient rule mismatch');
}

if (
  resolvePortfolioQuoteToAddress({
    fromAddress: 'from',
    recipientAddress: '',
    fromAsset: eth,
    toAsset: btc,
  }) !== resolvePortfolioQuotePlaceholderAddress(btc)
) {
  throw new Error('Quote placeholder mismatch');
}

const refreshAddress = resolvePortfolioEvmBalanceRefreshAddress({
  command: EVM_INCOMING_TRANSACTION_COMMAND,
  value: {address: '0xABC'},
});
if (
  refreshAddress !== '0xabc' ||
  !shouldRefreshPortfolioBalancesForEvmAddress(refreshAddress, '0xAbC')
) {
  throw new Error('Balance refresh mismatch');
}

globalThis.print('Portfolio recipient vectors passed');
