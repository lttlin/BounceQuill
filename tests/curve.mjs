import assert from 'node:assert/strict'
import { catalog, generate, response, settings } from '../src/library.js'
import { translate } from '../src/i18n.js'
import { presetCode } from '../src/preset.js'

async function readings(p, current, reference) {
  const columns = await p.locator('#curve-metrics tbody td').allTextContents()
  assert.deepEqual(columns, [current[0], reference?.[0] ?? '', current[1], reference?.[1] ?? ''])
  assert.equal(await p.isVisible('#reference-settling'), !!reference)
  assert.equal(await p.isVisible('#reference-overshoot'), !!reference)
}

// Check both axes against the runtime spring, including the samples at either edge.
function checkTrace(path, values) {
  const points = path.slice(1).split('L')
  assert.equal(points.length, 221)
  for (const [i, point] of points.entries()) {
    const [x, y] = point.split(' ').map(Number)
    assert.equal(x, i + 2)
    assert.ok(y > 0 && y < 92)
    const displacement = response(.94 * i / 220 * values.speed, values)
    assert.ok(Math.abs((85 - y) / 54 - displacement) < .0001, 'sample ' + i)
  }
}

export async function compareCurves(p, url) {
  const pinned = { speed:1.15, bounce:66, damping:14 }
  const current = settings({ speed:.25, bounce:100, damping:12, color:'#7658eb', reduce:true })
  const trace = (selector = '#line') => p.getAttribute(selector, 'd')
  const focused = () => p.evaluate(() => document.activeElement.id)
  const selected = id => p.locator('#list a[aria-current][href="#' + id + '"]').waitFor()
  await p.goto(url + '/' + presetCode('toggle', settings(pinned)))
  await p.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { value:{ writeText: async value => { window.clip = value } } })
  })
  const original = await trace()
  checkTrace(original, pinned)
  const baseline = ['32.1%', '467 ms']
  const slow = ['46.0%', '>940 ms']
  const small = ['<0.1%', '223 ms']
  await readings(p, baseline)
  await p.locator('#curve-info').press('Enter')
  assert.equal(await p.locator('#help-title').textContent(), translate('en', 'metrics'))
  await p.keyboard.press('Escape')
  assert.equal(await focused(), 'curve-info')
  const slider = await p.locator('#speed').boundingBox()
  await p.locator('#pin-curve').press('Enter')
  await readings(p, baseline, baseline)
  assert.equal(await focused(), 'speed')
  assert.deepEqual(await p.locator('#speed').boundingBox(), slider)
  assert.equal(await trace('#reference-line'), original)
  assert.ok(await p.isVisible('#curve-match'))
  assert.ok(await p.isDisabled('#restore-curve'))
  assert.equal(await p.getAttribute('#speed', 'aria-describedby'), 'reference-speed')
  assert.equal(await p.locator('#reference-speed span:last-child').innerText(), '1.15×')
  assert.equal(await p.locator('#line').evaluate(el => getComputedStyle(el).strokeDasharray), 'none')
  assert.notEqual(await p.locator('#reference-line').evaluate(el => getComputedStyle(el).strokeDasharray), 'none')

  await p.keyboard.press('Home')
  await p.locator('#bounce').press('End')
  await p.locator('#damping').press('Home')
  checkTrace(await trace(), current)
  await readings(p, slow, baseline)
  assert.ok(await p.isHidden('#curve-match'))
  await p.click('#theme')
  await p.emulateMedia({ forcedColors:'active', colorScheme:'light', reducedMotion:'reduce' })
  await p.locator('#reduce:disabled').waitFor()
  await readings(p, slow, baseline)
  assert.ok(await p.evaluate(() => {
    const line = getComputedStyle(document.querySelector('#reference-line'))
    const key = getComputedStyle(document.querySelector('.reference-key'), '::before')
    return line.stroke === key.borderTopColor && key.borderTopStyle === 'dashed'
  }), 'reference stays visible with a dark theme and light forced colors')
  assert.equal(await trace('#reference-line'), original)
  await p.emulateMedia({ forcedColors:'none', reducedMotion:'no-preference' })
  await p.locator('#reduce:enabled').waitFor()
  await p.click('[data-color="#7658eb"]')
  await p.click('#reduce')
  await p.click('#replay')
  assert.equal(await p.locator('#motion i').evaluate(el => el.style.opacity), '1')
  await p.click('#code')
  for (const format of catalog.formats) {
    await p.click('[data-format="' + format + '"]')
    const expected = generate('toggle', format, current)
    assert.doesNotMatch(expected, /curveMetrics|curve-metrics|curve-info|reference-overshoot|reference-settling/)
    assert.match(expected, /openmotion:change/)
    assert.equal(await p.locator('code').textContent(), expected)
    await p.click('#copy')
    assert.equal(await p.evaluate(() => window.clip), expected)
  }

  await p.click('#choose')
  await p.click('#share')
  assert.equal(await p.inputValue('#preset-value'), presetCode('toggle', current))
  const other = settings({ speed:2, bounce:0, damping:23, color:'#418afb', reduce:true })
  await p.fill('#preset-value', presetCode('panel', other))
  await p.click('#apply-preset')
  await selected('panel')
  checkTrace(await trace(), other)
  await readings(p, small, baseline)
  await p.evaluate(() => history.back())
  await selected('toggle')
  checkTrace(await trace(), current)
  await readings(p, slow, baseline)
  await p.evaluate(() => history.forward())
  await selected('panel')
  await p.selectOption('#language', 'ja')
  await readings(p, small, baseline)
  assert.equal(await trace('#reference-line'), original)
  assert.equal(await p.locator('code').textContent(), generate('panel', 'vue', { ...other, language:'ja' }))
  await p.locator('#restore-curve').press('Space')
  await readings(p, baseline, baseline)
  assert.equal(await focused(), 'restore-curve')
  const restored = { ...other, ...pinned, language:'ja' }
  assert.ok(p.url().endsWith(presetCode('panel', restored)))
  assert.equal(await p.locator('code').textContent(), generate('panel', 'vue', restored))
  assert.equal(await trace(), original)
  await p.click('#reset')
  await p.click('#list a[href="#swipe"]')
  await selected('swipe')
  assert.equal(await trace('#reference-line'), original)
  checkTrace(await trace(), catalog.defaults)

  await p.locator('#clear-curve').press('Enter')
  await readings(p, ['12.5%', '339 ms'])
  assert.equal(await focused(), 'pin-curve')
  assert.equal(await trace('#reference-line'), null)
  assert.equal(await p.getAttribute('#speed', 'aria-describedby'), null)
  checkTrace(await trace(), catalog.defaults)
  await p.keyboard.press('Space')
  checkTrace(await trace('#reference-line'), catalog.defaults)
  await p.reload()
  await readings(p, ['12.5%', '339 ms'])
  assert.ok(await p.isVisible('#pin-curve'))
  assert.equal(await trace('#reference-line'), null)
  console.log('Spring comparison, keyboard, presets, history, restore and current-only exports passed')
}

