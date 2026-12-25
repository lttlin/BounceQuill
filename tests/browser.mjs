import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { build } from 'esbuild'
import { parse, compileScript } from 'vue/compiler-sfc'
import { serve } from '../scripts/serve.mjs'
import { catalog, generate, settings } from '../src/library.js'
import { translate, languages } from '../src/i18n.js'
import { presetCode } from '../src/preset.js'
import { checkPanel, panelMotion } from './panel.mjs'
import { compareCurves, touchCurve } from './curve.mjs'

const browser = await chromium.launch(process.env.OM_BROWSER === 'chromium' ? {} : { channel: 'chrome' })
const server = await serve('dist', 0)
const url = 'http://127.0.0.1:' + server.address().port
const errors = []
const watch = page => {
  page.setDefaultTimeout(5000)
  page.on('pageerror', error => errors.push(error.stack || error.message))
  page.on('console', msg => {
    if (['error','warning'].includes(msg.type())) errors.push(msg.text())
  })
  return page
}
const expected = { swipe: 1, expand: true, toggle: true, confirm: true, layout: 'list', panel: true }
const control = id => id === 'layout' ? '.list' : 'button'

async function compiled(code, format, name) {
  let source = code
  if (format === 'vue') {
    const { descriptor, errors } = parse(code, { filename: name + '.vue' })
    assert.deepEqual(errors, [])
    source = compileScript(descriptor, { id: name, inlineTemplate: true }).content
  }
  const contents = format === 'react'
    ? `import React from 'react'
       import { createRoot } from 'react-dom/client'
       import Example from 'example'
       const root = createRoot(document.getElementById('root'))
       window.renderHandler = handler => root.render(<React.StrictMode><Example onValueChange={handler}/></React.StrictMode>)
       window.renderHandler(v => window.delivered.push(v))
       window.cleanup = () => root.unmount()`
    : `import { createApp } from 'vue'
       import Example from 'example'
       const app = createApp(Example, {onValueChange: v => window.delivered.push(v)})
       app.mount('#root')
       window.cleanup = () => app.unmount()`
  const result = await build({
    stdin: { contents, resolveDir: process.cwd(), loader: 'jsx' },
    bundle: true, write: false,
    define: {
      __VUE_OPTIONS_API__: 'true',
      __VUE_PROD_DEVTOOLS__: 'false',
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false'
    },
    plugins: [{
      name: 'example',
      setup(builder) {
        builder.onResolve({ filter: /^example$/ }, () => ({ path: 'component', namespace: 'example' }))
        builder.onLoad({ filter: /.*/, namespace: 'example' }, () =>
          ({ contents: source, loader: 'jsx', resolveDir: process.cwd() }))
      }
    }]
  })
  return result.outputFiles[0].text
}

