/** 回复提示音 v2 — local-only desktop plugin; no backend, network or core patches. */
import { host, PALETTE_AREA, ROUTES_AREA, SIDEBAR_NAV_AREA, Button, Input, Switch } from '@hermes/plugin-sdk'
import { useState, useRef, useSyncExternalStore } from 'react'
import { jsx, jsxs } from 'react/jsx-runtime'

const ID = 'goose-sound'
const PATH = '/completion-sounds'
const DEFAULT_AUDIO = 'data:audio/mpeg;base64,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'
const BUILTIN = { id: 'builtin-goose', name: '鹅叫', size: 8866, builtin: true, url: DEFAULT_AUDIO }
const DEFAULTS = { enabled: true, selectedId: BUILTIN.id, volume: 0.8, success: true, failure: true }

export function createSoundManager(repo, prefs) {
  const listeners = new Set()
  let state = { loading: true, error: '', tracks: [BUILTIN], settings: { ...DEFAULTS } }
  const emit = patch => { state = { ...state, ...patch }; listeners.forEach(fn => fn()) }
  const ready = (async () => {
    try {
      const saved = prefs.get('settings', {})
      const tracks = [BUILTIN, ...await repo.list()]
      const settings = { ...DEFAULTS, ...saved }
      if (!tracks.some(t => t.id === settings.selectedId)) settings.selectedId = BUILTIN.id
      emit({ loading: false, tracks, settings })
    } catch (error) { emit({ loading: false, error: `音效库读取失败：${error.message}` }) }
  })()
  return {
    ready,
    getSnapshot: () => state,
    subscribe: fn => { listeners.add(fn); return () => listeners.delete(fn) },
    update(patch) {
      const settings = { ...state.settings, ...patch }
      if (!state.tracks.some(t => t.id === settings.selectedId)) throw new Error('音效不存在')
      settings.volume = Math.min(1, Math.max(0, Number(settings.volume) || 0))
      prefs.set('settings', settings)
      emit({ settings })
    },
    async rename(id, name) {
      const track = state.tracks.find(t => t.id === id)
      if (!track || track.builtin) throw new Error('内置音效不能修改')
      name = String(name).trim().slice(0, 100)
      if (!name) throw new Error('名称不能为空')
      const changed = { ...track, name }
      await repo.put(changed)
      emit({ tracks: state.tracks.map(t => t.id === id ? changed : t) })
    },
    async remove(id) {
      const track = state.tracks.find(t => t.id === id)
      if (!track || track.builtin) throw new Error('内置音效不能删除')
      if (state.settings.selectedId === id) this.update({ selectedId: BUILTIN.id })
      await repo.remove(id)
      emit({ tracks: state.tracks.filter(t => t.id !== id) })
    },
    async importFile(file) {
      await ready
      if (!/\.mp3$/i.test(file.name)) throw new Error('只支持 MP3 文件')
      if (!file.size) throw new Error('文件为空')
      if (file.size > 16 * 1024 * 1024) throw new Error('单个 MP3 不得超过 16 MB')
      const head = new Uint8Array(await file.slice(0, 3).arrayBuffer())
      if (!(head[0] === 0x49 && head[1] === 0x44 && head[2] === 0x33) && !(head[0] === 0xff && (head[1] & 0xe0) === 0xe0)) throw new Error('不是可识别的 MP3 格式')
      const blob = new Blob([await file.arrayBuffer()], { type: 'audio/mpeg' })
      const row = { id: crypto.randomUUID(), name: file.name.replace(/\.mp3$/i, ''), size: blob.size, blob }
      await repo.put(row)
      emit({ tracks: [...state.tracks, row] })
      return row
    }
  }
}

export function createCompletionHandler(manager, env) {
  return event => {
    if (!event.session_id || env.muted() || !env.active()) return
    const status = event.payload?.status
    // Claim BEFORE any await: same key/order as the original working plugin.
    const owned = env.claim(`sound:${event.session_id}`)
    return Promise.resolve(owned).then(async owns => {
      if (!owns || event.replayed || !env.active() || env.muted()) return
      if (status !== 'complete' && status !== 'error') return
      await manager.ready
      const settings = manager.getSnapshot().settings
      if (!env.active() || env.muted() || !settings.enabled) return
      if (status === 'complete' ? !settings.success : !settings.failure) return
      await env.play()
    }).catch(error => console.error('[goose-sound] completion', error))
  }
}

