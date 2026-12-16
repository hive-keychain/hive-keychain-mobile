import {
  EVM_ACCOUNT_QR_PREFIX,
  buildEvmAccountQrPages,
  decodeEvmAccountQrPayload,
  encodeEvmAccountQrPages,
  encodeEvmAccountQrPayload,
} from 'hive-keychain-commons/lib/evm/evm-account-qr.utils';
import {
  EVM_QR_CONTENT_PREFIX,
  encodeEvmAccountQrPayload as encodeFromMobile,
} from '../evm-account-qr.utils';

describe('evm-account-qr.utils', () => {
  const imported = {
    kind: 'imported' as const,
    privateKey: '0xabc',
    address: '0x1234567890abcdef1234567890abcdef12345678',
    nickname: 'hot',
  };

  const seed = {
    kind: 'seed' as const,
    phrase: 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about',
    accounts: [{id: 0, path: "m/44'/60'/0'/0/0"}],
  };

  it('round-trips an EVM account QR payload', () => {
    const payload = {
      version: 1 as const,
      type: 'keychain_evm_accounts' as const,
      accounts: [imported],
    };
    const encoded = encodeEvmAccountQrPayload(payload);
    expect(encoded.startsWith(EVM_ACCOUNT_QR_PREFIX)).toBe(true);
    expect(EVM_QR_CONTENT_PREFIX).toBe(EVM_ACCOUNT_QR_PREFIX);
    expect(decodeEvmAccountQrPayload(encoded)).toEqual(payload);
    expect(encodeFromMobile(payload)).toBe(encoded);
  });

  it('rejects Hive account QR urls and invalid payloads', () => {
    expect(
      decodeEvmAccountQrPayload('keychain://add_accounts=abc'),
    ).toBeNull();
    expect(
      decodeEvmAccountQrPayload(
        `${EVM_ACCOUNT_QR_PREFIX}${Buffer.from(
          JSON.stringify({version: 1, type: 'keychain_evm_accounts', accounts: []}),
        ).toString('base64')}`,
      ),
    ).toBeNull();
  });

  it('pages exports into independently importable urls', () => {
    const pages = buildEvmAccountQrPages([seed, imported], 1);
    expect(pages).toHaveLength(2);
    expect(pages[0].payload.page).toEqual({index: 1, total: 2});
    expect(pages[1].payload.accounts[0].kind).toBe('imported');

    const urls = encodeEvmAccountQrPages([seed, imported], 1);
    expect(urls).toHaveLength(2);
    expect(decodeEvmAccountQrPayload(urls[0])?.accounts[0].kind).toBe('seed');
    expect(decodeEvmAccountQrPayload(urls[1])?.page).toEqual({
      index: 2,
      total: 2,
    });
  });

  it('omits page metadata for a single-entry export', () => {
    const [page] = buildEvmAccountQrPages([imported], 1);
    expect(page.payload.page).toBeUndefined();
  });

  it('rejects truncated or corrupted base64 payloads', () => {
    expect(
      decodeEvmAccountQrPayload(`${EVM_ACCOUNT_QR_PREFIX}%%%`),
    ).toBeNull();
    expect(
      decodeEvmAccountQrPayload(
        `${EVM_ACCOUNT_QR_PREFIX}${Buffer.from('{').toString('base64')}`,
      ),
    ).toBeNull();
  });

  it('rejects oversized empty pages and keeps multi-page imports independent', () => {
    expect(buildEvmAccountQrPages([], 1)).toEqual([]);
    const urls = encodeEvmAccountQrPages([seed, imported, imported], 1);
    expect(urls).toHaveLength(3);
    expect(decodeEvmAccountQrPayload(urls[2])?.page).toEqual({
      index: 3,
      total: 3,
    });
    expect(decodeEvmAccountQrPayload(urls[0])?.accounts).toHaveLength(1);
  });
});
