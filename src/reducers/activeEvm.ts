import {ActionPayload} from 'actions/interfaces';
import {
  FORGET_ACCOUNTS,
  INIT_EVM_ACCOUNTS,
  LOCK,
  SET_ACTIVE_EVM_ADDRESS,
} from 'actions/types';

type ActiveEvmState = {
  address?: string;
};

type Payload = {address?: string; accounts?: Array<{address: string}>};

const activeEvmReducer = (
  state: ActiveEvmState = {},
  {type, payload}: ActionPayload<Payload>,
): ActiveEvmState => {
  switch (type) {
    case SET_ACTIVE_EVM_ADDRESS:
      return {address: payload?.address};
    case INIT_EVM_ACCOUNTS: {
      const accounts = payload?.accounts ?? [];
      if (!accounts.length) {
        return {};
      }
      if (
        state.address &&
        accounts.some(
          (account) =>
            account.address.toLowerCase() === state.address!.toLowerCase(),
        )
      ) {
        return state;
      }
      return {address: accounts[0].address};
    }
    case LOCK:
    case FORGET_ACCOUNTS:
      return {};
    default:
      return state;
  }
};

export default activeEvmReducer;
