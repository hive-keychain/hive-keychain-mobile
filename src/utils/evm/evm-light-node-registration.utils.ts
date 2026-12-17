import AsyncStorage from '@react-native-async-storage/async-storage';
import {KeychainStorageKeyEnum} from 'src/enums/keychainStorageKey.enum';
import {
  ensureEvmNetworkCatalog,
  getEvmNetworkByChainId,
  getSelectedEvmNetwork,
} from './evm-network.utils';
import {
  addEvmChainToSetup,
  getEvmSetupChainIds,
  subscribeEvmSetupChains,
} from './evm-setup-chains.utils';

/**
 * Same Light Node register call as the extension. `new: false` asks for
 * catchup because the address may already have history. Custom chains are
 * enabled for the wallet and are not part of this queue.
 */
const REGISTER_URL = 'https://evm.hive-keychain.com/register';
const STORAGE_KEY = KeychainStorageKeyEnum.EVM_LIGHT_NODE_REGISTRATION;
const REQUEST_TIMEOUT_MS = 15_000;
const DEFAULT_ADDRESS_LIMIT = 20;
const DEFAULT_CHAIN_LIMIT = 10;
const DEFAULT_COMBINATION_LIMIT = 200;
const MAX_REQUESTS_PER_RUN = 5;
const PENDING_RECONCILIATION_MS = 30 * 60 * 1000;
const REGISTERED_RECONCILIATION_MS = 24 * 60 * 60 * 1000;
const PERMANENT_REJECTION_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_RETRY_DELAY_MS = 6 * 60 * 60 * 1000;
const RATE_LIMIT_FALLBACK_MS = 5 * 60 * 1000;
const CHAIN_RETRY_MS = 60 * 60 * 1000;
const ADDRESS_PATTERN = /^0x[a-f0-9]{40}$/;
const PERMANENT_REJECTION_CODES = new Set(['ADDRESS_NOT_ELIGIBLE']);

export type EvmRegistrationStatus =
  | 'QUEUED'
  | 'PENDING'
  | 'REGISTERED'
  | 'REJECTED';

type RegistrationEntry = {
  chainId: number;
  address: string;
  status: EvmRegistrationStatus;
  attempts: number;
  revision: number;
  nextAttemptAt: number;
  lastAttemptAt?: number;
  lastConfirmedAt?: number;
  rejectionCode?: string;
  rejectionReason?: string;
};

type RegistrationLimits = {
  addresses: number;
  chains: number;
  combinations: number;
};

type RegistrationState = {
  entries: Record<string, RegistrationEntry>;
  limits: RegistrationLimits;
  nextRevision: number;
  retryAt: number;
  chainProbes: Record<number, number>;
};

type RegistrationResult = {
  chainId: number;
  address: string;
  registered?: boolean;
  registrationStatus?: string;
  code?: string;
  reason?: string;
  retryAfterSeconds?: number;
};

type RegistrationBatch = {
  chainIds: number[];
  addresses: string[];
  revisions: Map<string, number>;
};

export class EvmLightNodeRequestError extends Error {
  constructor(
    readonly status: number,
    readonly data: unknown,
    readonly retryAfter?: string | null,
  ) {
    super('evm_light_node_request_failed');
    this.name = 'EvmLightNodeRequestError';
  }
}

type PostRegister = (body: {
  chainIds: number[];
  addresses: string[];
  new: false;
}) => Promise<unknown>;

let now = () => Date.now();
let random = () => Math.random();
let postRegister: PostRegister;
let lastAddresses: string[] = [];
let registrationGeneration = 0;
let state: RegistrationState | null = null;
let loadPromise: Promise<RegistrationState> | null = null;
let tail: Promise<void> = Promise.resolve();
let activeProcessor: Promise<void> | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;

const pairKey = (chainId: number, address: string) =>
  `${chainId}:${address}`;

const defaultState = (): RegistrationState => ({
  entries: {},
  limits: {
    addresses: DEFAULT_ADDRESS_LIMIT,
    chains: DEFAULT_CHAIN_LIMIT,
    combinations: DEFAULT_COMBINATION_LIMIT,
  },
  nextRevision: 1,
  retryAt: 0,
  chainProbes: {},
});

const exclusive = <T>(action: () => Promise<T>): Promise<T> => {
  const run = tail.then(action, action);
  tail = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
};

