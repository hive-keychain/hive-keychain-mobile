import {JsonRpcProvider} from 'ethers';
import {PROVISIONAL_EVM_NETWORK} from './evm-network.utils';

/**
 * Provisional discovery/balance RPC — same Sepolia endpoint as M3 sends until
 * the indexed testnet decision lands.
 */
export const PROVISIONAL_EVM_DISCOVERY_RPC_URL = PROVISIONAL_EVM_NETWORK.rpcUrl;

/** Match the extension derive-wallet balance probe timeout. */
const BALANCE_TIMEOUT_MS = 2_000;

export const createEvmBalanceReader = (
  rpcUrl: string = PROVISIONAL_EVM_DISCOVERY_RPC_URL,
) => {
  const provider = new JsonRpcProvider(rpcUrl);

  return async (address: string): Promise<bigint> => {
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        provider.getBalance(address),
        new Promise<never>((_, reject) => {
          timeoutId = setTimeout(
            () => reject(new Error('evm_discovery_rpc_timeout')),
            BALANCE_TIMEOUT_MS,
          );
        }),
      ]);
    } finally {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    }
  };
};
