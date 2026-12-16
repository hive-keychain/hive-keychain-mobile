// Standalone Metro entry, not imported by the wallet.
import Decimal from 'decimal.js';
import {URL} from 'whatwg-url-without-unicode';
import {matchesRpcChainId} from 'hive-keychain-commons/lib/evm/chain-id.utils';
import {createGasFeeCalculator} from 'hive-keychain-commons/lib/evm/gas-fee.utils';
import {isEvmRpcInfrastructureFailure} from 'hive-keychain-commons/lib/evm/rpc-failure.utils';
import {createRpcUrlPredicates} from 'hive-keychain-commons/lib/evm/rpc-url.utils';

const rpc = createRpcUrlPredicates(URL);
if (
  !rpc.isValidHttpOrHttpsRpcUrl('http://localhost:8545') ||
  rpc.isValidHttpsRpcUrl('http://localhost:8545') ||
  !rpc.isValidHttpsRpcUrl('https://rpc.example') ||
  rpc.isValidHttpOrHttpsRpcUrl('not a URL') ||
  !matchesRpcChainId('0XAB', '0xab') ||
  matchesRpcChainId('0x0ab', '0xab') ||
  !isEvmRpcInfrastructureFailure({code: 'TIMEOUT'}) ||
  isEvmRpcInfrastructureFailure({code: 'CALL_EXCEPTION'})
) {
  throw new Error('RPC validation or failover mismatch');
}
const fees = createGasFeeCalculator(Decimal);
const sample = BigInt('9007199254740993');
if (
  fees.rpcTiers.fromGasPrice(sample).medium.suggestedMaxFeePerGas !==
    '9007199.254740992' ||
  fees.rpcTiers.fromBaseFee(sample, BigInt(1)).low.suggestedMaxPriorityFeePerGas !==
    '0.001' ||
  fees.getBufferedGasLimit(BigInt(21000), true) !== 31500
) {
  throw new Error('Gas tier or gas limit mismatch');
}
globalThis.print('Network and fee vectors passed');
