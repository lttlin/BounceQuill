import { generate } from '../src/library.js'

const [, , id, format, options = '{}'] = process.argv
try {
  process.stdout.write(generate(id, format, JSON.parse(options)))
} catch (error) {
  console.error(error.message, '\nUsage: node scripts/export.mjs <id> <html|react|vue> [JSON options]')
  process.exitCode = 1
}
