// Standalone Metro entry, not imported by the wallet.
import {PortfolioApiParser} from 'hive-keychain-commons/lib/portfolio/portfolio-api.parser';
import {isPortfolioEvmTransaction} from 'hive-keychain-commons/lib/portfolio/portfolio-api.interface';

const parsed = PortfolioApiParser.parsePortfolioAssetsResponse({
  assets: [
    {
      assetId: 'evm:native:ethereum',
      ecosystem: 'evm',
      symbol: 'eth',
      name: 'Ether',
      chainId: 'ethereum',
      address: null,
      decimals: 18,
      isNative: true,
      familyId: 'eth',
      logoUrl: null,
      priceUsd: 3,
      rankScore: 10,
    },
    {symbol: 'SKIP'},
  ],
  chains: {
    ethereum: {
      id: 'ethereum',
      name: 'Ethereum',
      logoUrl: null,
      numericChainId: 1,
    },
  },
});

if (
  parsed.assets.length !== 1 ||
  parsed.assets[0].symbol !== 'ETH' ||
  parsed.chains.ethereum.rankScore !== 0
) {
  throw new Error('Asset parser mismatch');
}

const quotes = PortfolioApiParser.parsePortfolioQuoteResponse({
  quotes: [{quoteId: ''}, {quoteId: 'q1', provider: 'lifi'}],
});
const execution = PortfolioApiParser.parsePortfolioExecution({
  id: 'exec-1',
  status: 'not-a-status',
});
const features = PortfolioApiParser.parsePortfolioFeaturesResponse({
  features: {swapBridge: 'activated'},
});

if (
  quotes.quotes.length !== 1 ||
  quotes.quotes[0].quoteId !== 'q1' ||
  execution?.status !== 'unknown' ||
  features.features.swapBridge !== 'activated' ||
  features.features.buy !== 'comingSoon' ||
  !isPortfolioEvmTransaction({
    from: null,
    to: '0x1',
    value: '0',
    data: '0x',
    chainId: 1,
    gasLimit: null,
    gasPrice: null,
    maxFeePerGas: null,
    maxPriorityFeePerGas: null,
  })
) {
  throw new Error('Quote or feature parser mismatch');
}

globalThis.print('Portfolio API parser vectors passed');
