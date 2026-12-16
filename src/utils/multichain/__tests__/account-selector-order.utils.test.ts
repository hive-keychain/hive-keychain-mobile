import {
  displayOrderFromDropdownValues,
  hiveAccountsFromDisplayOrder,
  resolveAccountSelectorDisplayOrder,
  sortSelectorItemsByDisplayOrder,
} from '../account-selector-order.utils';
import {
  buildMultichainSelectorItems,
  encodeMultichainSelectorValue,
} from '../account-selector.utils';
import {EvmAccountSource} from 'utils/evm/evm-wallet.types';
import {EvmAccountRecord} from 'reducers/evmAccounts';
import {
  evmOrderRef,
  hiveOrderRef,
} from 'hive-keychain-commons/lib/evm/account-selector-order.utils';

describe('account-selector-order.utils', () => {
  const hive = [{name: 'alice', keys: {}}, {name: 'bob', keys: {}}] as any;
  const evm: EvmAccountRecord[] = [
    {
      address: '0x1111111111111111111111111111111111111111',
      seedId: 1,
      id: 0,
      path: "m/44'/60'/0'/0/0",
      order: 2,
      source: EvmAccountSource.SEED,
    },
    {
      address: '0x2222222222222222222222222222222222222222',
      seedId: 1,
      id: 1,
      path: "m/44'/60'/0'/0/1",
      order: 1,
      hide: true,
      source: EvmAccountSource.SEED,
    },
  ];

  it('builds a default order with visible EVM accounts only', () => {
    const visible = evm.filter((account) => !account.hide);
    const order = resolveAccountSelectorDisplayOrder([], hive, visible);
    expect(order[0]).toEqual(hiveOrderRef('alice'));
    expect(order[order.length - 1]).toEqual(evmOrderRef(1, 0));
  });

  it('sorts selector items by saved display order', () => {
    const visible = evm.filter((account) => !account.hide);
    const items = buildMultichainSelectorItems(hive, visible, 'all');
    const order = [
      evmOrderRef(1, 0),
      hiveOrderRef('bob'),
      hiveOrderRef('alice'),
    ];
    const sorted = sortSelectorItemsByDisplayOrder(items, order, visible);
    expect(sorted[0].kind).toBe('evm');
    expect(sorted[1].copyValue).toBe('bob');
  });

  it('rebuilds hive account array from display order', () => {
    const order = [hiveOrderRef('bob'), hiveOrderRef('alice')];
    expect(hiveAccountsFromDisplayOrder(hive, order).map((a) => a.name)).toEqual(
      ['bob', 'alice'],
    );
  });

  it('merges dropdown values into a full display order', () => {
    const visible = evm.filter((account) => !account.hide);
    const values = [
      encodeMultichainSelectorValue({
        kind: 'evm',
        address: visible[0].address,
      }),
      encodeMultichainSelectorValue({kind: 'hive', name: 'alice'}),
    ];
    const order = displayOrderFromDropdownValues(values, hive, visible);
    expect(order[0]).toEqual(evmOrderRef(1, 0));
    expect(order.some((ref) => ref.type === 'hive' && ref.name === 'bob')).toBe(
      true,
    );
  });
});
