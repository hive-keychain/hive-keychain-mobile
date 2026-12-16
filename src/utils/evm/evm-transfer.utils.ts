import {ethers, JsonRpcProvider} from 'ethers';
import {createEvmTransferValueEncoder} from 'hive-keychain-commons/lib/evm/transfer-value.utils';
import {
  EvmNetwork,
  PROVISIONAL_EVM_NETWORK,
} from './evm-network.utils';
import {
  createPendingId,
  EvmPendingTx,
  getActiveNonceBlockers,
  saveEvmPendingTx,
} from './evm-pending.utils';
import {
  EvmSignerAccountRef,
  resolveEvmSignerWallet,
} from './evm-signer.utils';

class AmountDecimal {
  constructor(private readonly amount: string | number) {}
  toFixed() {
    return String(this.amount).trim();
  }
}

const transferEncoder = createEvmTransferValueEncoder({
  Decimal: AmountDecimal,
  parseUnits: ethers.parseUnits,
  toQuantity: (value: bigint) => ethers.toBeHex(value),
});

export type EvmSendEstimate = {
  gasLimit: bigint;
  maxFeePerGas: bigint;
  maxPriorityFeePerGas: bigint;
  estimatedFeeWei: bigint;
  valueWei: bigint;
  nonce: number;
};

export const validateEvmRecipient = (address: string): boolean => {
  try {
    return ethers.isAddress(address.trim());
  } catch {
    return false;
  }
};

export const parseEvmSendAmount = (
  amount: string,
  decimals: number = PROVISIONAL_EVM_NETWORK.decimals,
): bigint => {
  const trimmed = amount.trim();
  if (!trimmed || Number(trimmed) < 0) {
    throw new Error('evm_invalid_amount');
  }
  return transferEncoder.getEvmTransferUnits(trimmed, decimals);
};

export const formatEvmNativeBalance = (
  wei: bigint,
  decimals: number = PROVISIONAL_EVM_NETWORK.decimals,
): string => {
  const formatted = ethers.formatUnits(wei, decimals);
  const [whole, fraction = ''] = formatted.split('.');
  return fraction ? `${whole}.${fraction.slice(0, 6)}` : whole;
};

export const estimateEvmNativeSend = async (
  from: string,
  to: string,
  amount: string,
  evmNetwork: EvmNetwork = PROVISIONAL_EVM_NETWORK,
): Promise<EvmSendEstimate> => {
  if (!validateEvmRecipient(to)) {
    throw new Error('evm_invalid_recipient');
  }
  const valueWei = parseEvmSendAmount(amount, evmNetwork.decimals);
  const provider = new JsonRpcProvider(evmNetwork.rpcUrl);
  const blockers = await getActiveNonceBlockers(from, evmNetwork.chainId);
  if (blockers.some((item) => item.status === 'unresolved')) {
    throw new Error('evm_unresolved_pending');
  }

  const network = await provider.getNetwork();
  if (Number(network.chainId) !== evmNetwork.chainId) {
    throw new Error('evm_chain_mismatch');
  }

  const feeData = await provider.getFeeData();
  const maxPriorityFeePerGas = feeData.maxPriorityFeePerGas ?? 1_000_000n;
  const maxFeePerGas =
    feeData.maxFeePerGas ?? maxPriorityFeePerGas * 2n + (feeData.gasPrice ?? 0n);
  const gasLimit = await provider.estimateGas({
    from,
    to: to.trim(),
    value: valueWei,
  });
  const bufferedGas = (gasLimit * 12n) / 10n;
  const pendingNonce = await provider.getTransactionCount(from, 'pending');
  const blockedNonces = blockers.map((item) => item.nonce);
  let nonce = pendingNonce;
  while (blockedNonces.includes(nonce)) {
    nonce += 1;
  }

  return {
    gasLimit: bufferedGas,
    maxFeePerGas,
    maxPriorityFeePerGas,
    estimatedFeeWei: bufferedGas * maxFeePerGas,
    valueWei,
    nonce,
  };
};

export const broadcastEvmNativeSend = async (
  mk: string,
  account: EvmSignerAccountRef,
  to: string,
  amount: string,
  estimate: EvmSendEstimate,
  evmNetwork: EvmNetwork = PROVISIONAL_EVM_NETWORK,
): Promise<EvmPendingTx> => {
  const wallet = await resolveEvmSignerWallet(mk, account);
  const provider = new JsonRpcProvider(evmNetwork.rpcUrl);
  const signer = wallet.connect(provider);
  const tx = await signer.sendTransaction({
    to: to.trim(),
    value: estimate.valueWei,
    gasLimit: estimate.gasLimit,
    maxFeePerGas: estimate.maxFeePerGas,
    maxPriorityFeePerGas: estimate.maxPriorityFeePerGas,
    nonce: estimate.nonce,
    chainId: evmNetwork.chainId,
  });

  const now = Date.now();
  const record: EvmPendingTx = {
    id: createPendingId(),
    from: account.address,
    to: to.trim(),
    valueWei: estimate.valueWei.toString(),
    chainId: evmNetwork.chainId,
    nonce: estimate.nonce,
    hash: tx.hash,
    status: 'pending',
    createdAt: now,
    updatedAt: now,
  };
  await saveEvmPendingTx(record);
  return record;
};