async function exportsMatrix() {
  const p = watch(await browser.newPage({ offline:true, viewport: {width: 375, height: 780} }))
  let count = 0
  for (const language of languages) {
    for (const {id, name} of catalog.components) for (const format of catalog.formats) {
      const code = generate(id, format, { language, color: '#284bca', reduce: true, speed: 1.35 })
      await p.goto('about:blank')
      await p.evaluate(() => { window.delivered = [] })
      if (format === 'html') await p.setContent(code)
      else {
        await p.setContent('<div id="root"></div>')
        await p.addScriptTag({ content: await compiled(code, format, name) })
      }
      const demo = p.locator('.om')
      assert.equal(await demo.getAttribute('lang'), language)
      assert.equal(await demo.evaluate(el => el.style.getPropertyValue('--ink')), '#284bca')
      assert.ok((await demo.boundingBox()).width > 140, format + ' ' + id)
      assert.ok(!(await demo.innerHTML()).includes('undefined'))
      await p.evaluate(() => {
        window.values = []
        document.addEventListener('openmotion:change', e => window.values.push(e.detail.value))
      })
      await demo.locator(control(id)).click()
      assert.deepEqual(await p.evaluate(() => window.values), [expected[id]], [language, format, id].join('/'))
      if (id === 'panel') {
        await checkPanel(p, language)
        assert.deepEqual(await p.evaluate(() => window.values), [true, false, true, false])
      }
      if (format !== 'html') {
        assert.deepEqual(await p.evaluate(() => window.delivered), await p.evaluate(() => window.values))
        if (format === 'react' && id === 'toggle') {
          await p.evaluate(() => {
            window.renderHandler(v => window.delivered.push({next:v}))
            return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
          })
          assert.equal(await demo.locator('button').getAttribute('aria-checked'), 'true')
          await demo.locator('button').press('Space')
          assert.deepEqual(await p.evaluate(() => window.delivered), [true,{next:false}])
        }
        const delivered = await p.evaluate(() => window.delivered)
        await demo.evaluate(el => {
          const host = el.getRootNode().host
          window.cleanup()
          host.dispatchEvent(new CustomEvent('openmotion:change', { detail: { value: 'late' } }))
        })
        assert.equal(await demo.count(), 0)
        assert.deepEqual(await p.evaluate(() => window.delivered), delivered)
      }
      count++
    }
    console.log('Mounted and interacted with %d exports for %s', catalog.components.length * catalog.formats.length, language)
  }
  assert.equal(count, catalog.components.length * catalog.formats.length * languages.length)
  await p.close()
}

async function localeTests() {
  for (const [preferences, wanted] of [
    [['fr-FR','zh-TW','en-US'], 'zh-Hant'], [['zh-HK'],'zh-Hant'], [['zh-Hant'],'zh-Hant'],
    [['zh-CN'],'zh-Hans'], [['zh-Hans'],'zh-Hans'], [['ja-JP'],'ja'], [['ko-KR'],'ko'],
    [['xx','es-AR'],'es'], [['fr','de'],'en'], [['en-GB','es'],'en']
  ]) {
    const p = watch(await browser.newPage({locale: preferences[0]}))
    if (preferences.length > 1) await p.addInitScript(list => {
      Object.defineProperty(navigator, 'languages', { get: () => list })
    }, preferences)
    await p.goto(url)
    assert.equal(await p.locator('html').getAttribute('lang'), wanted)
    assert.equal(await p.locator('h1').innerText(), translate(wanted, 'swipeTitle'))
    assert.equal(await p.inputValue('#language'), 'auto')
    assert.equal(await p.evaluate(() => localStorage.getItem('omLanguage')), null)
    await p.close()
  }
  const p = watch(await browser.newPage({ locale: 'fr-FR', hasTouch: true, isMobile: true, reducedMotion: 'reduce' }))
  await p.goto(url)
  for (const language of languages) {
    await p.selectOption('#language', language)
    await p.reload()
    assert.equal(await p.locator('html').getAttribute('lang'), language)
    assert.equal(await p.locator('#search').getAttribute('aria-label'), translate(language, 'search'))
    assert.equal(await p.locator('.deck').getAttribute('aria-label'), translate(language, 'swipe.sierra') + ', ' + translate(language,'swipe.ca') + ' · 01 / 03')
    for (const width of [320, 390]) {
      await p.setViewportSize({width, height: 780})
      await touchCurve(p, language)
      for (const { id, title } of catalog.components) {
        await p.tap('#menu')
        await p.tap('#list a[href="#' + id + '"]')
        await p.locator('#drawer').waitFor({state:'hidden'})
        await p.waitForFunction(text => document.querySelector('h1').innerText === text, translate(language,title))
        assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          [language, width, id].join(' '))
        assert.ok(await p.locator('.toolbar').evaluate(el => el.scrollWidth <= el.clientWidth))
        if (id === 'expand') {
          const copy = await p.locator('.copy').boundingBox()
          const action = await p.locator('.action').boundingBox()
          assert.ok(copy.x + copy.width < action.x && copy.height < 79, language)
        }
        await p.locator('#motion ' + control(id)).tap()
        if (id === 'panel') {
          await p.tap('#motion summary')
          await p.locator('#motion details[open] p').waitFor()
          assert.ok(await p.locator('#route').evaluate(el =>
            el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight), language)
          await p.tap('#trigger')
          assert.ok(await p.locator('#route').isHidden())
        }
      }
      await p.tap('#choose')
      await p.tap('#share')
      assert.equal(await p.locator('#help-title').textContent(), translate(language, 'share'))
      assert.ok(await p.locator('#help').evaluate(el => el.scrollWidth <= el.clientWidth))
      await p.tap('#close')
      await p.goto(url + '/#swipe')
      await p.locator('.deck').waitFor()
    }
    console.log('Locale persisted, touch and narrow layouts passed: ' + language)
  }
  await p.close()
}

