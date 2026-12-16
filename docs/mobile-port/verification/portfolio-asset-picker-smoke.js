// Standalone Metro entry, not imported by the wallet.
import {
  filterCanonicalAssets,
  filterToAssetsByFromAsset,
  isEligibleToAssetForFromAsset,
  sortCanonicalAssetsByRank,
} from 'hive-keychain-commons/lib/portfolio/portfolio-asset-picker.utils';

const hive = {
  assetId: 'hive:hive',
  ecosystem: 'hive',
  symbol: 'HIVE',
  name: 'Hive',
  chainId: 'hive',
  priceUsd: 1,
  rankScore: 5,
};
const hp = {
  ...hive,
  assetId: 'hive:hp',
  symbol: 'HP',
  name: 'Hive Power',
  rankScore: 9,
};
const hbd = {
  ...hive,
  assetId: 'hive:hbd',
  symbol: 'HBD',
  name: 'Hive Dollar',
  rankScore: 4,
};
const btc = {
  assetId: 'utxo:bitcoin:btc',
  ecosystem: 'utxo',
  symbol: 'BTC',
  name: 'Bitcoin',
  chainId: 'bitcoin',
  priceUsd: 3,
  rankScore: 8,
};
const eth = {
  assetId: 'evm:native:ethereum',
  ecosystem: 'evm',
  symbol: 'ETH',
  name: 'Ether',
  chainId: 'ethereum',
  priceUsd: 2,
  rankScore: 7,
};

const targets = filterToAssetsByFromAsset([hive, hp, hbd, btc, eth], eth).map(
  (asset) => asset.symbol,
);
if (
  targets.join(',') !== 'HIVE,BTC' ||
  !isEligibleToAssetForFromAsset(hbd, hive) ||
  isEligibleToAssetForFromAsset(hbd, eth)
) {
  throw new Error('Eligibility mismatch');
}

const ranked = sortCanonicalAssetsByRank([hbd, eth, btc], {
  bitcoin: {
    id: 'bitcoin',
    name: 'Bitcoin',
    logoUrl: null,
    numericChainId: null,
    rankScore: 1,
  },
});
if (ranked.map((asset) => asset.symbol).join(',') !== 'BTC,ETH,HBD') {
  throw new Error('Rank sort mismatch');
}

const filtered = filterCanonicalAssets(
  [eth, btc],
  {textFilter: 'bit', portfolioChains: {}},
  () => null,
);
if (filtered.totalMatches !== 1 || filtered.assets[0].symbol !== 'BTC') {
  throw new Error('Text filter mismatch');
}

globalThis.print('Portfolio asset picker vectors passed');
