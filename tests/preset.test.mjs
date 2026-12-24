import { test } from 'node:test'
import assert from 'node:assert/strict'
import { catalog } from '../src/library.js'
import { presetCode, readPreset } from '../src/preset.js'

test('only control values round trip, independently of page and language', () => {
  for (const { id } of catalog.components) {
    for (let i = 5; i <= 40; i++) {
      const values = { speed: i / 20, bounce: i % 2 ? 100 : 0, damping: i % 2 ? 12 : 23,
        color: '#badec0', reduce: i % 2 === 0 }
      const code = presetCode(id, { ...values, language: 'ja', address: 'example.org', other: 'ignore' })
      assert.equal(code.startsWith('#' + id + '?v=1&'), true)
      assert.doesNotMatch(code, /language|example|ignore|address/)
      assert.deepEqual(readPreset(code), { id, values })
    }
  }
})

test('reject incomplete, duplicate, unknown, off-grid and oversized preset values', () => {
  const code = presetCode('toggle', catalog.defaults)
  for (const bad of [
    null, '', '#toggle', 'https://example.org/' + code, code.repeat(5), code + '&speed=1',
    code + '&language=es', code.replace('toggle', 'other'), code.replace('v=1','v=2'),
    code.replace('speed=1','speed=1.03'), code.replace('speed=1','speed=3'),
    code.replace('bounce=40','bounce=101'), code.replace('damping=19','damping=8'),
    code.replace('ff6845','red'), code.replace('reduce=0','reduce=2'), code.slice(0, -1),
  ]) assert.equal(readPreset(bad), null)
  assert.throws(() => presetCode('toggle', { ...catalog.defaults, reduce: '0' }), RangeError)
})
