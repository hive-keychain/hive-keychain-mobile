// Standalone Metro entry, not imported by the wallet.
import {createCallBatchValidation} from 'hive-keychain-commons/lib/evm/call-batch-validation.utils';
import {
  parseEncryptedMessage,
  isHexEncodedEncryptedMessage,
} from 'hive-keychain-commons/lib/evm/encrypted-message.utils';

const address = '0x' + '11'.repeat(20);
const isValidEvmAddress = (value) =>
  typeof value === 'string' && /^0x[0-9a-fA-F]{40}$/.test(value);

const validation = createCallBatchValidation({isValidEvmAddress});
const validBatch = {
  version: '2.0.0',
  chainId: '0x1',
  atomicRequired: false,
  calls: [{to: address, value: '0x1'}],
};

if (
  !validation.validateSendCalls([validBatch]) ||
  (() => {
    try {
      validation.validateSendCalls([{...validBatch, atomicRequired: true}]);
      return true;
    } catch (error) {
      return error.code !== 5760;
    }
  })()
) {
  throw new Error('Call batch validation mismatch');
}

const payload = {
  version: 'x25519-xsalsa20-poly1305',
  nonce: 'nonce',
  ephemPublicKey: 'ephem-public-key',
  ciphertext: 'ciphertext',
};
const json = JSON.stringify(payload);
let hex = '';
for (let i = 0; i < json.length; i++) {
  hex += json.charCodeAt(i).toString(16).padStart(2, '0');
}
const encoded = `0x${hex}`;
if (
  !isHexEncodedEncryptedMessage(encoded) ||
  JSON.stringify(parseEncryptedMessage(encoded)) !== JSON.stringify(payload)
) {
  throw new Error('Encrypted message parse mismatch');
}
try {
  parseEncryptedMessage('0xzz');
  throw new Error('Expected invalid encrypted message');
} catch (error) {
  if (error.message !== 'Invalid encrypted message') {
    throw error;
  }
}

globalThis.print('Dapp protocol vectors passed');