async function touchGestures() {
  const page = watch(await browser.newPage({ hasTouch:true, isMobile:true, locale:'en',
    viewport:{width:390,height:844} }))
  const client = await page.context().newCDPSession(page)
  async function swipe(target, distance) {
    const rect = await target.boundingBox()
    const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2
    const send = (type, offset = 0) => client.send('Input.dispatchTouchEvent', {
      type, touchPoints: type === 'touchEnd' ? [] : [{ x:x + offset, y }]
    })
    await send('touchStart')
    for (let n = 1; n <= 5; n++) await send('touchMove', distance * n / 5)
    await send('touchEnd')
  }
  await page.goto(url)
  await swipe(page.locator('.deck'), -110)
  await page.locator('.deck[aria-label^="Dolomites"]').waitFor()
  await page.goto(url + '/#toggle')
  await page.locator('button[role=switch]').waitFor()
  await swipe(page.locator('button[role=switch]'), 100)
  await page.locator('button[aria-checked=true]').waitFor()
  await page.close()
  console.log('Touch swipes on cards and switch passed')
}

async function drag(page, target, delta) {
  const {x, y, width, height} = await target.boundingBox()
  await page.mouse.move(x + width/2, y + height/2)
  await page.mouse.down()
  await page.mouse.move(x + width/2 + delta, y + height/2, { steps: 6 })
  await page.mouse.up()
}

async function sharing() {
  const p = watch(await browser.newPage({ locale:'ja-JP', reducedMotion:'reduce' }))
  await p.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async value => {
      if (window.denyCopy) throw new Error('Denied')
      window.clip = value
    } } })
  })
  const open = async () => { await p.click('#choose'); await p.click('#share') }
  const preset = '#toggle?v=1&speed=1.15&bounce=60&damping=18&color=7658eb&reduce=0'
  await p.goto(url + '/?ref=example#expand')
  await open()
  await p.click('#copy-preset')
  const shared = await p.evaluate(() => window.clip)
  assert.match(shared, /^#expand\?v=1&speed=1&/)
  assert.doesNotMatch(shared, /ref=|example|language|127\.0\.0\.1/)
  await p.fill('#preset-value', preset + '&extra=1')
  await p.click('#apply-preset')
  assert.equal(await p.locator('#preset-value').getAttribute('aria-invalid'), 'true')
  assert.equal(await p.locator('#preset-status').textContent(), translate('ja','badPreset'))
  await p.fill('#preset-value', preset)
  await p.evaluate(() => { window.denyCopy = true })
  await p.click('#copy-preset')
  assert.equal(await p.locator('#preset-status').textContent(), translate('ja', 'presetFallback'))
  assert.equal(await p.locator('#preset-value').evaluate(el => el.selectionEnd - el.selectionStart), preset.length)
  await p.click('#apply-preset')
  await p.waitForFunction(() => document.querySelector('#speed').value === '1.15')
  assert.equal(await p.locator('#color').inputValue(), '#7658eb')
  assert.ok(await p.locator('#reduce').isDisabled())
  assert.ok(await p.locator('#reduce').isChecked())
  assert.equal(await p.locator('html').getAttribute('lang'), 'ja')
  await p.locator('#damping').press('ArrowRight')
  assert.ok(p.url().endsWith(preset.replace('damping=18','damping=19')))
  await p.reload()
  await p.locator('#motion button').waitFor()
  assert.equal(await p.locator('#damping').inputValue(), '19')
  await p.selectOption('#language', 'es')
  await p.click('#code')
  assert.equal(await p.locator('code').textContent(), generate('toggle','html',{
    language:'es', speed:1.15, bounce:60, damping:19, color:'#7658eb', reduce:false
  }))
  await p.selectOption('#language', 'auto')
  assert.equal(await p.locator('html').getAttribute('lang'), 'ja')
  assert.equal(await p.evaluate(() => localStorage.getItem('omLanguage')), null)
  assert.equal(await p.locator('code').textContent(), generate('toggle','html',{
    language:'ja', speed:1.15, bounce:60, damping:19, color:'#7658eb', reduce:false
  }))
  await p.close()
  console.log('Preset export, validation, clipboard fallback, reload and local preferences passed')
}

