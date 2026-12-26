import { languages, languageFor, translate } from './i18n.js'
import { catalog, createMotion, generate } from './library.js'
import { curveMetrics, curvePath, curveWindowMs } from './curve.js'
import { presetCode, readPreset } from './preset.js'
import { createPresetDialog } from './preset-dialog.js'
import { icon } from './icons.js'

const $ = selector => document.querySelector(selector)
const all = selector => [...document.querySelectorAll(selector)]
let preference
try { preference = localStorage.getItem('omLanguage') } catch {}
if (!languages.includes(preference)) preference = 'auto'
const currentLanguage = () => languageFor(preference, navigator.languages, navigator.language)
const params = { ...catalog.defaults, language: currentLanguage() }
const springKeys = ['speed', 'bounce', 'damping']
// The reference belongs to this workbench, never to a preset or exported component.
let reference = null
const text = key => translate(params.language, key)
const formats = { html: 'HTML', react: 'React', vue: 'Vue' }
const names = { html: '.html', react: '.jsx', vue: '.vue' }
const motionQuery = matchMedia('(prefers-reduced-motion: reduce)')
let selected, instance, format = 'html', coding = false, toastTimer
const savedPresets = createPresetDialog({
  dialog: $('#saved-presets'), text, motionQuery,
  current: () => presetCode(selected.id, params),
  apply(code) {
    applyPreset(code)
    message(text('presetApplied'))
  }
})
const palettes = ['#ff6845', '#f4ab2a', '#1baf89', '#418afb', '#7658eb', '#f05899']
function tool(id, glyph, title) {
  return `<button id="${id}" class="tool" aria-label="${title}" title="${title}">${icon(glyph)}</button>`
}

