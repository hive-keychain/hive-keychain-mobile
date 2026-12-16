// Standalone Metro entry, not imported by the wallet.
import {URL} from 'whatwg-url-without-unicode';
import {
  addHexPrefix,
  formatEvmAddress,
} from 'hive-keychain-commons/lib/evm/address-display.utils';
import {createEvmAddressUtils} from 'hive-keychain-commons/lib/evm/address.utils';
import {
  getErc20DecodedFieldName,
  isErc20TransferRecipientArg,
} from 'hive-keychain-commons/lib/evm/erc20-review-fields.utils';
import {toKnownHistoryOpName} from 'hive-keychain-commons/lib/evm/history-op-name.utils';
import {
  createNormalizeDomainForLightNode,
  normalizeContractFields,
  normalizeSecurityCheck,
} from 'hive-keychain-commons/lib/evm/light-node-normalize.utils';
import {
  CatchupStatus,
  isCatchupStatusPending,
} from 'hive-keychain-commons/lib/evm/light-node-status.utils';
import {createSigningMessageUtils} from 'hive-keychain-commons/lib/evm/signing-message.utils';

const address = '0x' + 'Ab'.repeat(20);
const addresses = createEvmAddressUtils((value) => /^0x[0-9a-f]{40}$/.test(value));
const expectedDisplay =
  address.slice(0, 7).toLowerCase() +
  '...' +
  address.slice(-5).toLowerCase();
if (
  !addresses.isValidEvmAddress(address) ||
  formatEvmAddress(address) !== expectedDisplay ||
  addHexPrefix('abc') !== '0xabc'
) {
  throw new Error('Address display mismatch');
}

if (
  toKnownHistoryOpName('erc20_send') !== 'ERC20_SEND' ||
  toKnownHistoryOpName('nope') !== 'UNKNOWN' ||
  isCatchupStatusPending(CatchupStatus.RUNNING) !== true ||
  isCatchupStatusPending(CatchupStatus.DONE) !== false
) {
  throw new Error('History or catchup status mismatch');
}

const normalizeDomain = createNormalizeDomainForLightNode(URL);
if (
  normalizeDomain('https://Example.APP./path') !== 'example.app' ||
  !normalizeSecurityCheck({isMalicious: true, reasons: ['mixer'], stale: true})
    ?.isMalicious
) {
  throw new Error('Light Node normalize mismatch');
}
const normalized = normalizeContractFields({
  proxyTarget: {address: ' 0xabc '},
  proxyTargetAddress: null,
  security: {isMalicious: false, reasons: [], stale: false},
});
if (normalized.proxyTarget !== '0xabc') {
  throw new Error('Proxy target normalize mismatch');
}

if (
  !isErc20TransferRecipientArg('transfer', 'dst') ||
  getErc20DecodedFieldName('approve', 'spender') !== 'evm_operation_spender'
) {
  throw new Error('ERC-20 review field mismatch');
}

const encoder = new TextEncoder();
const signing = createSigningMessageUtils({
  isHexString: (value) => /^0x[0-9a-fA-F]*$/.test(value),
  hexlify: (bytes) =>
    '0x' +
    Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join(''),
  toUtf8Bytes: (value) => encoder.encode(value),
});
if (signing.getMessageHex('0xabcd') !== 'abcd') {
  throw new Error('Signing message hex mismatch');
}

globalThis.print('Wallet normalize vectors passed');