async function exportNavigation() {
  const p = watch(await browser.newPage({ locale:'en-US', reducedMotion:'no-preference' }))
  const options = settings({ speed:1.15, bounce:66, damping:14, color:'#7658eb' })
  const panel = presetCode('panel', options)
  const focused = selector => p.locator(selector).evaluate(el => el.matches(':focus'))
  async function navigate(direction, id) {
    await p.evaluate(direction => history[direction](), direction)
    await p.locator('#list a[aria-current][href="#' + id + '"]').waitFor()
    assert.equal(await p.locator('code').textContent(), generate(id, 'react', options))
  }
  await p.goto(url + '/' + panel)
  await p.click('#code')
  await p.click('[data-format=react]')
  await p.locator('#list a[href="#toggle"]').press('Enter')
  await p.locator('#list a[aria-current][href="#toggle"]').waitFor()
  assert.ok(await focused('#list a[aria-current]'), 'activating a link keeps keyboard focus in the list')
  await p.keyboard.press('Tab')
  assert.ok(await focused('#list a[href="#confirm"]'))

  await p.click('#choose')
  await p.keyboard.press('Tab')
  assert.ok(await focused('[data-copy=html]'))
  await navigate('back', 'panel')
  assert.equal(await p.locator('#choose').getAttribute('aria-expanded'), 'false')
  assert.ok(await focused('#choose'))
  await p.keyboard.press('Enter')
  await p.locator('#share').press('Tab')
  assert.ok(await focused('#preview'))
  assert.ok(await p.locator('#options').isHidden())

  await p.click('#choose')
  await p.click('#share')
  assert.equal(await p.inputValue('#preset-value'), panel)
  await navigate('forward', 'toggle')
  assert.ok(await p.locator('#help').isHidden(), 'do not offer the previous component preset')
  assert.ok(await focused('#choose'))
  await p.click('#choose')
  await p.click('#share')
  assert.equal(await p.inputValue('#preset-value'), presetCode('toggle', options))
  await p.keyboard.press('Escape')
  await p.click('#ai')
  await navigate('back', 'panel')
  assert.ok(await p.locator('#help').isHidden(), 'the old export command must not remain visible')
  assert.ok(await focused('#ai'))
  await p.click('#ai')
  assert.match(await p.locator('#help pre').textContent(), /export.mjs panel react .*SpringPanel\.jsx/)
  await p.keyboard.press('Escape')
  await p.click('#preview')
  await p.focus('#trigger')
  await p.evaluate(() => history.forward())
  await p.locator('#motion button[role=switch]').waitFor()
  assert.ok(await focused('#motion button[role=switch]'))
  await p.close()
  console.log('Keyboard focus, export menu, preset and AI command across history passed')
}