function buildShell() {
  const t = text
  const query = $('#search')?.value ?? ''
  document.documentElement.lang = params.language
  $('#app').innerHTML = `
    <header>
      ${tool('menu', 'menu', t('browse'))}
      <a class="logo" href="#swipe"><img src="./src/mark.svg" alt="">BounceQuill</a>
      <span class="version">v${catalog.version}</span>
      <nav>
        <button id="guide" aria-label="${t('guide')}">${icon('book')}${t('guide')}</button>
        <label class="language">${icon('world')}${t('language')}<select id="language" aria-label="${t('chooseLanguage')}">
          <option value="auto">${t('autoLanguage')}</option>
          ${languages.map(lang => `<option lang="${lang}" value="${lang}">${translate(lang, 'language')}</option>`).join('')}
        </select></label>
        ${tool('theme', document.body.dataset.theme === 'dark' ? 'sun' : 'moon', t('theme'))}
        <span class="divider"></span>
        <a id="github" href="https://github.com/lttlin/BounceQuill" target="_blank" rel="noreferrer">
          ${icon('github')}<span>GitHub</span>${icon('upRight', 14)}</a>
      </nav>
    </header>
    <div class="workspace">
      <aside>
        ${tool('dismiss', 'close', t('close'))}
        <div class="search">${icon('search')}
          <input id="search" aria-label="${t('search')}" placeholder="${t('placeholder')}" type="search">
          <kbd>⌘ K</kbd>
        </div>
        <h2>${t('components')} <span id="count"></span></h2>
        <div id="list"></div>
        <div class="resources">
          <h2>${t('resources')}</h2>
          <button id="ai">${icon('spark')}${t('ai')}</button>
          <a href="./src/catalog.json" target="_blank" rel="noreferrer">
            ${icon('data')}${t('index')}${icon('upRight', 15)}</a>
        </div>
        <a class="license" href="./LICENSE" target="_blank" rel="noreferrer">${t('license')} ${icon('upRight', 13)}</a>
      </aside>
      <main>
        <div class="intro">
          <div><h1></h1><p id="description"></p></div>
          <div class="intro-actions">
            <button id="presets" aria-haspopup="dialog" aria-controls="saved-presets"
              aria-label="${t('myPresets')}" title="${t('myPresets')}">${icon('bookmark',17)}<span>${t('myPresets')}</span></button>
            <div class="copy-group">
              <button id="copy" aria-label="${t('copy')}">${icon('copy', 16)}${t('copy')}</button>
              <button id="choose" aria-expanded="false" aria-controls="options" aria-label="${t('format')}">${icon('down', 15)}</button>
              <div id="options" hidden>${Object.entries(formats).map(([key, title]) =>
                `<button data-copy="${key}">${t('copyFormat').replace('{format}', title)}${icon('copy', 15)}</button>`).join('')}
                <button id="share" aria-haspopup="dialog">${t('share')}${icon('link', 16)}</button>
              </div>
            </div>
          </div>
        </div>
        <div class="editor">
          <section class="stage">
            <div class="toolbar">
              <div class="segmented">
                <button id="preview">${icon('play', 15)}${t('preview')}</button>
                <button id="code">${icon('code', 16)}${t('code')}</button>
              </div>
              <button id="replay" aria-label="${t('replay')}">${icon('replay', 16)}${t('replay')}</button>
              <span class="divider"></span>
              ${tool('fullscreen', 'full', t('full'))}
            </div>
            <div id="canvas">
              <div id="motion" data-om-preview></div>
              <span id="hint"></span>
            </div>
            <div id="source" hidden>
              <div class="filebar">
                ${Object.entries(formats).map(([key, title]) => `<button data-format="${key}">${title}</button>`).join('')}
                ${tool('download', 'download', t('download'))}
              </div>
              <pre tabindex="0"><code></code></pre>
            </div>
          </section>
          <section class="inspector">
            <div class="section-title">${icon('sliders')}${t('motion')}
              <button id="reset">${icon('replay', 14)}${t('reset')}</button>
            </div>
            <div class="curve" role="img">
              <svg viewBox="0 0 224 92" preserveAspectRatio="none" aria-hidden="true">
                <defs><linearGradient id="wash" x2="0" y2="1">
                  <stop stop-color="currentColor" stop-opacity=".17"/><stop offset="1" stop-color="currentColor" stop-opacity=".01"/>
                </linearGradient></defs>
                <path id="fill" fill="url(#wash)"/>
                <path id="target" d="M0 31H224" stroke="currentColor" opacity=".37" stroke-dasharray="3 4"/>
                <path id="line" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                <path id="reference-line" fill="none" stroke="var(--ink)" stroke-width="1.8" stroke-dasharray="5 4"/>
              </svg>
            </div>
            <table id="curve-metrics" aria-label="${t('metrics')}">
              <thead><tr class="curve-key">
                <td><button id="curve-info" aria-haspopup="dialog" title="${t('metrics')}">
                  <span id="curve-time">${t('curveTime')}</span>${icon('info', 14)}<span class="sr">${t('metrics')}</span>
                </button></td>
                <th scope="col"><span class="current-key">${t('currentCurve')}</span></th>
                <th scope="col" class="reference-column" hidden>
                  <span id="curve-match" aria-hidden="true" hidden>=</span><span class="reference-key">${t('referenceCurve')}</span>
                </th>
              </tr></thead>
              <tbody>
                <tr><th scope="row">${t('overshoot')}</th>
                  <td id="current-overshoot"></td><td id="reference-overshoot" class="reference-column" hidden></td></tr>
                <tr><th scope="row">${t('settling')}</th>
                  <td id="current-settling"></td><td id="reference-settling" class="reference-column" hidden></td></tr>
              </tbody>
            </table>
            <div class="curve-actions">
              <button id="pin-curve">${icon('pin', 15)}${t('pinCurve')}</button>
              <button id="restore-curve" aria-label="${t('restoreReference')}" hidden>${icon('restore', 15)}${t('restoreCurve')}</button>
              <button id="clear-curve" aria-label="${t('clearReference')}" hidden>${icon('close', 14)}${t('clearCurve')}</button>
            </div>
            <span class="sr" id="curve-status" role="status"></span>
            <div class="ranges">
            ${springKeys.map(key => {
              const { min, max, step } = catalog.controls[key]
              return `<label class="range" for="${key}"><span id="title-${key}">${t(key)}</span>
                <span class="reference-value" id="reference-${key}" hidden>${icon('pin', 13)}<span class="sr">${t('referenceCurve')} </span><span></span></span>
                <output for="${key}"></output>
                <input type="range" aria-labelledby="title-${key}" id="${key}" min="${min}" max="${max}" step="${step}"></label>`
            }).join('')}</div>
            <div class="color-group">
              <div class="section-title">${icon('palette',17)}${t('color')}<output for="color"></output></div>
              <div class="colors">
                ${palettes.map(color => `<button style="--swatch:${color}" data-color="${color}" aria-label="${color}">${icon('tick',15)}</button>`).join('')}
                <label class="custom"><input id="color" type="color" aria-label="${t('custom')}"></label>
              </div>
            </div>
            <label class="reduce">${icon('move',17)}${t('reduce')}<input id="reduce" type="checkbox" role="switch"></label>
          </section>
        </div>
      </main>
    </div>
    <dialog id="help" aria-labelledby="help-title"></dialog>
    <dialog id="drawer" aria-label="${t('browse')}"></dialog>
    <div id="toast" role="status"></div>`
  $('#search').value = query
  $('#language').value = preference
  bind()
  syncReference()
  select()
}

