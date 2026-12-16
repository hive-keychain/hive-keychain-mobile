// Standalone Metro entry, not imported by the wallet.
import {URLSearchParams} from 'whatwg-url-without-unicode';
import {
  createPortfolioHistoryAssetSymbols,
  createPortfolioHistoryMailto,
  getPortfolioHistoryStatusKind,
  resolvePortfolioHistoryExplorerUrl,
  resolvePortfolioHistoryStatusLink,
} from 'hive-keychain-commons/lib/portfolio/portfolio-history.utils';

if (
  getPortfolioHistoryStatusKind('Succeeded') !== 'completed' ||
  getPortfolioHistoryStatusKind({
    status: 'awaiting_compliance_action',
    displayStatus: 'verification_required',
  }) !== 'verification_required' ||
  getPortfolioHistoryStatusKind('submitted') !== 'pending'
) {
  throw new Error('History status mismatch');
}

const hiveHash = 'a1f3e5c7b9d0a2c4e6f8b1d3c5a7e9f0b2d4c6e8';
const evmHash =
  '0x5862726dbc6643c6a34b3496bb15e91f11771f6756ccf83826304846bbc93c0e';
if (
  resolvePortfolioHistoryExplorerUrl(
    {txHash: hiveHash},
    {ecosystem: 'hive_engine', chainId: 'hive_engine'},
    undefined,
    () => null,
  ) !== `https://he.dtools.dev/tx/${hiveHash}`
) {
  throw new Error('Hive explorer mismatch');
}

const link = resolvePortfolioHistoryStatusLink(
  {providerStatusUrl: 'http://example.com', txHash: evmHash},
  {ecosystem: 'evm', chainId: 'ethereum'},
  undefined,
  (url) => (typeof url === 'string' && url.startsWith('https:') ? url : null),
  () => 'https://etherscan.io/',
);
if (link?.url !== `https://etherscan.io/tx/${evmHash}` || link.kind !== 'explorer') {
  throw new Error('Status link mismatch');
}

const {getPortfolioHistoryAssetSymbol} = createPortfolioHistoryAssetSymbols(
  (value) => `${value.slice(0, 6)}...${value.slice(-4)}`,
);
if (
  getPortfolioHistoryAssetSymbol('hive_engine:swap.btc') !== 'SWAP.BTC' ||
  !getPortfolioHistoryAssetSymbol(
    'evm:token:ethereum:0x0000000000000000000000000000000000000001',
  ).includes('...')
) {
  throw new Error('Asset symbol mismatch');
}

const {buildPortfolioHistorySupportMailtoUrl} =
  createPortfolioHistoryMailto(URLSearchParams);
const mailto = buildPortfolioHistorySupportMailtoUrl('mailto:support@example.com', {
  item: {
    status: 'failed',
    provider: 'stealthex',
    providerName: 'StealthEX',
    fromAmount: '1',
    toAmount: null,
    fromAddress: null,
    toAddress: null,
    providerReferenceId: null,
  },
  fromSymbol: 'HIVE',
  toSymbol: 'ETH',
});
if (!mailto.startsWith('mailto:support@example.com?') || !mailto.includes('subject=')) {
  throw new Error('Mailto mismatch');
}

globalThis.print('Portfolio history status vectors passed');