const normalizeLimit = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0
    ? value
    : fallback;

const normalizeAddress = (address: string): string | undefined => {
  const normalized = address.trim().toLowerCase();
  return ADDRESS_PATTERN.test(normalized) ? normalized : undefined;
};

const readState = async (): Promise<RegistrationState> => {
  if (state) return state;
  if (!loadPromise) {
    loadPromise = (async () => {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      const next = defaultState();
      if (!raw) {
        state = next;
        return next;
      }
      try {
        const parsed = JSON.parse(raw) as Partial<RegistrationState>;
        next.nextRevision = normalizeLimit(parsed.nextRevision, 1);
        next.retryAt = normalizeLimit(parsed.retryAt, 0);
        next.limits = {
          addresses: normalizeLimit(
            parsed.limits?.addresses,
            DEFAULT_ADDRESS_LIMIT,
          ),
          chains: normalizeLimit(parsed.limits?.chains, DEFAULT_CHAIN_LIMIT),
          combinations: normalizeLimit(
            parsed.limits?.combinations,
            DEFAULT_COMBINATION_LIMIT,
          ),
        };
        for (const [chainId, probeAt] of Object.entries(
          parsed.chainProbes ?? {},
        )) {
          const id = Number(chainId);
          if (Number.isSafeInteger(id) && id > 0) {
            next.chainProbes[id] = normalizeLimit(probeAt, 0);
          }
        }
        for (const candidate of Object.values(parsed.entries ?? {})) {
          if (!candidate || typeof candidate !== 'object') continue;
          const entry = candidate as RegistrationEntry;
          const address = normalizeAddress(entry.address ?? '');
          if (!address || !Number.isSafeInteger(entry.chainId) || entry.chainId <= 0) {
            continue;
          }
          const status: EvmRegistrationStatus = [
            'QUEUED',
            'PENDING',
            'REGISTERED',
            'REJECTED',
          ].includes(entry.status)
            ? entry.status
            : 'QUEUED';
          const key = pairKey(entry.chainId, address);
          next.entries[key] = {
            chainId: entry.chainId,
            address,
            status,
            attempts: Math.max(0, Number(entry.attempts) || 0),
            revision: normalizeLimit(entry.revision, next.nextRevision),
            nextAttemptAt: normalizeLimit(entry.nextAttemptAt, 0),
            lastAttemptAt: entry.lastAttemptAt,
            lastConfirmedAt: entry.lastConfirmedAt,
            rejectionCode: entry.rejectionCode,
            rejectionReason: entry.rejectionReason,
          };
          next.nextRevision = Math.max(
            next.nextRevision,
            next.entries[key].revision + 1,
          );
        }
      } catch {
        // A damaged queue is rebuilt from the current accounts and chains.
      }
      state = next;
      return next;
    })().finally(() => {
      loadPromise = null;
    });
  }
  return loadPromise;
};

const saveState = async (next: RegistrationState) => {
  state = next;
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
};

const enabledPublicChainIds = async (): Promise<number[]> => {
  await ensureEvmNetworkCatalog();
  return getEvmSetupChainIds().filter((chainId) => {
    const network = getEvmNetworkByChainId(chainId);
    return !!network && network.custom !== true;
  });
};

const getJitter = (maximumMs: number): number =>
  Math.floor(random() * Math.max(1, maximumMs));

const getRetryDelay = (attempts: number): number =>
  Math.min(MAX_RETRY_DELAY_MS, 30_000 * 2 ** Math.min(attempts, 9)) +
  getJitter(30_000);

const retrySecondsToMs = (seconds: unknown): number =>
  typeof seconds === 'number' &&
  Number.isFinite(seconds) &&
  seconds > 0 &&
  seconds <= Number.MAX_SAFE_INTEGER / 1000
    ? Math.ceil(seconds * 1000)
    : 0;

const getEntryDueAt = (current: RegistrationState, entry: RegistrationEntry) =>
  Math.max(entry.nextAttemptAt, current.chainProbes[entry.chainId] ?? 0);

const resultStatus = (result: RegistrationResult): string | undefined => {
  if (
    ['REGISTERED', 'PENDING', 'REJECTED', 'NOT_ACCEPTED'].includes(
      result.registrationStatus ?? '',
    )
  ) {
    return result.registrationStatus;
  }
  return result.registrationStatus === undefined && result.registered === true
    ? 'REGISTERED'
    : undefined;
};

