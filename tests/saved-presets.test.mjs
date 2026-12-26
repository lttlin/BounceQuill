import assert from 'node:assert/strict'
import { test } from 'node:test'
import { catalog, generate, settings } from '../src/library.js'
import { presetCode, readPreset } from '../src/preset.js'
import { createPresetStore, maxNameLength, maxPresets } from '../src/saved-presets.js'

const toggle = '#toggle?v=1&speed=1.15&bounce=60&damping=18&color=7658eb&reduce=0'
const panel = '#panel?v=1&speed=0.25&bounce=0&damping=23&color=123456&reduce=1'

function memory(raw = null) {
  const storage = {
    raw, writes: 0,
    getItem(name) {
      assert.equal(name, 'bouncequill.presets.v1')
      return this.raw
    },
    setItem(name, data) {
      assert.equal(name, 'bouncequill.presets.v1')
      this.writes++
      this.raw = data
    }
  }
  return storage
}

test('named presets survive a reload, rename and remove without changing other snapshots', () => {
  const storage = memory()
  const first = createPresetStore(() => storage)
  first.add('  Soft landing  ', toggle)
  first.add('Trail', panel)
  const second = createPresetStore(() => storage)
  second.refresh()
  assert.deepEqual(second.entries, [{ name:'Trail', code:panel }, { name:'Soft landing', code:toggle }])
  const [trail, soft] = second.entries
  assert.deepEqual(second.rename(soft, '返り 🌿'), { index:1 })
  assert.deepEqual(second.remove(trail), { index:0 })
  first.refresh()
  assert.deepEqual(first.entries, [{ name:'返り 🌿', code:toggle }])
  assert.equal(first.remove(first.entries[0]).index, -1)
  second.refresh()
  assert.deepEqual(second.entries, [])
})

test('save only the name and canonical controls, keeping names and preferences out of exports', () => {
  const storage = memory()
  const store = createPresetStore(() => storage)
  for (const [i, { id }] of catalog.components.entries()) {
    const label = '示例 <b> & "draft" ' + i
    const controls = { speed:1.15, bounce:60, damping:18, color:'#7658eb', reduce:i % 2 === 1 }
    const code = presetCode(id, {
      ...controls, language:'es', reference:{ speed:2 }, systemReduce:true, address:'ignored'
    })
    store.add(label, code)
    const saved = JSON.parse(storage.raw)[0]
    assert.deepEqual(saved, { name:label, code })
    const restored = readPreset(saved.code)
    assert.deepEqual(restored, { id, values:controls })
    const params = Object.assign(settings({ language:'ja' }), restored.values)
    assert.equal(presetCode(restored.id, params), code)
    for (const format of catalog.formats) {
      const source = generate(restored.id, format, params)
      assert.equal(source, generate(id, format, { ...controls, language:'ja' }))
      assert.doesNotMatch(source, /draft|bouncequill\.presets|saved-presets|preset-name|systemReduce/)
    }
  }
})

test('invalid names, duplicates and invalid fragments never change existing entries', () => {
  const storage = memory()
  const store = createPresetStore(() => storage)
  store.add('Café', toggle)
  const [entry] = store.entries
  for (const name of [null, undefined, 3, '', ' \u200b ', '\n', 'a\u202eb', 'x'.repeat(maxNameLength + 1)]) {
    assert.equal(store.add(name, panel).error, 'invalidPresetName')
    assert.equal(store.rename(entry, name).error, 'invalidPresetName')
  }
  assert.equal(store.add('  CAFE\u0301 ', panel).error, 'duplicatePresetName')
  for (const code of [null, '#panel', toggle + '&extra=1', toggle.replace('1.15', '1.13')]) {
    assert.equal(store.add('Bad', code).error, 'badPreset')
  }
  assert.equal(storage.writes, 1)
  assert.deepEqual(store.entries, [entry])
  store.add('🌿'.repeat(maxNameLength), panel)
  assert.equal(store.rename(store.entries[0], 'Café').error, 'duplicatePresetName')
  assert.deepEqual(store.rename(entry, 'CAFÉ'), { index:1 })
})

test('skip corrupt entries and strip unrecognized fields on the next save', () => {
  for (const raw of ['{', 'null', 'false', '{}', ' '.repeat(65537)]) {
    const storage = memory(raw)
    const store = createPresetStore(() => storage)
    store.refresh()
    assert.deepEqual(store.entries, [])
    assert.ok(store.damaged)
    assert.equal(storage.writes, 0)
    store.add('Recovered', panel)
    assert.equal(store.damaged, false)
    assert.deepEqual(JSON.parse(storage.raw), [{ name:'Recovered', code:panel }])
  }
  const storage = memory(JSON.stringify([
    null, 1, [], { name:'Empty' }, { name:' ', code:panel }, { name:'Bad', code:panel + '&x=1' },
    { name:'Good', code:toggle.replace('eb', 'EB'), extra:'ignore' },
    { name:'GOOD', code:panel }, { name:'Also good', code:panel }
  ]))
  const store = createPresetStore(() => storage)
  store.refresh()
  assert.ok(store.damaged)
  assert.deepEqual(store.entries, [{ name:'Good', code:toggle }, { name:'Also good', code:panel }])
  store.rename(store.entries[1], 'New')
  assert.deepEqual(JSON.parse(storage.raw), [{ name:'Good', code:toggle }, { name:'New', code:panel }])
})

test('blocked storage and failed writes keep a usable page-only list', () => {
  const deny = () => { throw Error('Unavailable') }
  for (const getStorage of [deny, () => ({ getItem:deny }), () => ({ getItem:() => null, setItem:deny }),
    () => ({ getItem:() => null, setItem() {} })]) {
    const store = createPresetStore(getStorage)
    store.refresh()
    store.add('Offline', toggle)
    assert.ok(store.temporary)
    store.refresh()
    store.rename(store.entries[0], 'Edited')
    store.add('Second', panel)
    store.remove(store.entries[0])
    store.refresh()
    assert.deepEqual(store.entries, [{ name:'Edited', code:toggle }])
  }
  const storage = memory()
  const store = createPresetStore(() => storage)
  store.add('Before quota', panel)
  storage.setItem = deny
  store.add('After quota', toggle)
  store.refresh()
  assert.deepEqual(store.entries.map(item => item.code), [toggle, panel])
  assert.deepEqual(JSON.parse(storage.raw), [{ name:'Before quota', code:panel }])
})

test('do not edit or delete an item replaced in another tab', () => {
  const storage = memory()
  const a = createPresetStore(() => storage)
  const b = createPresetStore(() => storage)
  a.add('Morning', toggle)
  const [original] = a.entries
  b.add('Evening', panel)
  a.remove(original)
  assert.deepEqual(a.entries, [{ name:'Evening', code:panel }])
  a.add('Morning', panel)
  assert.equal(b.remove(original).error, 'presetsChanged')
  assert.equal(b.rename(original, 'Noon').error, 'presetsChanged')
  assert.deepEqual(b.entries, a.entries)
})

test('at capacity a new save cannot evict an existing preset', () => {
  const entries = Array.from({ length:maxPresets }, (_, i) => ({ name:String(i), code:toggle }))
  const storage = memory(JSON.stringify(entries))
  const store = createPresetStore(() => storage)
  assert.equal(store.add('Extra', panel).error, 'presetsFull')
  assert.deepEqual(store.entries, entries)
  assert.equal(storage.writes, 0)
  store.remove(entries[0])
  assert.deepEqual(store.add('Extra', panel), { index:0 })
})
