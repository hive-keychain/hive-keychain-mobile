import {createEvmSoftwareAccountUtils} from 'hive-keychain-commons/lib/evm/software-account.utils';
import {HDNodeWallet, Mnemonic, Wallet} from 'ethers';

/**
 * Host crypto for Commons software-account helpers.
 * Import this module only from EVM paths so Hive-only startup can stay lazy.
 */
export const evmSoftwareAccounts = createEvmSoftwareAccountUtils({
  mnemonicFromEntropy: (entropy) => Mnemonic.fromEntropy(entropy),
  fromMnemonic: (mnemonic, path) => HDNodeWallet.fromMnemonic(mnemonic, path),
  fromPhrase: (phrase, path) =>
    HDNodeWallet.fromPhrase(phrase, undefined, path),
  fromPrivateKey: (privateKey) => new Wallet(privateKey),
});
