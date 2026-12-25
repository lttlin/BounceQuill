import { response, springRates } from './runtime.js'

export const curveWindowMs = 940
const duration = curveWindowMs / 1000
const tolerance = .02

// Both traces use the same time window and 54 SVG units per unit of response.
export function curvePath(values) {
  return 'M' + Array.from({ length: 221 }, (_, x) => {
    const y = 85 - response(x / 220 * duration * values.speed, values) * 54
    return (x + 2) + ' ' + y.toFixed(2)
  }).join('L')
}

export function curveMetrics(values) {
  // In model time, extrema occur every π/w. The first peak is the largest.
  const halfPeriod = Math.PI / springRates(values).w
  const end = duration * values.speed
  const deviation = t => response(t, values) - 1
  const overshootPercent = 100 * Math.max(0, deviation(Math.min(halfPeriod, end)))

  // Check beyond the graph too. Once an extremum is inside the band, every
  // later one is smaller. Find the final crossing on the last monotone arc.
  let left = 0, right = halfPeriod
  while (Math.abs(deviation(right)) > tolerance) {
    if (right >= end) return { overshootPercent, settlingMs: null }
    left = right
    right += halfPeriod
  }
  right = Math.min(right, end)
  if (Math.abs(deviation(right)) > tolerance) return { overshootPercent, settlingMs: null }
  for (let i = 0; i < 32; i++) {
    const mid = (left + right) / 2
    if (Math.abs(deviation(mid)) > tolerance) left = mid
    else right = mid
  }
  return { overshootPercent, settlingMs: 1000 * right / values.speed }
}
