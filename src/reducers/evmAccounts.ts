import {ActionPayload} from 'actions/interfaces';
import {FORGET_ACCOUNTS, INIT_EVM_ACCOUNTS, LOCK} from 'actions/types';
import {EvmAccountSource} from 'utils/evm/evm-wallet.types';

/**
 * Public EVM accounts only. Seeds and private keys stay in encrypted storage
 * and are cleared from memory on lock / full wallet reset.
 */
export type EvmAccountRecord = {
  address: string;
  seedId: number;
  id: number;
  path: string;
  nickname?: string;
  order?: number;
  hide?: boolean;
  source: EvmAccountSource.SEED | EvmAccountSource.IMPORTED;
};

type EvmAccountsPayload = {accounts?: EvmAccountRecord[]};

const evmAccountsReducer = (
  state: EvmAccountRecord[] = [],
  {type, payload}: ActionPayload<EvmAccountsPayload>,
): EvmAccountRecord[] => {
  switch (type) {
    case INIT_EVM_ACCOUNTS:
      return payload?.accounts ?? [];
    case LOCK:
    case FORGET_ACCOUNTS:
      return [];
    default:
      return state;
  }
};

export default evmAccountsReducer;
