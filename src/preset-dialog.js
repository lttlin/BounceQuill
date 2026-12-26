import { catalog } from './library.js'
import { icon } from './icons.js'
import { readPreset } from './preset.js'
import { createPresetStore, maxNameLength, maxPresets } from './saved-presets.js'

export function createPresetDialog({ dialog, text, current, apply, motionQuery }) {
  const store = createPresetStore(() => localStorage)
  const find = selector => dialog.querySelector(selector)
  let draft = '', editing = null, status = ''

  function summary(code) {
    const { id, values } = readPreset(code)
    const component = catalog.components.find(item => item.id === id)
    const { speed, bounce, damping, color, reduce } = values
    return `<div class="saved-summary">
      <span>${icon(component.icon, 16)}${text(component.title)}</span>
      <span class="saved-color"><i style="background:${color}"></i>${color.toUpperCase()}</span>
    </div>
    <div class="saved-values">
      <span>${text('speed')} ${speed}×</span><span>${text('bounce')} ${bounce}%</span>
      <span>${text('damping')} ${damping}</span>
      <span>${text('reduce')} ${text(reduce ? 'motionOn' : 'motionOff')}</span>
    </div>`
  }

  function notice() {
    const note = find('#preset-notice')
    note.classList.toggle('warning', store.temporary || store.damaged)
    const message = [
      text(store.temporary ? 'presetsTemporary' : 'presetsLocal'),
      store.damaged && text('presetsDamaged'),
      motionQuery.matches && text('presetsSystem')
    ].filter(Boolean).join(' ')
    if (note.textContent !== message) note.textContent = message
  }

  function announce(key) {
    status = key
    find('#saved-status').textContent = key
      ? text(key).replace('{limit}', maxPresets).replace('{length}', maxNameLength)
      : ''
  }

  function cancelEdit() {
    const { action, index } = editing
    editing = null
    render(`preset-${action}-${index}`)
  }

  function row(entry, index, code) {
    const item = document.createElement('li')
    const matches = entry.code === code
    item.className = 'saved-item'
    item.innerHTML = `<div class="saved-row">
      <bdi class="saved-name"></bdi>
      ${matches ? `<span class="saved-match">${icon('tick',14)}${text('currentCurve')}</span>` : ''}
    </div>${summary(entry.code)}
    <div class="saved-actions">
      <button data-preset-action="apply">${text('applyPreset')}</button>
      <button data-preset-action="rename">${icon('edit',15)}${text('renamePreset')}</button>
      <button data-preset-action="remove">${icon('trash',15)}${text('removePreset')}</button>
    </div>`
    // Names can come from another session. Keep them out of HTML and selectors.
    item.querySelector('.saved-name').textContent = entry.name
    for (const button of item.querySelectorAll('button')) {
      const action = button.dataset.presetAction
      button.id = `preset-${action}-${index}`
      button.setAttribute('aria-label', button.textContent + ' · ' + entry.name)
      button.onclick = () => {
        if (action === 'apply') {
          dialog.close()
          apply(entry.code)
          return
        }
        editing = { action, entry, index, value:entry.name }
        render(action === 'rename' ? 'preset-name' : 'cancel-edit')
        find('#preset-name')?.select()
      }
    }
    return item
  }

  function submit(event) {
    event.preventDefault()
    const action = editing?.action || 'add'
    const field = find('#preset-name')
    const result = action === 'remove' ? store.remove(editing.entry)
      : action === 'rename' ? store.rename(editing.entry, field.value)
      : store.add(field.value, current())
    if (result.error === 'presetsChanged') {
      editing = null
      render('preset-name', result.error)
    } else if (result.error) {
      notice()
      announce(result.error)
      if (result.error !== 'presetsFull') field.setAttribute('aria-invalid', 'true')
      field.focus()
    } else {
      if (action === 'add') draft = ''
      editing = null
      const target = action === 'rename' ? 'rename' : 'apply'
      const focusId = result.index < 0 ? 'preset-name' : `preset-${target}-${result.index}`
      render(focusId, {
        add:'presetAdded', rename:'presetRenamed', remove:'presetRemoved'
      }[action])
    }
  }

  function render(focusId, message = '') {
    const code = current()
    const entries = store.entries
    const removing = editing?.action === 'remove'
    find('#saved-title').textContent = text(editing ? editing.action + 'Preset' : 'myPresets')
    notice()
    const form = find('#saved-form')
    form.innerHTML = `${editing ? '<bdi id="saved-target" class="saved-name"></bdi>' : ''}
      ${summary(editing ? editing.entry.code : code)}
      ${removing ? `<p id="remove-question">${text('removeQuestion')}</p>` : `
        <label for="preset-name">${text('presetName')}</label>
        <input id="preset-name" autocomplete="off" spellcheck="false" dir="auto"
          aria-required="true" aria-describedby="saved-status" placeholder="${text('presetExample')}">`}
      <div class="saved-actions">
        ${editing ? `<button type="button" id="cancel-edit">${text('cancelEdit')}</button>` : ''}
        ${removing ? `<button type="submit" id="confirm-remove">${text('removePreset')}</button>` :
          `<button type="submit" id="save-preset">${text('savePreset')}</button>`}
      </div>`
    if (editing) {
      form.querySelector('.saved-name').textContent = editing.entry.name
      find('#cancel-edit').onclick = cancelEdit
      if (removing) {
        for (const button of form.querySelectorAll('button')) {
          button.setAttribute('aria-describedby', 'saved-target remove-question')
        }
      }
    }
    const input = find('#preset-name')
    if (input) {
      input.value = editing ? editing.value : draft
      input.oninput = () => {
        if (editing) editing.value = input.value
        else draft = input.value
        input.removeAttribute('aria-invalid')
        announce('')
      }
    }
    const list = find('#preset-list')
    list.replaceChildren()
    list.hidden = !!editing || !entries.length
    if (!editing) entries.forEach((entry, i) => list.append(row(entry, i, code)))
    find('#saved-empty').hidden = !!editing || !!entries.length
    find('#saved-empty').textContent = text('presetsEmpty')
    find('#presets-close').setAttribute('aria-label', text('close'))
    announce(message)
    if (focusId) (find('#' + focusId) || input || find('#cancel-edit')).focus()
  }

  function open() {
    document.getElementById('presets').focus()
    editing = null
    draft = ''
    store.refresh()
    dialog.innerHTML = `<div class="saved-header">
        <h3 id="saved-title"></h3><button id="presets-close" class="tool">${icon('close')}</button>
      </div>
      <div id="preset-notice" role="status"></div>
      <form id="saved-form" novalidate></form>
      <div id="saved-status" role="status"></div>
      <ul id="preset-list" aria-labelledby="saved-title"></ul>
      <p id="saved-empty"></p>`
    find('#presets-close').onclick = () => dialog.close()
    find('#saved-form').onsubmit = submit
    render()
    dialog.showModal()
    dialog.scrollTop = 0
    if (!store.entries.length) find('#preset-name').focus()
  }

  function localize() {
    const active = document.activeElement
    const field = find('#preset-name')
    const invalid = field?.hasAttribute('aria-invalid')
    render(active.id, status)
    if (invalid) find('#preset-name').setAttribute('aria-invalid', 'true')
    if (field === active) find('#preset-name').setSelectionRange(field.selectionStart, field.selectionEnd)
  }

  motionQuery.addEventListener('change', () => { if (dialog.open) notice() })
  dialog.oncancel = event => {
    if (editing) {
      event.preventDefault()
      cancelEdit()
    }
  }
  dialog.onclose = () => {
    if (dialog.open) return
    editing = null
    draft = ''
    dialog.replaceChildren()
    document.getElementById('presets').focus({ preventScroll:true })
  }
  return { open, localize }
}