async function exportPreferences() {
  const p = watch(await browser.newPage({ locale:'en-US', reducedMotion:'no-preference' }))
  const changeLanguage = lang => p.evaluate(lang => {
    Object.defineProperty(navigator, 'languages', { configurable:true, get: () => [lang] })
    window.dispatchEvent(new Event('languagechange'))
  }, lang)
  const options = settings({ speed:1.15, color:'#7658eb' })
  await p.goto(url + '/' + presetCode('panel', options))
  await p.click('#code')
  await p.click('[data-format=vue]')
  const pre = p.locator('#source pre')
  await pre.focus()
  const selection = await pre.evaluate(el => {
    el.scrollTop = 500
    const node = el.querySelector('code').firstChild
    getSelection().setBaseAndExtent(node, 1250, node, 1340)
    return getSelection().toString()
  })
  await p.emulateMedia({ reducedMotion:'reduce' })
  await p.locator('#reduce:disabled').waitFor()
  assert.equal(await p.evaluate(() => getSelection().toString()), selection)
  assert.equal(await pre.evaluate(el => el.scrollTop), 500)
  await p.locator('#speed').press('ArrowRight')
  options.speed = 1.2
  assert.equal(await pre.evaluate(el => el.scrollTop), 500)
  assert.ok(p.url().endsWith(presetCode('panel', options)))
  assert.equal(await p.locator('code').textContent(), generate('panel','vue',options))

  // A color picker can send live input before it commits a change.
  options.color = '#107452'
  await p.locator('#color').evaluate((el, color) => {
    el.focus()
    el.value = color
    el.dispatchEvent(new Event('input', { bubbles:true }))
  }, options.color)
  await changeLanguage('ko-KR')
  assert.ok(await p.locator('#color').evaluate(el => el.matches(':focus')))
  assert.ok(p.url().endsWith(presetCode('panel', options)))
  assert.equal(await p.locator('code').textContent(), generate('panel','vue',{ ...options, language:'ko' }))
  await p.click('#fullscreen')
  await pre.focus()
  await changeLanguage('zh-HK')
  assert.ok(await p.locator('.stage.expanded').isVisible())
  assert.ok(await pre.evaluate(el => el.matches(':focus')))
  assert.equal(await pre.evaluate(el => el.scrollTop), 500)
  await p.keyboard.press('Escape')
  await p.click('#choose')
  await p.click('#share')
  const draft = presetCode('toggle', { ...options, damping:22 })
  await p.fill('#preset-value', draft)
  await changeLanguage('es-AR')
  assert.ok(await p.locator('#help').isVisible())
  assert.equal(await p.locator('#help-title').innerText(), translate('es','share'))
  assert.equal(await p.inputValue('#preset-value'), draft)
  await p.click('#apply-preset')
  await p.locator('#list a[aria-current][href="#toggle"]').waitFor()
  assert.equal(await p.locator('code').textContent(), generate('toggle','vue',{ ...options, damping:22, language:'es' }))
  await p.click('#ai')
  await changeLanguage('ja-JP')
  assert.ok(await p.locator('#help').isVisible())
  assert.match(await p.locator('#help pre').innerText(), /toggle vue .*"language":"ja".*DragSwitch\.vue/)
  await p.keyboard.press('Escape')
  assert.ok(await p.locator('#ai').evaluate(el => el.matches(':focus')))
  const link = p.locator('#list a[href="#layout"]')
  await link.focus()
  await changeLanguage('zh-CN')
  assert.ok(await link.evaluate(el => el.matches(':focus')))
  await p.click('#preview')
  const toggle = p.locator('#motion button[role=switch]')
  await toggle.focus()
  await changeLanguage('en-US')
  assert.ok(await toggle.evaluate(el => el.matches(':focus')))
  await p.close()
  console.log('Code selection, active settings, fullscreen and preset edits across preference changes passed')
}

