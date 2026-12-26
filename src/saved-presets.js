import { presetCode, readPreset } from './preset.js'

const storageName = 'bouncequill.presets.v1'
export const maxPresets = 100
export const maxNameLength = 48

function validName(value) {
  if (typeof value !== 'string' || /[\p{Cc}\p{Cs}\p{Bidi_Control}]/u.test(value)) return null
  const name = value.trim().normalize('NFC')
  if (!/[^\s\p{Cf}\p{Mn}]/u.test(name) || [...name].length > maxNameLength) return null
  return name
}

// Only the existing, validated fragment and a plain-text name can reach storage.
function record(label, fragment) {
  const name = validName(label)
  const preset = readPreset(fragment)
  if (!name || !preset) return null
  return Object.freeze({ name, code: presetCode(preset.id, preset.values) })
}

function decode(raw) {
  if (raw === null) return { entries: [], damaged: false }
  let rows
  if (typeof raw === 'string' && raw.length <= 65536) {
    try { rows = JSON.parse(raw) } catch { /* Keep the workbench usable. */ }
  }
  if (!Array.isArray(rows)) return { entries: [], damaged: true }
  const entries = []
  const names = new Set()
  for (const row of rows) {
    if (entries.length === maxPresets) break
    const entry = record(row?.name, row?.code)
    if (!entry || names.has(entry.name.toLowerCase())) continue
    names.add(entry.name.toLowerCase())
    entries.push(entry)
  }
  return { entries, damaged: entries.length !== rows.length }
}

export function createPresetStore(getStorage) {
  let entries = [], damaged = false, temporary = false

  function refresh() {
    if (temporary) return
    try {
      const saved = decode(getStorage().getItem(storageName))
      entries = saved.entries
      damaged = saved.damaged
    } catch {
      temporary = true
    }
  }

  function commit(next) {
    entries = next
    if (temporary) return
    try {
      const storage = getStorage()
      const data = JSON.stringify(entries)
      storage.setItem(storageName, data)
      if (storage.getItem(storageName) !== data) {
        temporary = true
        return
      }
      damaged = false
    } catch {
      // Keep this page's changes even if reads work but writes are blocked.
      temporary = true
    }
  }

  // Re-read before each edit. Another tab may have changed the order or
  // replaced an item while the user was confirming a removal.
  function change(action, previous, label, code) {
    refresh()
    const index = previous
      ? entries.findIndex(item => item.name === previous.name && item.code === previous.code)
      : -1
    if (action !== 'add' && index === -1) return { error: 'presetsChanged' }
    const next = entries.slice()
    if (action === 'remove') {
      next.splice(index, 1)
      commit(next)
      return { index: Math.min(index, next.length - 1) }
    }
    const entry = record(label, previous ? entries[index].code : code)
    if (!entry) return { error: validName(label) ? 'badPreset' : 'invalidPresetName' }
    if (entries.some((item, i) => i !== index && item.name.toLowerCase() === entry.name.toLowerCase())) {
      return { error: 'duplicatePresetName' }
    }
    if (!previous && entries.length >= maxPresets) return { error: 'presetsFull' }
    if (previous) next[index] = entry
    else next.unshift(entry)
    commit(next)
    return { index: previous ? index : 0 }
  }

  return {
    refresh,
    get entries() { return entries.slice() },
    get damaged() { return damaged },
    get temporary() { return temporary },
    add: (name, code) => change('add', null, name, code),
    rename: (entry, name) => change('rename', entry, name),
    remove: entry => change('remove', entry)
  }
}