function search() {
  const query = $('#search').value.trim().toLowerCase()
  const items = catalog.components.filter(c => [c.id, c.name, ...languages.map(lang => translate(lang, c.title)), ...c.tags].join(' ').toLowerCase().includes(query))
  $('#count').textContent = items.length
  $('#list').innerHTML = items.map(c =>
    `<a href="#${c.id}" ${c.id === selected.id ? 'aria-current="page"' : ''}>${icon(c.icon)}${text(c.title)}</a>`
  ).join('') || `<p>${text('empty')}</p>`
}

function focusPreview() {
  $('#motion').shadowRoot.querySelector('button')?.focus({ preventScroll: true })
}

function select() {
  const inList = $('#list').contains(document.activeElement)
  const inPreview = document.activeElement === $('#motion')
  const preset = readPreset(location.hash)
  const id = preset?.id ?? location.hash.slice(1).split('?')[0]
  selected = catalog.components.find(item => item.id === id) ?? catalog.components[0]
  if (preset) {
    Object.assign(params, preset.values)
    syncControls()
  } else if (location.hash.includes('?')) {
    message(text('badPreset'))
  }
  instance?.destroy()
  instance = createMotion($('#motion'), selected.id, params)
  $('h1').textContent = text(selected.title)
  document.title = $('h1').textContent + ' · BounceQuill'
  $('#description').textContent = text(selected.description)
  $('#hint').innerHTML = icon('hand',16) + text(selected.hint)
  search()
  view(coding)
  if (inList) ($('#list [aria-current]') || $('#search')).focus()
  if (inPreview) focusPreview()
}

function displayValue(key, value) {
  return value + (key === 'speed' ? '×' : key === 'bounce' ? '%' : '')
}

function showMetrics(column, values) {
  const peak = $('#' + column + '-overshoot')
  const time = $('#' + column + '-settling')
  if (!values) {
    peak.textContent = time.textContent = ''
    time.removeAttribute('aria-label')
    return
  }
  const { overshootPercent, settlingMs } = curveMetrics(values)
  const percent = value => (value / 100).toLocaleString(params.language, {
    style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1
  })
  if (!overshootPercent) peak.textContent = text('noOvershoot')
  else peak.textContent = overshootPercent < .1 ? '<' + percent(.1) : percent(overshootPercent)
  const milliseconds = settlingMs === null ? '>' + curveWindowMs : Math.round(settlingMs)
  time.textContent = text('milliseconds').replace('{value}', milliseconds)
  if (settlingMs === null) time.setAttribute('aria-label', text('unsettled'))
  else time.removeAttribute('aria-label')
}

function syncReference() {
  const pinned = !!reference
  $('#pin-curve').hidden = pinned
  $('#restore-curve').hidden = !pinned
  $('#clear-curve').hidden = !pinned
  for (const cell of all('.reference-column')) cell.hidden = !pinned
  showMetrics('reference', reference)
  $('#target').style.display = pinned ? 'none' : ''
  if (pinned) $('#reference-line').setAttribute('d', curvePath(reference))
  else $('#reference-line').removeAttribute('d')
  for (const key of springKeys) {
    const value = $('#reference-' + key)
    value.hidden = !pinned
    value.lastElementChild.textContent = pinned ? displayValue(key, reference[key]) : ''
    if (pinned) $('#' + key).setAttribute('aria-describedby', value.id)
    else $('#' + key).removeAttribute('aria-describedby')
  }
  syncControls()
}

