const {IDBFactory}=require('fake-indexeddb');
const test=require('node:test');
const assert=require('node:assert/strict');

async function setup(t) {
  global.indexedDB=new IDBFactory();
  let stored={};
  global.chrome={storage:{local:{get:async()=>structuredClone(stored),set:async data=>{stored=structuredClone(data);}}}};
  t.after(()=>{delete global.chrome;delete global.indexedDB;});
  const store=await import('../src/store.js');
  const sample={...store.initialState(),mode:'live',scanId:'random-id',
    liveMessages:[{sender:'sample@demo.example',subject:'Private subject',snippet:'Maklumat sulit 🕷️'}],
    feedback:[{subject:'Saved information'}]};
  return {...store,sample,read:()=>stored[store.STORAGE_KEY],replace:data=>{stored[store.STORAGE_KEY]=data;}};
}

test('saved scans and feedback round-trip without readable text, using fresh IVs',async t=>{
  const {sample,saveState,loadState,read}=await setup(t);
  await saveState(sample);
  const first=read();
  assert.deepEqual(Object.keys(first).sort(),['ciphertext','format','iv','scanId']);
  assert.doesNotMatch(JSON.stringify(first),/sample@|Private subject|Maklumat|Saved information/);
  assert.deepEqual(await loadState(),sample);
  await saveState(sample);
  assert.notEqual(first.iv,read().iv);
  assert.notEqual(first.ciphertext,read().ciphertext);
});

test('existing profiles migrate once and preserve every stored field',async t=>{
  const {sample,loadState,read,replace,migrateStorage}=await setup(t);
  replace(sample);
  await migrateStorage();
  const encrypted=read();
  assert.ok(encrypted.ciphertext);
  await migrateStorage();
  assert.deepEqual(read(),encrypted);
  assert.deepEqual(await loadState(),sample);
});

test('concurrent first writes can both be read using the same profile key',async t=>{
  const {sample}=await setup(t);
  const {seal,unseal}=await import('../src/vault.js');
  const records=await Promise.all([seal(sample),seal(sample)]);
  for (const record of records) assert.deepEqual(await unseal(record),sample);
});

test('missing key or damaged record never replaces saved data with empty defaults',async t=>{
  const {sample,loadState,saveState,read,replace}=await setup(t);
  await saveState(sample);
  const original=read();
  replace({...original,scanId:'different'});
  await assert.rejects(loadState,/unlock/);
  replace(original);
  global.indexedDB=new IDBFactory();
  await assert.rejects(loadState,/unlock/);
  assert.deepEqual(read(),original);
});

test('storage failures leave the original record intact and do not fall back to plaintext',async t=>{
  const {sample,saveState,read,replace,migrateStorage}=await setup(t);
  delete global.indexedDB;
  await assert.rejects(saveState(sample));
  assert.equal(read(),undefined);
  replace(sample);
  await assert.rejects(migrateStorage());
  assert.deepEqual(read(),sample);
});
