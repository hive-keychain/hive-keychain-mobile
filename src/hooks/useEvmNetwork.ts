import {useEffect, useState} from 'react';
import {
  EvmNetwork,
  ensureActiveEvmNetwork,
  getEvmNetworks,
  getSelectedEvmNetwork,
  selectEvmNetwork,
  subscribeEvmNetwork,
  subscribeEvmNetworks,
} from 'utils/evm/evm-network.utils';

export const useEvmNetwork = () => {
  const [network, setNetwork] = useState<EvmNetwork>(getSelectedEvmNetwork());
  const [networks, setNetworks] = useState<EvmNetwork[]>(getEvmNetworks());

  useEffect(() => {
    let cancelled = false;
    void ensureActiveEvmNetwork().then((next) => {
      if (!cancelled) {
        setNetwork(next);
        setNetworks(getEvmNetworks());
      }
    });
    const unsubscribeNetwork = subscribeEvmNetwork((next) => {
      if (!cancelled) {
        setNetwork(next);
      }
    });
    const unsubscribeCatalog = subscribeEvmNetworks((next) => {
      if (!cancelled) {
        setNetworks(next);
      }
    });
    return () => {
      cancelled = true;
      unsubscribeNetwork();
      unsubscribeCatalog();
    };
  }, []);

  return {
    network,
    networks,
    select: selectEvmNetwork,
  };
};
