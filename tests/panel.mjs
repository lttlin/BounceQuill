import assert from 'node:assert/strict'
import { translate } from '../src/i18n.js'
import { catalog, generate } from '../src/library.js'
import { presetCode } from '../src/preset.js'

// Each generated file starts closed. The matrix clicks once before this check.
export async function checkPanel(page, language) {
  const trigger = page.getByRole('button', { name: translate(language, 'panel.title') })
  const panel = page.getByRole('region', { name: translate(language, 'panel.title') })
  assert.equal(await trigger.getAttribute('aria-expanded'), 'true')
  assert.equal(await trigger.getAttribute('aria-controls'), await panel.getAttribute('id'))
  assert.equal(await panel.getAttribute('aria-labelledby'), await trigger.getAttribute('id'))
  const notes = panel.locator('summary')
  assert.equal(await notes.innerText(), translate(language, 'panel.notes'))
  await page.keyboard.press('Tab')
  assert.ok(await notes.evaluate(el => el.matches(':focus')))
  await page.keyboard.press('Enter')
  assert.equal(await panel.locator('p').innerText(), translate(language, 'panel.note'))
  await page.keyboard.press('Escape')
  assert.ok(await trigger.evaluate(el => el.matches(':focus')))
  assert.equal(await trigger.getAttribute('aria-expanded'), 'false')
  assert.equal(await panel.count(), 0)
  assert.ok(await page.locator('#route').evaluate(el => el.hidden && el.inert))
  await trigger.press('Space')
  assert.ok(await panel.locator('details[open] p').isVisible())
  await trigger.press('Enter')
  assert.ok(await page.locator('#route').isHidden())
}

export async function panelMotion(page, url) {
  const options = { speed: 1.5, bounce: 80, damping: 15, color: '#7658eb', reduce: false }
  const preset = presetCode('panel', options)
  await page.goto(url + '/' + preset)
  const trigger = page.locator('#trigger')
  const region = page.locator('#route')
  const content = region.locator('.content')
  const notes = region.locator('summary')
  const fits = async () => {
    await page.waitForFunction(() => {
      const box = document.querySelector('#motion').shadowRoot.querySelector('#route')
      return box.style.height === 'auto' && !box.hidden
    })
    assert.equal((await region.boundingBox()).height, (await content.boundingBox()).height)
    assert.ok(await region.evaluate(el => el.scrollHeight <= el.clientHeight))
  }
  const moving = () => page.waitForFunction(() => {
    const box = document.querySelector('#motion').shadowRoot.querySelector('#route')
    return box.style.height.endsWith('px') && box.offsetHeight > 0
  })
  const values = () => page.evaluate(() => window.panelEvents)
  assert.equal(await page.locator('#count').innerText(), String(catalog.components.length))
  assert.equal(await page.locator('h1').innerText(), 'Spring Panel')
  assert.equal(await page.inputValue('#color'), options.color)
  await page.fill('#search', 'accordion')
  assert.equal(await page.locator('#list a').getAttribute('href'), '#panel')
  await page.fill('#search', '')
  await page.click('#choose')
  await page.click('#share')
  assert.equal(await page.inputValue('#preset-value'), preset)
  await page.click('#close')
  await page.click('#code')
  for (const format of catalog.formats) {
    await page.click('[data-format=' + format + ']')
    assert.equal(await page.locator('code').textContent(), generate('panel', format, options))
  }
  await page.click('#preview')
  await page.evaluate(() => {
    window.panelEvents = []
    document.addEventListener('openmotion:change', e => window.panelEvents.push(e.detail.value))
  })
  assert.ok(await region.evaluate(el => el.hidden && el.inert))
  await trigger.click()
  await moving()
  // Reverse twice mid-flight. The region must be inert as soon as closing starts.
  await trigger.evaluate(el => el.click())
  assert.ok(await region.evaluate(el => el.inert))
  await trigger.press('Space')
  await moving()
  await page.keyboard.press('Tab')
  assert.ok(await notes.evaluate(el => el.matches(':focus') &&
    el.getBoundingClientRect().bottom <= el.closest('[role=region]').getBoundingClientRect().bottom))
  await fits()

  const initial = (await region.boundingBox()).height
  await notes.press('Enter')
  await moving()
  await fits()
  assert.ok((await region.boundingBox()).height > initial)
  // Synthetic content changes during a resize, followed by reflow to a narrow width.
  await content.evaluate(el => {
    const extra = document.createElement('p')
    extra.textContent = 'Lakeside loop · '.repeat(30)
    el.append(extra)
  })
  await moving()
  await page.setViewportSize({ width: 360, height: 810 })
  await fits()
  assert.ok((await region.boundingBox()).height > initial * 2)
  await content.evaluate(el => el.lastElementChild.remove())
  await moving()
  await fits()
  assert.deepEqual(await values(), [true, false, true])

  await page.keyboard.press('Escape')
  assert.ok(await trigger.evaluate(el => el.matches(':focus')))
  await region.waitFor({ state:'hidden' })
  await trigger.press('Tab')
  assert.ok(await notes.evaluate(el => !el.matches(':focus')))
  await page.click('#replay')
  await moving()
  await page.emulateMedia({ reducedMotion:'reduce' })
  await fits()
  await page.click('#replay')
  assert.ok(await region.evaluate(el => el.hidden && el.inert))
  assert.deepEqual(await values(), [true, false, true, false, true, false])

  await page.emulateMedia({ reducedMotion:'no-preference' })
  await page.locator('#reduce:enabled').waitFor()
  await trigger.evaluate(el => {
    for (let i = 0; i < 9; i++) el.click()
  })
  await fits()
  assert.deepEqual((await values()).slice(6), [true, false, true, false, true, false, true, false, true])
  await notes.press('Space')
  await moving()
  await page.goto(url + '/#toggle')
  await page.locator('button[role=switch]').waitFor()
  assert.equal(await region.count(), 0)
  console.log('Panel preset, interrupted springs, dynamic height, keyboard, focus and replay passed')
}
