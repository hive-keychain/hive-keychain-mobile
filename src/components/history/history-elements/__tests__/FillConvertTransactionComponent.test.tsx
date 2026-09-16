import {render} from '@testing-library/react-native';
import ItemCardExpandable from 'components/ui/ItemCardExpandable';
import React from 'react';
import {Theme} from 'src/context/theme.context';
import {
  FillCollateralizedConvert,
  FillConvert,
} from 'src/interfaces/transaction.interface';
import FillCollateralizedConvertTransactionComponent from '../FillCollateralizedConvertTransactionComponent';
import FillConvertTransactionComponent from '../FillConvertTransactionComponent';

jest.mock('components/ui/ItemCardExpandable', () => ({
  __esModule: true,
  default: jest.fn(() => null),
}));

const getLastItemCardProps = () =>
  (ItemCardExpandable as jest.Mock).mock.calls.at(-1)?.[0];

const baseTransaction = {
  blockNumber: 1,
  txId: 'transaction-id',
  index: 0,
  key: 'transaction-key',
  type: 'convert' as const,
  timestamp: '2026-09-16T00:00:00',
  url: '',
};

describe('filled conversion history', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows a regular conversion from HBD to HIVE', () => {
    const transaction: FillConvert = {
      ...baseTransaction,
      subType: 'fill_convert_request',
      amount_in: '12.345 HBD',
      amount_out: '34.567 HIVE',
    };

    render(
      <FillConvertTransactionComponent
        transaction={transaction}
        user={{} as never}
        locale="en-US"
        theme={Theme.LIGHT}
      />,
    );

    expect(getLastItemCardProps().textLine2).toBe(
      '12.345 HBD => 34.567 HIVE',
    );
  });

  it('shows a collateralized conversion from HIVE to HBD', () => {
    const transaction: FillCollateralizedConvert = {
      ...baseTransaction,
      subType: 'fill_collateralized_convert_request',
      amount_in: '34.567 HIVE',
      amount_out: '12.345 HBD',
    };

    render(
      <FillCollateralizedConvertTransactionComponent
        transaction={transaction}
        user={{} as never}
        locale="en-US"
        theme={Theme.LIGHT}
      />,
    );

    expect(getLastItemCardProps().textLine2).toBe(
      '34.567 HIVE => 12.345 HBD',
    );
  });
});
