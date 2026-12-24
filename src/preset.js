import { catalog, settings } from './library.js'

// Use a fragment only. Never serialize the current address, browser state or arbitrary fields.
export function presetCode(id, { speed, bounce, damping, color, reduce }) {
  settings({ speed, bounce, damping, color, reduce })
  const code = `#${id}?v=1&speed=${speed}&bounce=${bounce}&damping=${damping}&color=${color.slice(1)}&reduce=${Number(reduce)}`
  if (!readPreset(code)) throw new RangeError('Invalid motion preset')
  return code
}

export function readPreset(code) {
  if (typeof code !== 'string' || code.length > 160) return null
  const match = /^#([a-z]+)\?v=1&speed=(\d(?:\.\d{1,2})?)&bounce=(\d{1,3})&damping=(\d{1,2})&color=([a-fA-F0-9]{6})&reduce=([01])$/.exec(code)
  if (!match) return null
  const [, id, speed, bounce, damping, color, reduce] = match
  if (!catalog.components.some(item => item.id === id)) return null
  const values = { speed: Number(speed), bounce: Number(bounce), damping: Number(damping),
    color: '#' + color.toLowerCase(), reduce: reduce === '1' }
  for (const field of ['speed', 'bounce', 'damping']) {
    const { min, step } = catalog.controls[field]
    const ticks = (values[field] - min) / step
    if (Math.abs(ticks - Math.round(ticks)) > 1e-8) return null
  }
  try {
    settings(values)
    return { id, values }
  } catch {
    return null
  }
}
