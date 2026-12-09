import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import fs from 'node:fs/promises'

async function load() {
  let text = ''
  try { text = await fs.readFile(new URL('../plugin.js', import.meta.url), 'utf8') } catch (e) { if (e.code !== 'ENOENT') throw e }
  const context = vm.createContext({ console, Blob, URL, Uint8Array, ArrayBuffer, crypto, setTimeout, clearTimeout })
  const sdk = new vm.SyntheticModule(['host','PALETTE_AREA','ROUTES_AREA','SIDEBAR_NAV_AREA','Button','Input','Switch'], function () {
    for (const k of ['host','PALETTE_AREA','ROUTES_AREA','SIDEBAR_NAV_AREA','Button','Input','Switch']) this.setExport(k, k === 'host' ? {} : k)
  }, { context })
  const react = new vm.SyntheticModule(['useState','useEffect','useRef','useSyncExternalStore'], function () {
    for (const k of ['useState','useEffect','useRef','useSyncExternalStore']) this.setExport(k, () => {})
  }, { context })
  const jsx = new vm.SyntheticModule(['jsx','jsxs'], function () { this.setExport('jsx', () => {}); this.setExport('jsxs', () => {}) }, { context })
  const mod = new vm.SourceTextModule(text, { context })
  await mod.link(name => ({'@hermes/plugin-sdk':sdk,'react':react,'react/jsx-runtime':jsx})[name])
  await mod.evaluate()
  return mod.namespace
}

function fixtures() {
  const rows = new Map(); let saved = {}; let failWrite = false
  const prefs = { get: () => saved, set: (_, value) => { saved = structuredClone(value) } }
  const repo = { list: async () => [...rows.values()], put: async row => { if (failWrite) throw new Error('磁盘已满'); rows.set(row.id,row) }, remove: async id => rows.delete(id) }
  return { rows, prefs, repo, saved: () => saved, fail: () => { failWrite = true } }
}

test('rejects non-MP3, empty, oversized and bad-signature imports without writes', async () => {
  const api = await load(); const f = fixtures(); const m = api.createSoundManager(f.repo,f.prefs); await m.ready
  for (const file of [
    {name:'a.exe',size:10}, {name:'a.mp3',size:0}, {name:'a.mp3',size:17*1024*1024},
    {name:'a.mp3',size:4,slice:()=>new Blob(['nope']),arrayBuffer:()=>new Blob(['nope']).arrayBuffer()}
  ]) await assert.rejects(m.importFile(file), /MP3|为空|16 MB|格式/)
  assert.equal(f.rows.size,0)
})

test('rename/delete persist, protect builtin and failed writes do not change the library', async () => {
  const api = await load(); const f = fixtures(); const m = api.createSoundManager(f.repo,f.prefs); await m.ready
  const bytes = new Blob([new Uint8Array([0xff,0xfb,0x90,0])])
  const file = {name:'a.mp3',size:bytes.size,slice:(...a)=>bytes.slice(...a),arrayBuffer:()=>bytes.arrayBuffer()}
  const row = await m.importFile(file)
  await m.rename(row.id, '新名字'); assert.equal(f.rows.get(row.id).name,'新名字')
  m.update({selectedId:row.id}); await m.remove(row.id)
  assert.equal(m.getSnapshot().settings.selectedId,'builtin-goose'); assert.equal(f.rows.size,0)
  await assert.rejects(m.remove('builtin-goose'),/内置/)
  f.fail(); await assert.rejects(m.importFile(file),/磁盘已满/)
  assert.equal(m.getSnapshot().tracks.length,10)
})

test('completion handler claims synchronously, skips interruptions/replays and rechecks mute after ownership', async () => {
  const api = await load(); assert.equal(typeof api.createCompletionHandler,'function')
  const f = fixtures(); const m = api.createSoundManager(f.repo,f.prefs); await m.ready
  const claims = [], plays = []; let muted = false, resolveClaim
  const handler = api.createCompletionHandler(m, {
    muted:()=>muted, claim:key=>{claims.push(key);return Promise.resolve(true)}, play:()=>plays.push('play'), active:()=>true
  })
  const complete = status => ({session_id:'s1',payload:{status}})
  const work = handler(complete('complete')); assert.equal(claims[0],'sound:s1'); await work
  await handler(complete('error')); assert.equal(plays.length,2)
  await handler(complete('interrupted')); await handler({...complete('complete'),replayed:true})
  await handler(complete('unknown')); assert.equal(plays.length,2); assert.equal(claims.length,5)
  m.update({enabled:false}); await handler(complete('complete')); assert.equal(plays.length,2)
  m.update({enabled:true,success:false}); await handler(complete('complete')); assert.equal(plays.length,2)
  const pending = api.createCompletionHandler(m,{muted:()=>muted,claim:()=>new Promise(r=>{resolveClaim=r}),play:()=>plays.push('late'),active:()=>true})
  const task = pending(complete('error')); muted=true; resolveClaim(true); await task; assert.equal(plays.length,2)
  const before=claims.length; await handler(complete('error')); assert.equal(claims.length,before)
})

