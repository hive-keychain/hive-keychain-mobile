// Verification only: place next to the extension's ethers.umd.min.js in an
// isolated Metro checkout. No crypto dependency is added to the Hive app.
import {HDNodeWallet, Mnemonic, Wallet} from './ethers.umd.min';
import {createEvmSoftwareAccountUtils} from 'hive-keychain-commons/lib/evm/software-account.utils';
import {createImportAddressFilter} from 'hive-keychain-commons/lib/evm/import-address.utils';

const accounts = createEvmSoftwareAccountUtils({
  mnemonicFromEntropy: (entropy) => Mnemonic.fromEntropy(entropy),
  fromMnemonic: (mnemonic, path) => HDNodeWallet.fromMnemonic(mnemonic, path),
  fromPhrase: (phrase, path) => HDNodeWallet.fromPhrase(phrase, undefined, path),
  fromPrivateKey: (key) => new Wallet(key),
});

// Public BIP-39 zero-entropy vectors. No randomness or wallet storage needed.
for (const [words, lastWord, address] of [
  [12, 'about', '0x9858EfFD232B4033E47d90003D41EC34EcaEda94'],
  [24, 'art', '0xF278cF59F82eDcf871d630F28EcC8056f25C1cdb'],
]) {
  const generated = accounts.createWallet(words, (size) => new Uint8Array(size));
  const restored = accounts.restoreSeed('abandon '.repeat(words - 1) + lastWord);
  if (
    generated.address !== address ||
    restored.wallet?.deriveChild(0).address !== address
  ) {
    throw new Error('Public derivation vector mismatch');
  }
}
const accept = createImportAddressFilter(['0xAB']);
if (accept('0xab') || !accept('0xCD') || accept('0xcd')) {
  throw new Error('Import address identity changed');
}
globalThis.print('Software account vectors passed');
