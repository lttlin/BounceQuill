import { generate } from '../src/library.js'

const [, , id, format, options = '{}'] = process.argv
const usage = 'Usage: node scripts/export.mjs <id> <html|react|vue> [JSON options]'
try {
  const config = JSON.parse(options)
  if (config === null || typeof config !== 'object' || Array.isArray(config)) throw Error()
  process.stdout.write(generate(id, format, config))
} catch {
  // Native JSON errors can quote part of the input, even in CI logs.
  console.error('Invalid component, format or JSON options. See src/catalog.json.\n' + usage)
  process.exitCode = 1
}
