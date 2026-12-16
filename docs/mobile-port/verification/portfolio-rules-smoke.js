// Standalone Metro entry, not imported by the wallet.
import {URL} from 'whatwg-url-without-unicode';
import {buildPortfolioAllocation} from 'hive-keychain-commons/lib/portfolio/allocation.utils';
import {
  canExecutePortfolioQuote,
  canFillPortfolioMinimumAmount,
  createPortfolioUrlRules,
  getRequiredErc20Approval,
  resolvePortfolioQuoteAmountHint,
  resolveVisiblePortfolioSections,
} from 'hive-keychain-commons/lib/portfolio/portfolio-rules.utils';

const sections = resolveVisiblePortfolioSections({
  swapBridge: 'activated',
  buy: 'comingSoon',
  sell: 'deactivated',
});
if (
  sections.join(',') !== 'portfolio,swap,buy,history' ||
  !canExecutePortfolioQuote({
    quoteId: 'q',
    provider: 'other',
    executionType: 'redirect',
    routeMetadata: null,
    redirectUrl: null,
    transaction: null,
  }) ||
  canFillPortfolioMinimumAmount({
    fillAmount: '2',
    availableBalance: '1',
  })
) {
  throw new Error('Portfolio feature or quote rule mismatch');
}

const urls = createPortfolioUrlRules(URL);
if (
  urls.resolvePortfolioExecutionRedirectUrl({
    redirectUrl: 'http://example.com',
  }) !== null ||
  urls.resolvePortfolioExecutionRedirectUrl({
    redirectUrl: 'https://example.com/go',
  }) !== 'https://example.com/go'
) {
  throw new Error('Portfolio redirect mismatch');
}

const hint = resolvePortfolioQuoteAmountHint({
  blocked: [],
  nextUnlock: {
    amount: '10',
    direction: 'increase',
    additionalProviderCount: 2,
    providers: [],
  },
});
if (hint?.key !== 'portfolio_amount_hint_increase') {
  throw new Error('Amount hint mismatch');
}

const allocation = buildPortfolioAllocation([
  {key: 'a', symbol: 'hive', network: 'hive', usdValue: 1},
  {key: 'b', symbol: 'eth', network: 'evm', usdValue: 3},
]);
if (
  allocation.totalUsd !== 4 ||
  allocation.slices[0].symbol !== 'ETH' ||
  allocation.slices[0].share !== 0.75
) {
  throw new Error('Allocation mismatch');
}

if (
  getRequiredErc20Approval({
    spender: '0x1',
    amount: '10',
    tokenAddress: '0x2',
    allowance: BigInt(9),
  })?.amount !== '10' ||
  getRequiredErc20Approval({
    spender: '0x1',
    amount: '10',
    tokenAddress: '0x2',
    allowance: BigInt(10),
  }) !== null
) {
  throw new Error('Approval comparison mismatch');
}

globalThis.print('Portfolio rules vectors passed');