test('bundles nine shared tones plus goose and migrates per-type settings without changing existing selection', async () => {
  const api=await load();const f=fixtures();f.prefs.set('settings',{selectedId:'builtin-goose',volume:0.42})
  const m=api.createSoundManager(f.repo,f.prefs);await m.ready
  const state=m.getSnapshot()
  assert.equal(state.tracks.filter(t=>t.builtin).length,10)
  assert.deepEqual(Array.from(state.tracks.map(t=>t.name)).sort(),['鹅叫','叮叮','曼波','皮卡丘','警告','公告','skype','哇','苹果','阿斗'].sort())
  assert.equal(state.settings.successSound,'builtin-goose');assert.equal(state.settings.failureSound,'builtin-goose')
  assert.equal(state.settings.approvalSound,'builtin-warning');assert.equal(state.settings.inputSound,'builtin-ding')
  assert.equal(state.settings.volume,0.42)
  m.update({failureSound:'builtin-warning',input:false});const restarted=api.createSoundManager(f.repo,f.prefs);await restarted.ready
  assert.equal(restarted.getSnapshot().settings.failureSound,'builtin-warning');assert.equal(restarted.getSnapshot().settings.input,false)
  assert.throws(()=>m.update({successSound:'missing'}),/音效不存在/)
})

test('routes success/failure/approval/input to separate tracks and deduplicates replayed prompt IDs', async()=>{
  const api=await load();const f=fixtures();const m=api.createSoundManager(f.repo,f.prefs);await m.ready
  m.update({successSound:'builtin-apple',failureSound:'builtin-warning',approvalSound:'builtin-announcement',inputSound:'builtin-ding'})
  const plays=[],claims=[];const env={muted:()=>false,active:()=>true,claim:key=>{claims.push(key);return Promise.resolve(true)},play:id=>plays.push(id)}
  await api.createCompletionHandler(m,env)({session_id:'s',payload:{status:'complete'}})
  await api.createCompletionHandler(m,env)({session_id:'s',payload:{status:'error'}})
  const handle=api.createAttentionHandler(m,env)
  const event=(type,id)=>({type,session_id:'s',payload:{prompt_id:id}})
  await handle(event('approval.request','a'));await handle(event('approval.request','a'))
  await handle(event('clarify.request','c'));await handle({...event('clarify.request','replay'),replayed:true})
  assert.deepEqual(plays,['builtin-apple','builtin-warning','builtin-announcement','builtin-ding'])
  m.update({approval:false});await handle(event('approval.request','off'));assert.equal(plays.length,4)
  await handle(event('clarify.request',null));assert.equal(plays.length,4)
  assert.ok(claims.some(k=>k.includes('attention:approval:')))
})

test('embedded tones match every published manifest hash and deleting a custom tone resets its type assignments',async()=>{
  const {createHash}=await import('node:crypto')
  const manifest=JSON.parse(await fs.readFile(new URL('../assets/bundled-tones.json',import.meta.url),'utf8'))
  const api=await load();const f=fixtures();const m=api.createSoundManager(f.repo,f.prefs);await m.ready
  const tracks=m.getSnapshot().tracks
  assert.equal(manifest.length,10);assert.equal(tracks.length,10)
  for(const row of manifest){const track=tracks.find(t=>t.id===row.id);assert.ok(track);const bytes=Buffer.from(track.url.split(',')[1],'base64');assert.equal(bytes.length,row.size);assert.equal(createHash('sha256').update(bytes).digest('hex'),row.sha256)}
  const bytes=new Blob([new Uint8Array([0xff,0xfb,0x90,0])]);const row=await m.importFile({name:'custom.mp3',size:bytes.size,slice:(...a)=>bytes.slice(...a),arrayBuffer:()=>bytes.arrayBuffer()})
  m.update({successSound:row.id,failureSound:row.id,approvalSound:row.id,inputSound:row.id});await m.remove(row.id)
  const settings=m.getSnapshot().settings
  assert.equal(settings.successSound,'builtin-goose');assert.equal(settings.failureSound,'builtin-warning');assert.equal(settings.approvalSound,'builtin-warning');assert.equal(settings.inputSound,'builtin-ding')
})

test('attention obeys mute/disabled/denied-ownership and never plays after disposal',async()=>{
 const api=await load();const f=fixtures();const m=api.createSoundManager(f.repo,f.prefs);await m.ready
 const plays=[];let muted=true,active=true,resolveClaim
 const event={type:'approval.request',session_id:'s',payload:{prompt_id:'a'}}
 const env={muted:()=>muted,active:()=>active,claim:()=>Promise.resolve(false),play:id=>plays.push(id)}
 await api.createAttentionHandler(m,env)(event);muted=false;await api.createAttentionHandler(m,env)(event)
 env.claim=()=>new Promise(r=>{resolveClaim=r});const task=api.createAttentionHandler(m,env)(event);active=false;resolveClaim(true);await task
 assert.deepEqual(plays,[])
})

// First vertical slice: importing and choosing an MP3 persists a copy and selection.
test('imports MP3 bytes and persists selection outside the source file', async () => {
  const api = await load()
  assert.equal(typeof api.createSoundManager, 'function', 'missing sound library manager')
  const f = fixtures(); const m = api.createSoundManager(f.repo, f.prefs)
  await m.ready
  const bytes = new Blob([new Uint8Array([0x49,0x44,0x33,4,0,0,0,0,0,0])], {type:'audio/mpeg'})
  const row = await m.importFile({ name:'铃声.mp3', size:bytes.size, slice: (...args) => bytes.slice(...args), arrayBuffer: () => bytes.arrayBuffer() })
  assert.equal(row.name, '铃声')
  assert.equal(f.rows.size, 1)
  assert.deepEqual(new Uint8Array(await row.blob.arrayBuffer()), new Uint8Array(await bytes.arrayBuffer()))
  m.update({ selectedId: row.id, volume: 0.35 })
  assert.equal(f.saved().selectedId, row.id)
  const restarted = api.createSoundManager(f.repo, f.prefs); await restarted.ready
  assert.equal(restarted.getSnapshot().settings.selectedId, row.id)
  assert.equal(restarted.getSnapshot().settings.volume, 0.35)
})