function matchesReference() {
  return !!reference && springKeys.every(key => reference[key] === params[key])
}

function syncControls() {
  for (const input of all('.ranges input')) {
    const key = input.id
    input.value = params[key]
    input.style.setProperty('--pct', (input.value - input.min) / (input.max - input.min) * 100 + '%')
    input.previousElementSibling.value = displayValue(key, params[key])
  }
  $('#color').value = params.color
  $('output[for=color]').value = params.color.toUpperCase()
  for (const b of all('[data-color]')) b.setAttribute('aria-pressed', params.color === b.dataset.color)
  $('.custom').classList.toggle('active', !palettes.includes(params.color))
  $('#reduce').checked = params.reduce || motionQuery.matches
  $('#reduce').disabled = motionQuery.matches
  $('.reduce').title = motionQuery.matches ? text('system') : ''
  const path = curvePath(params)
  showMetrics('current', params)
  $('#line').setAttribute('d',path)
  $('#fill').setAttribute('d',path + 'V92H2Z')
  const matches = matchesReference()
  $('#curve-match').hidden = !matches
  $('#restore-curve').setAttribute('aria-disabled', matches)
  if (!matches) $('#curve-status').textContent = ''
  const describe = values => springKeys.map(key => text(key) + ' ' + displayValue(key, values[key])).join(', ')
  const label = [text('curveTitle'), text('currentCurve'), describe(params)]
  if (reference) label.push(text('referenceCurve'), describe(reference))
  $('.curve').setAttribute('aria-label', label.join('. '))
}

function bookmark() {
  if (readPreset(location.hash)?.id !== selected.id) return
  const code = presetCode(selected.id, params)
  if (location.hash !== code) {
    try { history.replaceState(null, '', code) } catch { /* Embedded contexts may restrict history. */ }
  }
}

function update(changes, commit = true) {
  Object.assign(params, changes)
  instance.configure(changes)
  if (commit) bookmark()
  syncControls()
  if (coding) showCode(false)
}

function showCode(resetScroll = true) {
  for (const button of all('[data-format]')) button.setAttribute('aria-pressed', button.dataset.format === format)
  const source = generate(selected.id, format, params)
  if ($('code').textContent === source) return
  $('code').textContent = source
  if (resetScroll) $('#source pre').scrollTo(0, 0)
}

function view(code) {
  coding = code
  $('#code').setAttribute('aria-pressed', code)
  $('#preview').setAttribute('aria-pressed', !code)
  $('#canvas').hidden = code
  $('#source').hidden = !code
  $('#replay').disabled = code
  if (code) showCode()
}

function message(value) {
  clearTimeout(toastTimer)
  $('#toast').textContent = value
  toastTimer = setTimeout(() => { $('#toast').textContent = '' }, 2200)
}

async function copy(key) {
  format = key
  if (coding) showCode()
  const title = formats[key]
  try {
    await navigator.clipboard.writeText(generate(selected.id, key, params))
    message(text('copied').replace('{format}', title))
  } catch {
    view(true)
    const range = document.createRange()
    range.selectNodeContents($('code'))
    getSelection().removeAllRanges()
    getSelection().addRange(range)
    message(text('fallback'))
  }
}

function applyPreset(code) {
  if (location.hash === code) select()
  else location.hash = code
}

