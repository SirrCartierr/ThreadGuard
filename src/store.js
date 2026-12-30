import {seal, unseal} from './vault.js';

export const STORAGE_KEY = 'threadguard.v1';
export function initialState() {
  return { mode: 'demo', liveMessages: [], feedback: [], preferences: {}, rules: {}, personalPaused: {}, history: [], insightsOff: false, lastScan: null };
}

const stored = async () => (await chrome.storage.local.get(STORAGE_KEY))[STORAGE_KEY];
const locked = action => globalThis.navigator?.locks
  ? navigator.locks.request(STORAGE_KEY,action) : action();
const legacy = record => record && !('format' in record) && !('ciphertext' in record) &&
  ['demo','live'].includes(record.mode) && Array.isArray(record.feedback) && Array.isArray(record.liveMessages);

async function writeEncrypted(state) {
  const record = await seal(state);
  await chrome.storage.local.set({[STORAGE_KEY]:record});
}

export async function migrateStorage() {
  return locked(async () => {
    const record = await stored();
    if (legacy(record)) await writeEncrypted(record);
  });
}

export async function loadState() {
  if (globalThis.chrome?.storage?.local) {
    try {
      let record = await stored();
      if (legacy(record)) {
        await migrateStorage();
        record = await stored();
      }
      return record == null ? initialState() : {...initialState(),...await unseal(record)};
    } catch {
      throw new Error('Could not unlock ThreadGuard data. Reopen the original Chrome profile and try again.');
    }
  }
  // The standalone development preview has no Gmail access.
  try { return { ...initialState(), ...JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') }; }
  catch { return initialState(); }
}

export async function saveState(state) {
  if (globalThis.chrome?.storage?.local) {
    const copy = structuredClone(state);
    await locked(()=>writeEncrypted(copy));
  } else localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