export function createRepository() {
  let dbPromise
  const open = () => dbPromise ||= new Promise((resolve, reject) => {
    const req = indexedDB.open('hermes.plugin.goose-sound.audio', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('tracks', { keyPath: 'id' })
    req.onsuccess = () => { req.result.onversionchange = () => req.result.close(); resolve(req.result) }
    req.onerror = () => { dbPromise = null; reject(req.error) }
    req.onblocked = () => { dbPromise = null; reject(new Error('音效库被其他窗口占用，请关闭重复窗口后重试')) }
  })
  async function run(mode, action) {
    const db = await open()
    return new Promise((resolve, reject) => {
      const tx = db.transaction('tracks', mode)
      const req = action(tx.objectStore('tracks'))
      tx.oncomplete = () => resolve(req.result)
      tx.onerror = tx.onabort = () => reject(tx.error || new Error('音效保存失败'))
    })
  }
  return {
    list: () => run('readonly', store => store.getAll()),
    put: row => run('readwrite', store => store.put(row)),
    remove: id => run('readwrite', store => store.delete(id)),
    close: () => { if (dbPromise) void dbPromise.then(db => db.close()).catch(() => {}) }
  }
}

export function createPlayer(manager, report = () => {}) {
  let current = null, objectUrl = null, generation = 0
  const listeners = new Set()
  let playingId = null
  const notify = value => { playingId = value; listeners.forEach(fn => fn()) }
  function stop() {
    generation++
    if (current) { current.onended = current.onerror = null; current.pause(); current.removeAttribute('src'); current.load(); current = null }
    if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = null }
    notify(null)
  }
  return {
    subscribe: fn => { listeners.add(fn); return () => listeners.delete(fn) },
    getSnapshot: () => playingId,
    stop,
    async play(id) {
      stop()
      const ownGeneration = generation
      await manager.ready
      if (generation !== ownGeneration) return
      const state = manager.getSnapshot()
      const track = state.tracks.find(t => t.id === (id || state.settings.selectedId)) || BUILTIN
      const url = track.builtin ? track.url : (objectUrl = URL.createObjectURL(track.blob))
      const audio = current = new Audio(url)
      audio.volume = state.settings.volume
      audio.onended = () => { if (current === audio) stop() }
      audio.onerror = () => { if (current === audio) { stop(); report('播放失败，请确认这是有效的 MP3 音频') } }
      try { await audio.play(); if (current === audio) notify(track.id) }
      catch (error) { if (current === audio) { stop(); report(`播放失败：${error.message}`) } }
    },
    setVolume: value => { if (current) current.volume = value }
  }
}

const CSS = `
.hcs-page{height:100%;overflow:auto;padding:28px;box-sizing:border-box;color:var(--ui-text-primary);font-size:13px}
.hcs-content{max-width:860px;margin:0 auto;display:grid;gap:22px}
.hcs-page h1{font-size:23px;line-height:1.3;margin:0 0 8px;font-weight:600}
.hcs-page h2{font-size:14px;margin:0;font-weight:600}
.hcs-muted{color:var(--ui-text-tertiary);font-size:12px;line-height:1.7;margin:0}
.hcs-head,.hcs-line,.hcs-row,.hcs-actions{display:flex;align-items:center;gap:12px}
.hcs-head,.hcs-line{justify-content:space-between;flex-wrap:wrap}
.hcs-card{border:1px solid var(--ui-stroke-secondary);border-radius:10px;padding:18px;display:grid;gap:16px}
.hcs-current{font-size:20px;overflow-wrap:anywhere;margin:4px 0}
.hcs-current-label{font-size:11px;color:var(--ui-text-tertiary);letter-spacing:.08em}
.hcs-volume{display:grid;grid-template-columns:auto 1fr 44px;gap:16px;align-items:center}
.hcs-volume input{width:100%;accent-color:var(--ui-accent);padding:0}
.hcs-row{padding:14px 0;border-top:1px solid var(--ui-stroke-secondary);flex-wrap:wrap}
.hcs-row[data-selected=true] .hcs-name{color:var(--ui-accent)}
.hcs-row input[type=radio]{accent-color:var(--ui-accent);flex-shrink:0}
.hcs-track{flex:1;min-width:130px;overflow-wrap:anywhere}
.hcs-name{font-weight:500;font-size:14px}
.hcs-actions{gap:6px;flex-wrap:wrap}
.hcs-edit{display:flex;gap:8px;align-items:center;flex:1;min-width:0;flex-wrap:wrap}
.hcs-edit input{min-width:120px;flex:1}
.hcs-error{border:1px solid var(--ui-stroke-secondary);padding:10px 12px;border-radius:6px;color:var(--ui-text-primary)}
.hcs-confirm{width:100%;display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:10px;background:var(--ui-bg-quaternary);border-radius:6px}
.hcs-chip{padding:3px 7px;border-radius:4px;font-size:11px;background:var(--ui-bg-quaternary);color:var(--ui-text-secondary)}
@media(max-width:600px){.hcs-page{padding:18px 14px}.hcs-card{padding:14px}.hcs-row>.hcs-actions{width:100%;padding-left:28px;box-sizing:border-box}.hcs-volume{gap:10px}.hcs-head{align-items:flex-start}}
`