export async function touchCurve(p, language) {
  const t = key => translate(language, key)
  const base = [language === 'es' ? '12,5\u00a0%' : '12.5%', '339 ms']
  await readings(p, base)
  assert.equal(await p.getAttribute('#curve-metrics', 'aria-label'), t('metrics'))
  await p.tap('#curve-info')
  assert.equal(await p.locator('#help-title').innerText(), t('metrics'))
  assert.ok((await p.locator('#help').textContent()).includes(t('settlingTip')))
  assert.ok(await p.locator('#help').evaluate(el => el.scrollWidth <= el.clientWidth))
  await p.tap('#close')
  assert.equal(await p.locator('#pin-curve').innerText(), t('pinCurve'))
  await p.tap('#pin-curve')
  assert.equal(await p.locator('.reference-key').innerText(), t('referenceCurve'))
  assert.equal(await p.getAttribute('#clear-curve', 'aria-label'), t('clearReference'))
  assert.equal(await p.getAttribute('#restore-curve', 'aria-label'), t('restoreReference'))
  assert.ok(await p.locator('#curve-metrics, #curve-metrics th, #curve-metrics td, .curve-actions, .range').evaluateAll(els =>
    els.every(el => el.scrollWidth <= el.clientWidth)))
  assert.ok(await p.evaluate(() => {
    const box = selector => document.querySelector(selector).getBoundingClientRect()
    const equal = box('#curve-match')
    return box('.current-key').right < equal.left && equal.right < box('.reference-key').left
  }))
  await p.tap('#speed', { position:{ x:8, y:12 } })
  assert.equal(await p.inputValue('#speed'), '0.25')
  await p.tap('#bounce', { position:{ x:8, y:12 } })
  await readings(p, [t('noOvershoot'), '>940 ms'], base)
  assert.equal(await p.getAttribute('#current-settling', 'aria-label'), t('unsettled'))
  await p.tap('#restore-curve')
  await readings(p, base, base)
  assert.equal(await p.getAttribute('#current-settling', 'aria-label'), null)
  assert.equal(await p.inputValue('#speed'), '1')
  await p.tap('#clear-curve')
  await readings(p, base)
  assert.equal(await p.locator('#curve-status').textContent(), t('curveCleared'))
}
