// Standalone Metro entry, not imported by the wallet.
import {URL} from 'whatwg-url-without-unicode';
import {
  getCollectionOwnedQuantity,
  getNftDisplayName,
  getTokenIdForUriTemplate,
  substituteNftMetadataUriId,
} from 'hive-keychain-commons/lib/evm/nft-display.utils';
import {createRemoteImageUrlPredicates} from 'hive-keychain-commons/lib/evm/remote-image-url.utils';
import {
  getResolvedStatusFromWaitError,
  getTransactionNotificationId,
  isEvmTransactionNotificationId,
} from 'hive-keychain-commons/lib/evm/transaction-alert.utils';
import {EvmTransactionResolvedStatus} from 'hive-keychain-commons/lib/evm/transaction-data.utils';

const images = createRemoteImageUrlPredicates(URL);
if (
  images.getSafeHttpsImageUrl('https://cdn.example.com/a.png') !==
    'https://cdn.example.com/a.png' ||
  images.getSafeHttpsImageUrl('http://cdn.example.com/a.png') !== undefined ||
  images.getSafeHttpsImageUrl('https://127.0.0.1/a.png') !== undefined ||
  images.getSafeHttpsImageUrl('https://user:pass@cdn.example.com/a.png') !==
    undefined
) {
  throw new Error('Remote image URL mismatch');
}

if (
  getTransactionNotificationId(1, '0xhash') !== 'evm-tx:1:0xhash' ||
  !isEvmTransactionNotificationId('evm-tx:1:0xhash') ||
  getResolvedStatusFromWaitError({
    code: 'TRANSACTION_REPLACED',
    reason: 'cancelled',
  }) !== EvmTransactionResolvedStatus.CANCELED
) {
  throw new Error('Transaction alert mapping mismatch');
}

if (
  getNftDisplayName({id: 7, metadata: {name: '  Sword  '}}) !== 'Sword' ||
  getCollectionOwnedQuantity({
    collection: [{id: 1}, {id: 2, balance: 3}],
  }) !== 4 ||
  substituteNftMetadataUriId('ipfs://x/{id}', '255') !==
    `ipfs://x/${getTokenIdForUriTemplate('255')}`
) {
  throw new Error('NFT display mismatch');
}

globalThis.print('Wallet data vectors passed');