function SoundPage({ manager, player }) {
  const state = useSyncExternalStore(manager.subscribe, manager.getSnapshot)
  const playing = useSyncExternalStore(player.subscribe, player.getSnapshot)
  const picker = useRef(null)
  const [importing, setImporting] = useState(false)
  const [message, setMessage] = useState('')
  const [editing, setEditing] = useState(null)
  const [draft, setDraft] = useState('')
  const [deleting, setDeleting] = useState(null)
  const selected = state.tracks.find(t => t.id === state.settings.selectedId) || BUILTIN
  async function act(fn) { try { await fn() } catch (error) { setMessage(error.message) } }
  async function importFiles(event) {
    const files = Array.from(event.target.files || [])
    event.target.value = ''
    setImporting(true)
    let count = 0
    const failures = []
    for (const file of files) {
      try { await manager.importFile(file); count++ } catch (error) { failures.push(`${file.name}：${error.message}`) }
    }
    setMessage([count ? `已导入 ${count} 个音效` : '', ...failures].filter(Boolean).join('；'))
    setImporting(false)
  }
  function toggle(key, title, desc) {
    return jsxs('div', { className:'hcs-line', children:[
      jsxs('div', { children:[jsx('div',{children:title}), desc && jsx('p',{className:'hcs-muted',children:desc})] }),
      jsx(Switch,{ 'aria-label':title, checked:state.settings[key], onCheckedChange:value=>void act(()=>manager.update({[key]:value})) })
    ] })
  }
  const btn = (label, onClick, props={}) => jsx(Button,{type:'button',variant:'outline',size:'sm',onClick,...props,children:label})
  return jsxs('div',{className:'hcs-page',children:[jsx('style',{children:CSS}),jsxs('div',{className:'hcs-content',children:[
    jsxs('header',{className:'hcs-head',children:[jsxs('div',{children:[jsx('h1',{children:'回复提示音'}),jsx('p',{className:'hcs-muted',children:'给每一次回复，选一个熟悉的声音。所有音频仅保存在本机。'})]}),jsx('span',{className:'hcs-chip',children:'本地插件 · v2.0'})]}),
    (state.error || message) && jsx('div',{className:'hcs-error',role:'status',children:state.error || message}),
    jsxs('section',{className:'hcs-card','aria-label':'播放设置',children:[
      toggle('enabled','启用回复提示音','关闭后保持静音，不退回内置提示音。'),
      jsxs('div',{className:'hcs-line',children:[jsxs('div',{children:[jsx('div',{className:'hcs-current-label',children:'当前音效'}),jsx('div',{className:'hcs-current',children:selected.name})]}),jsxs('div',{className:'hcs-actions',children:[btn('试听当前音效',()=>void player.play()),btn('停止试听',player.stop,{disabled:!playing})]})]}),
      jsxs('div',{className:'hcs-volume',children:[jsx('label',{htmlFor:'hcs-volume',children:'播放音量'}),jsx('input',{id:'hcs-volume',type:'range',min:0,max:100,value:Math.round(state.settings.volume*100),onChange:e=>void act(()=>{const value=Number(e.target.value)/100;manager.update({volume:value});player.setVolume(value)})}),jsx('output',{htmlFor:'hcs-volume',children:`${Math.round(state.settings.volume*100)}%`})]})
    ]}),
    jsxs('section',{className:'hcs-card','aria-label':'音效库',children:[
      jsxs('div',{className:'hcs-line',children:[jsx('h2',{children:`音效库 · ${state.tracks.length}`}),btn(importing?'正在导入…':'导入 MP3',()=>picker.current?.click(),{disabled:importing||state.loading})]}),
      jsx('input',{ref:picker,type:'file',accept:'.mp3,audio/mpeg',multiple:true,hidden:true,onChange:importFiles,'aria-label':'导入 MP3 文件'}),
      jsx('p',{className:'hcs-muted',children:'支持多选，单个文件最多 16 MB。导入后可移动或删除原文件；点选立即切换。'}),
      state.loading ? jsx('p',{children:'正在读取音效库…'}) : jsx('div',{children:state.tracks.map(track=>jsxs('div',{className:'hcs-row','data-selected':track.id===state.settings.selectedId,children:[
        jsx('input',{type:'radio',name:'completion-sound',checked:track.id===state.settings.selectedId,'aria-label':`选择 ${track.name}`,onChange:()=>void act(()=>{player.stop();manager.update({selectedId:track.id})})}),
        editing===track.id ? jsxs('form',{className:'hcs-edit',onSubmit:e=>{e.preventDefault();void act(async()=>{await manager.rename(track.id,draft);setEditing(null)})},children:[jsx(Input,{'aria-label':'音效名称',value:draft,maxLength:100,autoFocus:true,onChange:e=>setDraft(e.target.value)}),btn('保存名称',undefined,{type:'submit'}),btn('取消',()=>setEditing(null))]}) : jsxs('div',{className:'hcs-track',children:[jsx('div',{className:'hcs-name',children:track.name}),jsx('div',{className:'hcs-muted',children:track.builtin?'内置 · 保留原来的鹅叫':`MP3 · ${(track.size/1024).toFixed(1)} KB`})]}),
        jsxs('div',{className:'hcs-actions',children:[btn(playing===track.id?'播放中…':'试听',()=>void player.play(track.id),{'aria-label':`试听 ${track.name}`}),!track.builtin&&btn('重命名',()=>{setEditing(track.id);setDraft(track.name)},{'aria-label':`重命名 ${track.name}`}),!track.builtin&&btn('删除',()=>setDeleting(track.id),{'aria-label':`删除 ${track.name}`})]}),
        deleting===track.id && jsxs('div',{className:'hcs-confirm',children:[jsx('span',{children:`删除“${track.name}”？删除当前音效后将切回鹅叫。`}),btn('确认删除',()=>void act(async()=>{player.stop();await manager.remove(track.id);setDeleting(null)})),btn('取消删除',()=>setDeleting(null))]})
      ]},track.id))})
    ]}),
    jsxs('section',{className:'hcs-card','aria-label':'触发规则',children:[jsx('h2',{children:'何时播放'}),toggle('success','回复正常完成时播放'),toggle('failure','回复失败时播放'),jsx('p',{className:'hcs-muted',children:'手动停止、发新消息打断、重连回放：始终不播放。自动提示遵循 Hermes 全局静音；主动试听不受静音限制。设置自动保存，无需重启。'})]})
  ]})]})
}

