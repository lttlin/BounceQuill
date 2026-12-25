import { test } from 'node:test'
import assert from 'node:assert/strict'
import { curveMetrics, curveWindowMs } from '../src/curve.js'
import { catalog, response } from '../src/library.js'

test('speed scales settling time and preserves a peak inside the graph', () => {
  const base = curveMetrics(catalog.defaults)
  const fast = curveMetrics({ ...catalog.defaults, speed: 2 })
  assert.ok(Math.abs(base.overshootPercent - 12.47453) < .00001)
  assert.ok(Math.abs(base.settlingMs - 339.328) < .001)
  assert.equal(fast.overshootPercent, base.overshootPercent)
  assert.equal(fast.settlingMs, base.settlingMs / 2)
  assert.deepEqual(curveMetrics({ ...catalog.defaults, reduce: true, color:'#418afb' }), base)
})

test('distinguish no overshoot, an edge peak and a small positive peak', () => {
  const slow = { speed:.25, bounce:0, damping:23 }
  assert.deepEqual(curveMetrics(slow), { overshootPercent:0, settlingMs:null })
  const tiny = curveMetrics({ ...slow, speed:1 }).overshootPercent
  assert.ok(tiny > 0 && tiny < .01)
  // The spring has just crossed the target. Its first peak is outside the graph.
  const crossing = { speed:.25, bounce:1, damping:15 }
  const edge = response(curveWindowMs / 1000 * crossing.speed, crossing)
  assert.ok(edge > 1 && edge < 1.001)
  assert.equal(curveMetrics(crossing).overshootPercent, (edge - 1) * 100)
  assert.ok(response(.33, crossing) > 1.02)
  assert.equal(curveMetrics(crossing).settlingMs, null)
})

test('classify before rounding and account for rebounds between SVG samples', () => {
  const slow = { speed:.45, bounce:17, damping:19 }
  const full = curveMetrics({ ...slow, speed:1 })
  assert.ok(full.settlingMs / slow.speed > 940 && full.settlingMs / slow.speed < 940.1)
  assert.equal(curveMetrics(slow).settlingMs, null)
  assert.ok(curveMetrics({ ...slow, speed:.5 }).settlingMs < 940)
  const narrow = { speed:2, bounce:63, damping:12 }
  for (const x of [76, 77]) {
    assert.ok(Math.abs(response(x * .94 / 220 * narrow.speed, narrow) - 1) < .02)
  }
  assert.ok(Math.abs(response(.65185, narrow) - 1) > .02)
  assert.ok(curveMetrics(narrow).settlingMs > 651.85 / narrow.speed)
})

test('continuous readings agree with a dense independent sweep of the spring', () => {
  for (const speed of [.25, .55, 1, 1.15, 2]) {
    for (const bounce of [0, 1, 40, 63, 100]) for (const damping of [12, 15, 19, 23]) {
      const values = { speed, bounce, damping }
      const { overshootPercent, settlingMs } = curveMetrics(values)
      let peak = 0, lastOutside = 0
      // Sample every 0.1 ms through the full decay, even on the slowest setting.
      for (let i = 0; i <= 50000; i++) {
        const delta = response(i * speed / 10000, values) - 1
        if (i <= 9400) peak = Math.max(peak, delta)
        if (Math.abs(delta) > .02) lastOutside = i / 10
      }
      assert.ok(Math.abs(overshootPercent - 100 * peak) < .0002, JSON.stringify(values))
      if (lastOutside >= 940) assert.equal(settlingMs, null)
      else assert.ok(settlingMs > lastOutside && settlingMs <= lastOutside + .101, JSON.stringify(values))
    }
  }
})
