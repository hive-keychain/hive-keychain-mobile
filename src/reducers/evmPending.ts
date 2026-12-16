import {ActionPayload} from 'actions/interfaces';
import {FORGET_ACCOUNTS, LOCK, SET_EVM_PENDING} from 'actions/types';
import {EvmPendingTx} from 'utils/evm/evm-pending.utils';

type Payload = {pending?: EvmPendingTx[]};

const evmPendingReducer = (
  state: EvmPendingTx[] = [],
  {type, payload}: ActionPayload<Payload>,
): EvmPendingTx[] => {
  switch (type) {
    case SET_EVM_PENDING:
      return payload?.pending ?? [];
    case LOCK:
    case FORGET_ACCOUNTS:
      return [];
    default:
      return state;
  }
};

export default evmPendingReducer;
