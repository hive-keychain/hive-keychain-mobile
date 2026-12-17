import {
  EvmChainQrPayload,
  decodeEvmChainQrPayload,
  isEvmChainQrUrl,
} from 'hive-keychain-commons/lib/evm/evm-chain-qr.utils';

export {decodeEvmChainQrPayload, isEvmChainQrUrl};

export type EvmChainQrFormValues = {
  name: string;
  chainId: string;
  symbol: string;
  rpcUrls: string[];
  explorerUrl: string;
  testnet: boolean;
};

export const evmChainQrFormValues = (
  payload: EvmChainQrPayload,
): EvmChainQrFormValues => ({
  name: payload.chain.name,
  chainId: payload.chain.chainId,
  symbol: payload.chain.symbol,
  rpcUrls: payload.chain.rpcUrls,
  explorerUrl: payload.chain.explorerUrl ?? '',
  testnet: payload.chain.testnet === true,
});

type Listener = () => void;
const listeners = new Set<Listener>();
let pending: EvmChainQrFormValues | null = null;

/** Hold a scanned chain until the network form is open. Not saved yet. */
export const setPendingEvmChainQrDraft = (draft: EvmChainQrFormValues) => {
  pending = draft;
  listeners.forEach((listener) => listener());
};

export const consumePendingEvmChainQrDraft =
  (): EvmChainQrFormValues | null => {
    const draft = pending;
    pending = null;
    return draft;
  };

export const subscribePendingEvmChainQrDraft = (
  listener: Listener,
): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
