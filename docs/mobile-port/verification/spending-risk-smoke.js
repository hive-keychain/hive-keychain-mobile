// Standalone Metro entry, not imported by the wallet.
import {
  classifyDecodedCall,
  classifyTypedData,
  isUnlimitedAmount,
} from 'hive-keychain-commons/lib/evm/spending-permission.utils';
import {
  buildWarningsForSecurityReasons,
  getWarningForReason,
} from 'hive-keychain-commons/lib/evm/security-reason.utils';
import {getTypedDataMessage} from 'hive-keychain-commons/lib/evm/typed-data-message.utils';

const maxUint256 = (BigInt(1) << BigInt(256)) - BigInt(1);
if (!isUnlimitedAmount(maxUint256, 256) || isUnlimitedAmount(BigInt(1), 256)) {
  throw new Error('Unlimited amount mismatch');
}

const allowance = classifyDecodedCall({
  method: 'approve',
  inputs: [
    {name: 'spender', type: 'address'},
    {name: 'amount', type: 'uint256'},
  ],
  args: ['0x' + '22'.repeat(20), maxUint256],
  tokenAddress: '0x' + '11'.repeat(20),
  tokenSymbol: 'TKN',
});
if (
  !allowance ||
  allowance.operationNameKey !== 'evm_operation_unlimited_approval' ||
  !allowance.entries[0]?.unlimited
) {
  throw new Error('Decoded approve classification mismatch');
}

const permit = classifyTypedData({
  primaryType: 'Permit',
  domain: {name: 'TKN', verifyingContract: '0x' + '11'.repeat(20)},
  message: {
    spender: '0x' + '22'.repeat(20),
    value: maxUint256.toString(),
  },
});
if (!permit || !permit.entries[0]?.unlimited) {
  throw new Error('Typed-data permit classification mismatch');
}

if (getWarningForReason('mixer').message !== 'evm_security_reason_mixer') {
  throw new Error('Security reason mapping mismatch');
}
const warnings = buildWarningsForSecurityReasons(
  ['mixer', 'mixer', 'phishing_activities'],
  true,
);
if (
  warnings.length !== 2 ||
  warnings[0].message !== 'evm_security_reason_mixer'
) {
  throw new Error('Security reason dedupe mismatch');
}

const parsed = getTypedDataMessage('{"primaryType":"Permit"}');
if (parsed.primaryType !== 'Permit') {
  throw new Error('Typed-data message parse mismatch');
}

globalThis.print('Spending and risk vectors passed');
