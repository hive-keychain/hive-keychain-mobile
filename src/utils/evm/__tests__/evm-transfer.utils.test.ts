import {
  formatEvmNativeBalance,
  parseEvmSendAmount,
  validateEvmRecipient,
} from '../evm-transfer.utils';

describe('evm-transfer.utils', () => {
  it('validates recipients', () => {
    expect(validateEvmRecipient('0x0000000000000000000000000000000000000001')).toBe(
      true,
    );
    expect(validateEvmRecipient('not-an-address')).toBe(false);
  });

  it('parses and formats native amounts', () => {
    expect(parseEvmSendAmount('1.5')).toBe(1500000000000000000n);
    expect(formatEvmNativeBalance(1500000000000000000n)).toBe('1.5');
  });
});