const applyRetry = (
  entry: RegistrationEntry,
  at: number,
  retryAfterSeconds?: number,
) => {
  entry.status = entry.status === 'PENDING' ? 'PENDING' : 'QUEUED';
  entry.attempts += 1;
  entry.lastAttemptAt = at;
  entry.nextAttemptAt =
    at + (retrySecondsToMs(retryAfterSeconds) || getRetryDelay(entry.attempts));
};

const applyResult = (
  entry: RegistrationEntry,
  result: RegistrationResult,
  at: number,
) => {
  entry.lastAttemptAt = at;
  switch (resultStatus(result)) {
    case 'REGISTERED':
      entry.status = 'REGISTERED';
      entry.attempts = 0;
      entry.lastConfirmedAt = at;
      entry.nextAttemptAt =
        at + REGISTERED_RECONCILIATION_MS + getJitter(60 * 60 * 1000);
      delete entry.rejectionCode;
      delete entry.rejectionReason;
      break;
    case 'PENDING':
      entry.status = 'PENDING';
      entry.attempts = 0;
      entry.nextAttemptAt =
        at +
        Math.max(
          PENDING_RECONCILIATION_MS,
          retrySecondsToMs(result.retryAfterSeconds),
        ) +
        getJitter(5 * 60 * 1000);
      break;
    case 'REJECTED':
      entry.rejectionCode = result.code;
      entry.rejectionReason = result.reason;
      if (result.code === 'REGISTRATION_RETRY_EXHAUSTED') {
        applyRetry(entry, at, result.retryAfterSeconds);
      } else {
        entry.status = 'REJECTED';
        entry.nextAttemptAt =
          at +
          (PERMANENT_REJECTION_CODES.has(result.code ?? '')
            ? PERMANENT_REJECTION_COOLDOWN_MS
            : getRetryDelay(entry.attempts + 1));
      }
      break;
    default:
      applyRetry(entry, at, result.retryAfterSeconds);
  }
};

const applyResults = (
  current: RegistrationState,
  batch: RegistrationBatch,
  results: RegistrationResult[],
  retryAfterSeconds?: number,
) => {
  const valid = new Map<string, RegistrationResult>();
  for (const result of results) {
    const address = normalizeAddress(String(result?.address ?? ''));
    if (!address || !Number.isSafeInteger(result?.chainId)) continue;
    const key = pairKey(result.chainId, address);
    if (batch.revisions.has(key)) valid.set(key, result);
  }
  const at = now();
  for (const [key, revision] of batch.revisions) {
    const entry = current.entries[key];
    if (entry?.revision !== revision) continue;
    const result = valid.get(key);
    if (result) applyResult(entry, result, at);
    else applyRetry(entry, at, retryAfterSeconds);
  }
};

const retryAfterHeaderMs = (header?: string | null): number => {
  if (!header) return 0;
  if (/^\d+$/.test(header.trim())) return retrySecondsToMs(Number(header));
  return Math.max(0, Date.parse(header) - now()) || 0;
};