function share() {
  menu(false)
  $('#choose').focus()
  const modal = $('#help')
  modal.innerHTML = `${tool('close', 'close', text('close'))}
    <h3 id="help-title">${text('share')}</h3>
    <p id="preset-tip">${text('presetTip')}</p>
    <textarea id="preset-value" rows="4" maxlength="160" aria-labelledby="help-title"
      aria-describedby="preset-tip preset-status" spellcheck="false" autocomplete="off" dir="ltr"></textarea>
    <div id="preset-status" role="status"></div>
    <div class="preset-actions">
      <button id="apply-preset">${text('applyPreset')}</button>
      <button id="copy-preset">${icon('copy', 15)}${text('copyPreset')}</button>
    </div>`
  const input = $('#preset-value')
  const status = $('#preset-status')
  input.value = presetCode(selected.id, params)
  input.oninput = () => {
    status.textContent = ''
    input.removeAttribute('aria-invalid')
  }
  function normalized() {
    const preset = readPreset(input.value.trim())
    if (preset) return presetCode(preset.id, preset.values)
    input.setAttribute('aria-invalid', 'true')
    status.textContent = text('badPreset')
    input.focus()
  }
  $('#apply-preset').onclick = () => {
    const code = normalized()
    if (!code) return
    modal.close()
    applyPreset(code)
  }
  $('#copy-preset').onclick = async () => {
    const code = normalized()
    if (!code) return
    input.value = code
    try {
      await navigator.clipboard.writeText(code)
      status.textContent = text('presetCopied')
    } catch {
      input.focus()
      input.select()
      status.textContent = text('presetFallback')
    }
  }
  $('#close').onclick = () => modal.close()
  modal.onclose = () => {
    input.value = ''
    modal.onclose = null
  }
  modal.showModal()
  input.select()
}

function help(section) {
  const modal = $('#help')
  const topics = section === 'metrics' ? ['peakTip', 'settlingTip', 'modelTip'] : ['intro', 'tune', 'compareTip', 'export', 'presetTip']
  const filename = selected.name + names[format]
  modal.innerHTML = `${tool('close', 'close', text('close'))}
    <h3 id="help-title" data-section="${section}">${text(section)}</h3>` + (section === 'ai'
    ? `<p>${text('aiHelp')}</p><pre>node scripts/export.mjs ${selected.id} ${format} '${JSON.stringify(params)}' &gt; ${filename}</pre>
       <a target="_blank" rel="noreferrer" href="./docs/AI.md">AI.md ${icon('upRight',14)}</a>`
    : topics.map(key => `<p>${text(key)}</p>`).join(''))
  $('#close').onclick = () => modal.close()
  modal.showModal()
}

function fullscreen() {
  const expanded = $('.stage').classList.toggle('expanded')
  $('main').classList.toggle('is-expanded', expanded)
  for (const el of all('header, .workspace > aside, .intro, .inspector')) el.inert = expanded
  $('#fullscreen').innerHTML = icon(expanded ? 'shrink' : 'full')
  $('#fullscreen').title = text(expanded ? 'shrink' : 'full')
  $('#fullscreen').setAttribute('aria-label', $('#fullscreen').title)
}

function browse() {
  if (matchMedia('(max-width: 900px)').matches && !$('#drawer').open) {
    $('#drawer').append($('aside'))
    $('#drawer').showModal()
  }
  $('#search').focus()
}

function menu(open) {
  const restore = !open && $('#options').contains(document.activeElement)
  $('#options').hidden = !open
  $('#choose').setAttribute('aria-expanded', open)
  if (restore) $('#choose').focus()
}

