import {useEffect, useState} from 'react';
import {
  EVM_NETWORKS,
  EvmNetwork,
  ensureSelectedEvmNetwork,
  getSelectedEvmNetwork,
  selectEvmNetwork,
  subscribeEvmNetwork,
} from 'utils/evm/evm-network.utils';

export const useEvmNetwork = () => {
  const [network, setNetwork] = useState<EvmNetwork>(getSelectedEvmNetwork());

  useEffect(() => {
    let cancelled = false;
    void ensureSelectedEvmNetwork().then((next) => {
      if (!cancelled) {
        setNetwork(next);
      }
    });
    const unsubscribe = subscribeEvmNetwork((next) => {
      if (!cancelled) {
        setNetwork(next);
      }
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  return {
    network,
    networks: EVM_NETWORKS,
    select: selectEvmNetwork,
  };
};