const applyBatchError = (
  current: RegistrationState,
  batch: RegistrationBatch,
  error: unknown,
) => {
  const apiError =
    error instanceof EvmLightNodeRequestError ? error : undefined;
  const data =
    apiError?.data && typeof apiError.data === 'object'
      ? (apiError.data as {
          code?: string;
          reason?: string;
          error?: string;
          retryAfterSeconds?: number;
          results?: RegistrationResult[];
          limits?: Partial<RegistrationLimits>;
        })
      : {};
  const results = Array.isArray(data.results) ? data.results : [];
  if (apiError?.status === 429) {
    const retryMs =
      Math.max(
        retrySecondsToMs(data.retryAfterSeconds),
        retryAfterHeaderMs(apiError.retryAfter),
      ) || RATE_LIMIT_FALLBACK_MS;
    current.retryAt = Math.max(current.retryAt, now() + retryMs);
    applyResults(current, batch, results, retryMs / 1000);
    return;
  }
  if (apiError?.status === 400) {
    const nextProbeAt =
      batch.chainIds.length === 1
        ? now() + CHAIN_RETRY_MS + getJitter(5 * 60 * 1000)
        : 0;
    for (const chainId of batch.chainIds) {
      current.chainProbes[chainId] = nextProbeAt;
    }
    return;
  }
  if (apiError?.status === 413) {
    const smaller = {
      addresses: Math.min(
        current.limits.addresses,
        normalizeLimit(data.limits?.addresses, current.limits.addresses),
      ),
      chains: Math.min(
        current.limits.chains,
        normalizeLimit(data.limits?.chains, current.limits.chains),
      ),
      combinations: Math.min(
        current.limits.combinations,
        normalizeLimit(
          data.limits?.combinations,
          current.limits.combinations,
        ),
      ),
    };
    const addressCount = batch.addresses.length;
    const chainCount = batch.chainIds.length;
    const pairCount = addressCount * chainCount;
    if (
      addressCount <= smaller.addresses &&
      chainCount <= smaller.chains &&
      pairCount <= smaller.combinations
    ) {
      if (pairCount === 1) {
        applyResults(current, batch, []);
        return;
      }
      smaller.addresses = Math.max(1, Math.floor(addressCount / 2));
      smaller.chains = Math.max(1, Math.floor(chainCount / 2));
    }
    current.limits = smaller;
    return;
  }
  if (apiError?.status === 422 && !results.length && batch.revisions.size === 1) {
    applyResults(current, batch, [
      {
        chainId: batch.chainIds[0],
        address: batch.addresses[0],
        registered: false,
        registrationStatus: 'REJECTED',
        code: data.code,
        reason: data.reason ?? data.error,
        retryAfterSeconds: data.retryAfterSeconds,
      },
    ]);
    return;
  }
  applyResults(current, batch, results, data.retryAfterSeconds);
};

const createBatch = (
  current: RegistrationState,
  at: number,
): RegistrationBatch | undefined => {
  if (current.retryAt > at) return undefined;
  const due = Object.values(current.entries)
    .filter((entry) => getEntryDueAt(current, entry) <= at)
    .sort((left, right) => left.nextAttemptAt - right.nextAttemptAt);
  const first = due[0];
  if (!first) return undefined;
  const compatible =
    first.chainId in current.chainProbes
      ? due.filter((entry) => entry.chainId === first.chainId)
      : due.filter((entry) => !(entry.chainId in current.chainProbes));
  const chainLimit = Math.min(
    current.limits.chains,
    current.limits.combinations,
  );
  const chainIds = Array.from(
    new Set(
      compatible
        .filter((entry) => entry.address === first.address)
        .map((entry) => entry.chainId),
    ),
  ).slice(0, chainLimit);
  const addressLimit = Math.min(
    current.limits.addresses,
    Math.floor(current.limits.combinations / chainIds.length),
  );
  const addresses = Array.from(
    new Set(compatible.map((entry) => entry.address)),
  )
    .filter((address) =>
      chainIds.every((chainId) => {
        const entry = current.entries[pairKey(chainId, address)];
        return entry !== undefined && getEntryDueAt(current, entry) <= at;
      }),
    )
    .slice(0, addressLimit);
  if (!chainIds.length || !addresses.length) return undefined;
  return {
    chainIds,
    addresses,
    revisions: new Map(
      addresses.flatMap((address) =>
        chainIds.map((chainId) => {
          const key = pairKey(chainId, address);
          return [key, current.entries[key].revision] as const;
        }),
      ),
    ),
  };
};

const asResults = (payload: unknown): RegistrationResult[] => {
  if (Array.isArray(payload)) return payload as RegistrationResult[];
  if (payload && typeof payload === 'object' && 'results' in payload) {
    const results = (payload as {results?: unknown}).results;
    return Array.isArray(results) ? (results as RegistrationResult[]) : [];
  }
  return [];
};

const defaultPostRegister: PostRegister = async (body) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(REGISTER_URL, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new EvmLightNodeRequestError(
        response.status,
        data,
        response.headers.get('retry-after'),
      );
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
};

postRegister = defaultPostRegister;

const schedule = (current: RegistrationState) => {
  if (timer) clearTimeout(timer);
  const nextAt = Object.values(current.entries).reduce(
    (next, entry) => Math.min(next, getEntryDueAt(current, entry)),
    Number.POSITIVE_INFINITY,
  );
  const dueAt = Math.max(nextAt, current.retryAt);
  if (!Number.isFinite(dueAt)) return;
  const delay = Math.max(1000, dueAt - now());
  timer = setTimeout(() => {
    void processQueue();
  }, delay);
};