function bind() {
  $('#menu').onclick = browse
  $('#dismiss').onclick = () => $('#drawer').close()
  $('#drawer').onclose = () => $('.workspace').prepend($('aside'))
  $('#drawer').onclick = event => { if (event.target === $('#drawer')) $('#drawer').close() }
  $('#list').onclick = event => { if (event.target.closest('a')) $('#drawer').close() }
  $('kbd').textContent = /Mac|iPad|iPhone/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'
  $('#search').oninput = search
  $('#search').onkeydown = event => {
    if (event.key === 'Enter') $('#list a')?.click()
  }
  $('#language').onchange = event => {
    preference = event.target.value
    try {
      if (preference === 'auto') localStorage.removeItem('omLanguage')
      else localStorage.setItem('omLanguage', preference)
    } catch { /* Language changes still work in a private session. */ }
    refreshLanguage()
    $('#language').focus()
  }
  $('#theme').onclick = () => {
    const dark = document.body.dataset.theme !== 'dark'
    document.body.dataset.theme = dark ? 'dark' : 'light'
    $('#theme').innerHTML = icon(dark ? 'sun' : 'moon')
  }
  $('#guide').onclick = () => help('guide')
  $('#presets').onclick = savedPresets.open
  $('#ai').onclick = () => help('ai')
  $('#curve-info').onclick = () => help('metrics')
  $('#reset').onclick = () => update({ ...catalog.defaults, language: params.language })
  $('#pin-curve').onclick = () => {
    reference = Object.fromEntries(springKeys.map(key => [key, params[key]]))
    syncReference()
    $('#speed').focus()
    $('#curve-status').textContent = text('curvePinned')
  }
  $('#restore-curve').onclick = () => {
    if (!reference || matchesReference()) return
    update(reference)
    $('#curve-status').textContent = text('curveRestored')
  }
  $('#clear-curve').onclick = () => {
    reference = null
    syncReference()
    $('#pin-curve').focus()
    $('#curve-status').textContent = text('curveCleared')
  }
  $('#reduce').onchange = e => update({ reduce: e.target.checked })
  $('#color').oninput = e => update({ color: e.target.value }, false)
  $('#color').onchange = bookmark
  for (const b of all('[data-color]')) b.onclick = () => update({ color: b.dataset.color })
  for (const input of all('.ranges input')) {
    input.oninput = () => update({ [input.id]: Number(input.value) }, false)
    input.onchange = bookmark
  }
  $('#code').onclick = () => view(true)
  $('#preview').onclick = () => view(false)
  $('#fullscreen').onclick = fullscreen
  $('#replay').onclick = () => instance.replay()
  $('#copy').onclick = () => copy(format)
  $('#share').onclick = share
  $('#choose').onclick = () => menu($('#options').hidden)
  for (const b of all('[data-copy]')) b.onclick = () => {
    menu(false)
    $('#choose').focus()
    copy(b.dataset.copy)
  }
  for (const b of all('[data-format]')) b.onclick = () => {
    format = b.dataset.format
    showCode()
  }
  $('#download').onclick = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([generate(selected.id, format, params)], { type: 'text/plain' }))
    a.download = selected.name + names[format]
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
}

document.addEventListener('click', event => {
  if (!event.target.closest('.copy-group')) menu(false)
})
document.addEventListener('focusin', event => {
  if (!$('#options').hidden && !event.target.closest('#choose, #options')) menu(false)
})
document.addEventListener('keydown', event => {
  if ($('#help').open || $('#saved-presets').open || event.defaultPrevented) return
  if (event.key === 'Escape' && !$('#options').hidden) {
    menu(false)
    $('#choose').focus()
  } else if ($('.stage.expanded')) {
    if (event.key === 'Escape') fullscreen()
  } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    browse()
  }
})
function refreshLanguage() {
  const next = currentLanguage()
  if (next === params.language) return
  // Rebuilding the localized shell interrupts live input before its change event.
  bookmark()
  const focus = document.activeElement
  const link = focus.closest('#list a')?.hash
  const expanded = $('.stage.expanded')
  const pre = $('#source pre')
  const { scrollTop, scrollLeft } = pre
  const dialog = $('#help[open]')
  const draft = dialog?.querySelector('#preset-value')
  const drawer = $('#drawer').open
  params.language = next
  buildShell()
  if (expanded) fullscreen()
  if (coding) $('#source pre').scrollTo(scrollLeft, scrollTop)
  if ($('#saved-presets').open) {
    savedPresets.localize()
    return
  }
  if (drawer) browse()
  if (draft) {
    share()
    const field = $('#preset-value')
    field.value = draft.value
    field.setSelectionRange(draft.selectionStart, draft.selectionEnd)
  } else if (dialog) {
    const section = dialog.querySelector('#help-title').dataset.section
    $(section === 'metrics' ? '#curve-info' : '#' + section).focus()
    help(section)
  }
  if (link) $('#list a[href="' + link + '"]')?.focus()
  else if (focus.id === 'motion') focusPreview()
  else if (focus === pre) $('#source pre').focus()
  else if (focus.dataset.format) $('[data-format="' + focus.dataset.format + '"]').focus()
  else if (focus.dataset.copy || focus.id === 'share') $('#choose').focus()
  else if (focus.id) document.getElementById(focus.id)?.focus({ preventScroll: true })
}
window.addEventListener('languagechange', refreshLanguage)
window.addEventListener('hashchange', () => {
  // Commands and presets belong to the selection that opened them.
  menu(false)
  if ($('#help').open) $('#help').close()
  if ($('#saved-presets').open) $('#saved-presets').close()
  select()
})
motionQuery.addEventListener('change', syncControls)
buildShell()