export default {
  id: ID,
  name: '回复提示音',
  register(ctx) {
    let disposed = false
    const repo = createRepository()
    const manager = createSoundManager(repo, ctx.storage)
    const player = createPlayer(manager, message=>host.notify({kind:'error',message}))
    ctx.onEvent('message.complete', createCompletionHandler(manager, {
      muted:()=>{try{return window.localStorage.getItem('hermes.desktop.hapticsMuted')==='true'}catch{return false}},
      active:()=>!disposed,
      claim:key=>{try{return window.hermesDesktop?.claimAmbientCue?.(key) ?? Promise.resolve(true)}catch{return Promise.resolve(true)}},
      play:()=>player.play()
    }))
    const render = () => jsx(SoundPage,{manager,player})
    ctx.register({id:'page',area:ROUTES_AREA,data:{path:PATH},render})
    ctx.register({id:'nav',area:SIDEBAR_NAV_AREA,data:{path:PATH,label:'回复提示音',codicon:'unmute'}})
    ctx.register({id:'manage',area:PALETTE_AREA,data:{label:'管理回复提示音',keywords:['sound','mp3','音效','鹅叫'],run:()=>host.navigate(PATH)}})
    ctx.register({id:'preview',area:PALETTE_AREA,data:{label:'试听当前回复提示音',keywords:['sound','试听'],keepOpen:true,run:()=>void player.play()}})
    ctx.registerSettingsPage?.({id:'sounds',title:'回复提示音',icon:'unmute',render})
    ctx.onDispose(()=>{disposed=true;player.stop();repo.close()})
  }
}
