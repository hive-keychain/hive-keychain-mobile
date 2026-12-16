import {ActionPayload, LastAccount} from 'actions/interfaces';
import {persistReducer} from 'redux-persist';
import {
  ACTIVE_ACCOUNT,
  ADD_ACCOUNT,
  FORGET_ACCOUNT,
  FORGET_ACCOUNTS,
  INIT_EVM_ACCOUNTS,
} from '../actions/types';
import {persistConfig} from './configs';

const lastAccountReducer = (
  state = {has: false},
  {type, payload}: ActionPayload<any>,
): LastAccount => {
  switch (type) {
    case ADD_ACCOUNT:
      return {...state, has: true};
    case INIT_EVM_ACCOUNTS:
      // Persist wallet presence for EVM-only installs so unlock (not signup)
      // shows after lock or restart while Redux EVM accounts are cleared.
      if (payload?.accounts?.length) {
        return {...state, has: true};
      }
      return state;
    case FORGET_ACCOUNTS:
      return {has: false};
    case FORGET_ACCOUNT:
      return {has: state.has};
    case ACTIVE_ACCOUNT:
      if (payload!.name) {
        return {has: true, name: payload!.name};
      } else {
        return state;
      }
    default:
      return state;
  }
};

export default persistReducer(
  persistConfig('hasAccountsPersist'),
  lastAccountReducer,
);
