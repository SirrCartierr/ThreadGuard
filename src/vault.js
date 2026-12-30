// The active profile can use this key. It is never exported or written into
// chrome.storage.local with the ciphertext. All extension contexts share it.
const dbName = 'threadguard-keys';
const algorithm = 'AES-GCM';
const context = new TextEncoder().encode('threadguard.v1/aes-gcm/1');

function openDatabase() {
  return new Promise((resolve,reject) => {
    const request = indexedDB.open(dbName,1);
    request.onupgradeneeded = () => request.result.createObjectStore('keys');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

async function profileKey(create) {
  const db = await openDatabase();
  try {
    // Recheck inside a single read-write transaction in case the popup and
    // service worker are making their first write at the same time.
    const lookup = candidate => new Promise((resolve, reject) => {
      const tx = db.transaction('keys', candidate ? 'readwrite' : 'readonly');
      const keys = tx.objectStore('keys');
      const read = keys.get('state');
      read.onsuccess = () => {
        if (!read.result && candidate) keys.add(candidate,'state');
      };
      tx.onabort = () => reject(tx.error || new Error('Local key unavailable.'));
      tx.oncomplete = () => resolve(read.result || candidate);
    });
    const existing = await lookup();
    if (existing) return existing;
    if (!create) throw new Error('Missing local key.');
    return await lookup(await crypto.subtle.generateKey({name:algorithm,length:256},false,['encrypt','decrypt']));
  } finally {
    db.close();
  }
}

function encode(bytes) {
  let text = '';
  for (let i=0;i<bytes.length;i+=8192) text += String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(text);
}
const decode = str => Uint8Array.from(atob(str),c=>c.charCodeAt(0));

export async function seal(state) {
  const bytes = new TextEncoder().encode(JSON.stringify(state));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await profileKey(true);
  const ciphertext = await crypto.subtle.encrypt({name:algorithm, iv, additionalData:context},key,bytes);
  // The isolated Gmail panel only needs an opaque random scan ID for teardown.
  return {format:1,scanId:state.scanId ?? null,iv:encode(iv),ciphertext:encode(new Uint8Array(ciphertext))};
}

export async function unseal(record) {
  if (record.format !== 1) throw new Error('Unsupported data format.');
  const key = await profileKey(false);
  const bytes = await crypto.subtle.decrypt({name:algorithm,iv:decode(record.iv),additionalData:context},key,decode(record.ciphertext));
  const state = JSON.parse(new TextDecoder().decode(bytes));
  if ((state.scanId ?? null) !== record.scanId) throw new Error('Invalid scan identifier.');
  return state;
}
