import {
  EVM_ACCOUNT_QR_PREFIX,
  encodeEvmAccountQrPayload,
} from 'hive-keychain-commons/lib/evm/evm-account-qr.utils';
import {
  EVM_CHAIN_QR_PREFIX,
  decodeEvmChainQrPayload,
  encodeEvmChainQrPayload,
} from 'hive-keychain-commons/lib/evm/evm-chain-qr.utils';

const chain = {
  name: 'Local',
  chainId: '999',
  symbol: 'LOC',
  rpcUrls: ['https://rpc.example'],
  explorerUrl: 'https://explorer.example',
  testnet: true,
};

describe('evm chain QR', () => {
  it('round-trips a custom chain and stays distinct from account export', () => {
    const encoded = encodeEvmChainQrPayload({
      version: 1,
      type: 'keychain_evm_chain',
      chain,
    });
    expect(encoded.startsWith(EVM_CHAIN_QR_PREFIX)).toBe(true);
    expect(encoded.startsWith(EVM_ACCOUNT_QR_PREFIX)).toBe(false);
    expect(decodeEvmChainQrPayload(encoded)?.chain).toEqual(chain);
  });

  it('rejects an account QR, a zero chain id, and a bad URL', () => {
    const accountUrl = encodeEvmAccountQrPayload({
      version: 1,
      type: 'keychain_evm_accounts',
      accounts: [
        {
          kind: 'imported',
          privateKey: '0xabc',
          address: '0x1234567890abcdef1234567890abcdef12345678',
        },
      ],
    });
    expect(decodeEvmChainQrPayload(accountUrl)).toBeNull();
    expect(() =>
      encodeEvmChainQrPayload({
        version: 1,
        type: 'keychain_evm_chain',
        chain: {...chain, chainId: '0'},
      }),
    ).toThrow('Invalid EVM chain QR payload');
    expect(() =>
      encodeEvmChainQrPayload({
        version: 1,
        type: 'keychain_evm_chain',
        chain: {...chain, rpcUrls: ['ftp://rpc.example']},
      }),
    ).toThrow('Invalid EVM chain QR payload');
  });
});