async function workbench() {
  const p = watch(await browser.newPage({ locale:'en-US', viewport:{ width: 1366, height: 900 }}))
  // Intercept writes to avoid modifying the developer's clipboard.
  await p.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async s => { window.clip = s } } })
  })
  await p.goto(url)
  const deck = p.locator('.deck')
  await drag(p, deck, -125)
  await p.locator('.deck[aria-label^="Dolomites"]').waitFor()
  await deck.press('ArrowLeft')
  await p.locator('.deck[aria-label^="Sierra"]').waitFor()
  await p.click('#replay')
  await p.locator('.deck[aria-label^="Dolomites"]').waitFor()
  await p.click('#fullscreen')
  await p.keyboard.press('Escape')
  assert.equal(await p.locator('.expanded').count(),0)
  await p.keyboard.press('Control+k')
  assert.ok(await p.locator('#search').evaluate(el => document.activeElement === el))
  await p.fill('#search','toggle')
  assert.equal(await p.locator('#list a').count(), 1)
  await p.press('#search','Enter')
  const toggle = p.locator('button[role=switch]')
  await drag(p, toggle, 100)
  assert.equal(await toggle.getAttribute('aria-checked'), 'true')
  await toggle.press('ArrowLeft')
  assert.equal(await toggle.getAttribute('aria-checked'), 'false')
  await p.fill('#search','')
  await p.click('#list a[href="#expand"]')
  await p.locator('#motion button[aria-expanded]').press('Enter')
  assert.equal(await p.locator('#motion button').getAttribute('aria-expanded'), 'true')
  await p.keyboard.press('Escape')
  assert.equal(await p.locator('#motion button').getAttribute('aria-expanded'), 'false')
  await p.locator('#speed').press('ArrowRight')
  await p.locator('#bounce').press('End')
  await p.locator('#damping').press('Home')
  await p.locator('[data-color="#7658eb"]').click()
  await p.click('#reduce')
  await p.click('#replay')
  assert.equal(await p.locator('#motion button').evaluate(el=>el.offsetHeight),347)
  const changed = settings({ speed:1.05, bounce:100, damping:12, reduce:true, color:'#7658eb' })
  await p.click('#code')
  for (const format of catalog.formats) {
    await p.click('[data-format="' + format + '"]')
    assert.equal(await p.locator('code').textContent(),generate('expand',format,changed))
    await p.click('#copy')
    assert.equal(await p.evaluate(()=>window.clip),generate('expand',format,changed))
  }
  await p.click('#choose')
  await p.click('[data-copy=html]')
  assert.equal(await p.evaluate(()=>window.clip),generate('expand','html',changed))
  const downloading = p.waitForEvent('download')
  await p.click('#download')
  const file = await downloading
  assert.equal(file.suggestedFilename(), 'SharedExpand.html')
  const { readFile } = await import('node:fs/promises')
  assert.equal(await readFile(await file.path(),'utf8'), generate('expand','html',changed))
  await p.click('#reset')
  assert.equal(await p.locator('code').textContent(),generate('expand','html'))
  await p.click('#preview')
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await p.locator('#reduce:disabled').waitFor()
  await p.click('#replay')
  assert.equal(await p.locator('#motion button').evaluate(el=>el.offsetHeight),106)
  await p.click('#guide')
  await p.click('#close')
  await p.click('#ai')
  await p.keyboard.press('Escape')
  await p.close()
  console.log('Workbench controls, copy, gestures, keyboard and reduced motion passed')
}

try {
  await exportNavigation()
  await exportPreferences()
  await workbench()
  await sharing()
  const curvePage = watch(await browser.newPage({ locale:'en-US', reducedMotion:'no-preference' }))
  await compareCurves(curvePage, url)
  await curvePage.close()
  const panelPage = watch(await browser.newPage({ locale:'en-US', reducedMotion:'no-preference' }))
  await panelMotion(panelPage, url)
  await panelPage.close()
  await touchGestures()
  await localeTests()
  await exportsMatrix()
  assert.deepEqual(errors, [])
  console.log('Browser checks passed')
} finally {
  if (errors.length) console.error(errors.slice(0, 3))
  await browser.close()
  server.close()
}
