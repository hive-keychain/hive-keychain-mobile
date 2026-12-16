import {EvmAccountRecord} from 'reducers/evmAccounts';
import {EvmAccountSource} from 'utils/evm/evm-wallet.types';
import {
  buildEvmSelectorItem,
  buildHiveSelectorItem,
  buildMultichainSelectorItems,
  encodeMultichainSelectorValue,
  filterMultichainSelectorItems,
  parseMultichainSelectorValue,
  resolveSelectedMultichainItem,
} from '../account-selector.utils';

describe('account-selector.utils', () => {
  const hive = {name: 'alice', keys: {}};
  const evm: EvmAccountRecord = {
    address: '0x1234567890abcdef1234567890abcdef12345678',
    seedId: 1,
    id: 0,
    path: "m/44'/60'/0'/0/0",
    nickname: 'Main',
    source: EvmAccountSource.SEED,
  };

  it('encodes and parses selector values', () => {
    expect(
      parseMultichainSelectorValue(
        encodeMultichainSelectorValue({kind: 'hive', name: 'alice'}),
      ),
    ).toEqual({kind: 'hive', name: 'alice'});
    expect(
      parseMultichainSelectorValue(
        encodeMultichainSelectorValue({
          kind: 'evm',
          address: evm.address,
        }),
      ),
    ).toEqual({kind: 'evm', address: evm.address});
    expect(parseMultichainSelectorValue('nope')).toBeNull();
  });

  it('builds hive and evm list items', () => {
    const hiveItem = buildHiveSelectorItem(hive as any);
    expect(hiveItem.label).toBe('@alice');
    expect(hiveItem.copyValue).toBe('alice');
    expect(hiveItem.kind).toBe('hive');

    const evmItem = buildEvmSelectorItem(evm);
    expect(evmItem.kind).toBe('evm');
    expect(evmItem.copyValue).toBe(evm.address);
    expect(evmItem.label).toContain('Main');
  });

  it('filters by account type', () => {
    const all = buildMultichainSelectorItems([hive as any], [evm], 'all');
    expect(all).toHaveLength(2);
    expect(buildMultichainSelectorItems([hive as any], [evm], 'hive')).toHaveLength(
      1,
    );
    expect(buildMultichainSelectorItems([hive as any], [evm], 'evm')).toHaveLength(
      1,
    );
  });

  it('searches by name, nickname, and address', () => {
    const items = buildMultichainSelectorItems([hive as any], [evm], 'all');
    expect(filterMultichainSelectorItems(items, 'alice')).toHaveLength(1);
    expect(filterMultichainSelectorItems(items, 'Main')).toHaveLength(1);
    expect(
      filterMultichainSelectorItems(items, evm.address.slice(0, 10)),
    ).toHaveLength(1);
  });

  it('resolves the active selection preferring the current chain', () => {
    const items = buildMultichainSelectorItems([hive as any], [evm], 'all');
    expect(
      resolveSelectedMultichainItem(items, 'alice', evm.address, true)?.kind,
    ).toBe('evm');
    expect(
      resolveSelectedMultichainItem(items, 'alice', evm.address, false)?.kind,
    ).toBe('hive');
  });
});
