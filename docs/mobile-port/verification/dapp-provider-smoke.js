// Standalone Metro entry, not imported by the wallet.
import {URL} from 'whatwg-url-without-unicode';
import {
  EvmRequestMethod,
  doesMethodExist,
} from 'hive-keychain-commons/lib/evm/provider-methods.utils';
import {
  ProviderRpcErrorList,
  getErrorFromEtherJS,
} from 'hive-keychain-commons/lib/evm/provider-errors.utils';
import {
  isValidRequestId,
  getJsonByteSize,
} from 'hive-keychain-commons/lib/evm/request-payload.utils';
import {createUrlOriginUtils} from 'hive-keychain-commons/lib/evm/url-origin.utils';
import {
  createSiweBindingUtils,
  isSpendingPermitPrimaryType,
} from 'hive-keychain-commons/lib/evm/siwe-binding.utils';
import {createWatchAssetValidation} from 'hive-keychain-commons/lib/evm/watch-asset-validation.utils';
import {createRequestParamValidation} from 'hive-keychain-commons/lib/evm/request-param-validation.utils';

if (
  !doesMethodExist(EvmRequestMethod.SEND_TRANSACTION) ||
  doesMethodExist('not_a_method') ||
  ProviderRpcErrorList.userReject.code !== 4001 ||
  getErrorFromEtherJS('INSUFFICIENT_FUNDS').code !== -32003 ||
  !isValidRequestId(1) ||
  isValidRequestId(0) ||
  getJsonByteSize('é') !== 4
) {
  throw new Error('Provider contract or payload mismatch');
}

const origins = createUrlOriginUtils(URL);
if (
  origins.getOriginFromUrl('https://example.app/path') !==
    'https://example.app' ||
  origins.getHostnameFromUrl('https://example.app/path') !== 'example.app'
) {
  throw new Error('Origin parsing mismatch');
}

const siwe = createSiweBindingUtils(URL);
const message = `example.app wants you to sign in with your Ethereum account:
0x0000000000000000000000000000000000000001

URI: https://example.app/login
Version: 1
Chain ID: 1
Nonce: abc
Issued At: 2021-09-30T16:25:24Z`;
const parsed = siwe.parseSiweMessage(message);
if (
  !parsed ||
  siwe.getSiweBindingIssues(parsed, {
    domain: 'example.app',
    origin: 'https://example.app',
    chainId: '0x1',
  }).length !== 0 ||
  !isSpendingPermitPrimaryType('Permit')
) {
  throw new Error('SIWE binding mismatch');
}

const address = '0x' + '11'.repeat(20);
const watch = createWatchAssetValidation({
  isValidEvmAddress: (value) =>
    typeof value === 'string' && /^0x[0-9a-fA-F]{40}$/.test(value),
  getSafeImageUrl: (value) =>
    typeof value === 'string' && value.startsWith('https://') ? value : undefined,
});
if (
  !watch.isValidWatchAssetRequest({
    method: 'wallet_watchAsset',
    params: [{type: 'ERC20', options: {address}}],
  }) ||
  watch.isValidWatchAssetRequest({
    method: 'wallet_watchAsset',
    params: [{type: 'ERC721', options: {address}}],
  })
) {
  throw new Error('Watch asset validation mismatch');
}

const params = createRequestParamValidation({
  isValidEvmAddress: (value) =>
    typeof value === 'string' && /^0x[0-9a-fA-F]{40}$/.test(value),
  isValidHttpsRpcUrl: (value) =>
    typeof value === 'string' && value.startsWith('https://'),
  getSafeImageUrl: (value) =>
    typeof value === 'string' && value.startsWith('https://') ? value : undefined,
});
params.validateSwitchEthereumChain([{chainId: '0x1'}]);
try {
  params.validateSwitchEthereumChain([{chainId: '1'}]);
  throw new Error('Expected switch-chain rejection');
} catch (error) {
  if (error.code !== -32602) {
    throw error;
  }
}

globalThis.print('Dapp provider vectors passed');
