export const STORAGE_KEY = 'threadguard.v1';
export function initialState() {
  return { mode: 'demo', liveMessages: [], feedback: [], preferences: {}, rules: {}, personalPaused: {}, history: [], insightsOff: false, lastScan: null };
}
export async function loadState() {
  if (globalThis.chrome?.storage?.local) {
    const data = await chrome.storage.local.get(STORAGE_KEY);
    return { ...initialState(), ...data[STORAGE_KEY] };
  }
  try { return { ...initialState(), ...JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') }; }
  catch { return initialState(); }
}
export async function saveState(state) {
  if (globalThis.chrome?.storage?.local) await chrome.storage.local.set({ [STORAGE_KEY]: state });
  else localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
