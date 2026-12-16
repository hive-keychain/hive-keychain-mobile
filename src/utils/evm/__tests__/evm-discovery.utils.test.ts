/**
 * @jest-environment node
 */
import {ethers} from 'ethers';
import {getEvmAccountDerivationPath} from 'hive-keychain-commons/lib/evm/derivation-path.utils';
import {
  discoverEvmSeedAddresses,
  getSelectedDiscoveredAddresses,
} from '../evm-discovery.utils';

describe('evm-discovery.utils', () => {
  const deriveAddress = (index: number) => ({
    index,
    path: getEvmAccountDerivationPath(index),
    address: `0x${index.toString(16).padStart(40, '0')}`,
  });

  const balances = (valuesEther: number[]) => async (address: string) => {
    const index = Number.parseInt(address.slice(2), 16);
    const ether = valuesEther[index] ?? 0;
    return ethers.parseEther(String(ether));
  };

  it('keeps only the first address when the first two balances are empty', async () => {
    const discovered = await discoverEvmSeedAddresses(
      deriveAddress,
      balances([0, 0]),
    );

    expect(discovered).toHaveLength(2);
    expect(getSelectedDiscoveredAddresses(discovered).map((e) => e.index)).toEqual(
      [0],
    );
  });

  it('keeps funded addresses before the trailing empty stop pair', async () => {
    const discovered = await discoverEvmSeedAddresses(
      deriveAddress,
      balances([0, 1, 0.5, 0, 0]),
    );

    expect(discovered.map((e) => e.index)).toEqual([0, 1, 2, 3, 4]);
    expect(getSelectedDiscoveredAddresses(discovered).map((e) => e.index)).toEqual(
      [0, 1, 2],
    );
  });

  it('stops before a funded address that sits after two consecutive empties', async () => {
    const discovered = await discoverEvmSeedAddresses(
      deriveAddress,
      balances([0, 0, 1]),
    );

    expect(discovered.map((e) => e.index)).toEqual([0, 1]);
    expect(getSelectedDiscoveredAddresses(discovered).map((e) => e.index)).toEqual(
      [0],
    );
  });

  it('treats sub-threshold dust as empty at six decimal places', async () => {
    const discovered = await discoverEvmSeedAddresses(
      deriveAddress,
      async () => ethers.parseEther('0.0000004'),
    );

    expect(discovered).toHaveLength(2);
    expect(discovered.every((entry) => entry.balanceEtherRounded === 0)).toBe(
      true,
    );
    expect(getSelectedDiscoveredAddresses(discovered).map((e) => e.index)).toEqual(
      [0],
    );
  });

  it('treats token-only addresses with zero native balance as empty', async () => {
    const discovered = await discoverEvmSeedAddresses(
      deriveAddress,
      balances([1, 0, 0]),
    );

    expect(getSelectedDiscoveredAddresses(discovered).map((e) => e.index)).toEqual(
      [0],
    );
  });
});
