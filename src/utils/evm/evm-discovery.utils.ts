import {ethers} from 'ethers';

export type DiscoveredEvmAddress = {
  index: number;
  path: string;
  address: string;
  balanceEtherRounded: number;
  selected: boolean;
};

export type DeriveEvmAddress = (index: number) => {
  address: string;
  path: string;
};

/**
 * Extension parity: scan derived addresses until two consecutive native
 * balances round to 0 at six decimal places. Index 0 is always selected;
 * the trailing empty pair used as the stop condition is not.
 */
export const discoverEvmSeedAddresses = async (
  deriveAddress: DeriveEvmAddress,
  getBalanceWei: (address: string) => Promise<bigint>,
): Promise<DiscoveredEvmAddress[]> => {
  const wallets: DiscoveredEvmAddress[] = [];
  let consecutiveEmptyWallets = 0;

  for (let i = 0; ; i++) {
    const derived = deriveAddress(i);
    const wei = await getBalanceWei(derived.address);
    const balance = Number(Number(ethers.formatEther(wei)).toFixed(6));
    wallets.push({
      index: i,
      path: derived.path,
      address: derived.address,
      balanceEtherRounded: balance,
      selected: true,
    });

    if (balance === 0) {
      consecutiveEmptyWallets++;
    } else {
      consecutiveEmptyWallets = 0;
    }

    if (consecutiveEmptyWallets === 2) {
      break;
    }
  }

  return wallets.map((entry, index) => ({
    ...entry,
    selected: index < wallets.length - 2 || index === 0,
  }));
};

export const getSelectedDiscoveredAddresses = (
  discovered: readonly DiscoveredEvmAddress[],
): DiscoveredEvmAddress[] => discovered.filter((entry) => entry.selected);