const reconcile = async (): Promise<void> => {
  const chainIds = new Set(await enabledPublicChainIds());
  await exclusive(async () => {
    const addresses = new Set(lastAddresses);
    const current = await readState();
    for (const [key, entry] of Object.entries(current.entries)) {
      if (!chainIds.has(entry.chainId) || !addresses.has(entry.address)) {
        delete current.entries[key];
      }
    }
    for (const chainId of Object.keys(current.chainProbes).map(Number)) {
      if (!chainIds.has(chainId)) delete current.chainProbes[chainId];
    }
    const at = now();
    for (const chainId of chainIds) {
      for (const address of addresses) {
        const key = pairKey(chainId, address);
        if (current.entries[key]) continue;
        current.entries[key] = {
          chainId,
          address,
          status: 'QUEUED',
          attempts: 0,
          revision: current.nextRevision++,
          nextAttemptAt: at,
        };
      }
    }
    await saveState(current);
  });
};

const submitBatch = async (batch: RegistrationBatch) => {
  try {
    const payload = await postRegister({
      chainIds: batch.chainIds,
      addresses: batch.addresses,
      new: false,
    });
    await exclusive(async () => {
      const current = await readState();
      if (batch.chainIds.length === 1) {
        delete current.chainProbes[batch.chainIds[0]];
      }
      applyResults(current, batch, asResults(payload));
      await saveState(current);
    });
  } catch (error) {
    await exclusive(async () => {
      const current = await readState();
      applyBatchError(current, batch, error);
      await saveState(current);
    });
  }
};

const processQueue = (): Promise<void> => {
  if (!activeProcessor) {
    activeProcessor = (async () => {
      try {
        for (let index = 0; index < MAX_REQUESTS_PER_RUN; index += 1) {
          const batch = await exclusive(async () =>
            createBatch(await readState(), now()),
          );
          if (!batch) return;
          await submitBatch(batch);
        }
      } finally {
        const current = await exclusive(async () => readState());
        schedule(current);
      }
    })().finally(() => {
      activeProcessor = undefined;
    });
  }
  return activeProcessor;
};

/** Queue every local address on every enabled public chain, then register. */
export const syncEvmLightNodeRegistration = async (
  addresses: readonly string[],
): Promise<void> => {
  const generation = ++registrationGeneration;
  lastAddresses = Array.from(
    new Set(
      addresses
        .map((address) => normalizeAddress(address))
        .filter((address): address is string => !!address),
    ),
  );
  await reconcile();
  if (generation !== registrationGeneration) return;
  await processQueue();
};

/**
 * Remember these accounts, enable the chain the wallet is using, and register.
 * Account create, import, restore, and unlock all come through here.
 */
export const registerEvmAccounts = async (
  accounts: readonly {address: string}[],
): Promise<void> => {
  const addresses = accounts.map((account) => account.address);
  lastAddresses = Array.from(
    new Set(
      addresses
        .map((address) => normalizeAddress(address))
        .filter((address): address is string => !!address),
    ),
  );
  if (lastAddresses.length) {
    await ensureEvmNetworkCatalog();
    await addEvmChainToSetup(getSelectedEvmNetwork().chainId);
  }
  await syncEvmLightNodeRegistration(addresses);
};

export const getEvmRegistrationStatus = (
  address: string,
  chainId: number,
): EvmRegistrationStatus | undefined => {
  const normalized = normalizeAddress(address);
  if (!normalized || !state) return undefined;
  return state.entries[pairKey(chainId, normalized)]?.status;
};

subscribeEvmSetupChains(() => {
  void syncEvmLightNodeRegistration(lastAddresses);
});

export const setEvmRegistrationClockForTests = (
  clock: () => number,
  nextRandom: () => number = () => 0,
) => {
  now = clock;
  random = nextRandom;
};

export const setEvmRegistrationPostForTests = (post: PostRegister) => {
  postRegister = post;
};

export const resetEvmLightNodeRegistrationForTests = () => {
  if (timer) clearTimeout(timer);
  timer = undefined;
  state = null;
  loadPromise = null;
  lastAddresses = [];
  registrationGeneration = 0;
  activeProcessor = undefined;
  now = () => Date.now();
  random = () => 0;
  postRegister = defaultPostRegister;
};
