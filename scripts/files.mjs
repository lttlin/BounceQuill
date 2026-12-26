import { readFile, realpath } from 'node:fs/promises'
import { resolve } from 'node:path'
import catalog from '../src/catalog.json' with { type: 'json' }

function identifier(value) {
  if (typeof value !== 'string' || !/^[A-Za-z][A-Za-z0-9_-]*$/.test(value)) {
    throw Error('Invalid catalog identifier')
  }
  return value
}

const extensions = { html: 'html', vue: 'vue', react: 'jsx' }
export function exampleFile(name, format) {
  if (!Object.hasOwn(extensions, format)) throw Error('Unknown format')
  return 'examples/' + identifier(name) + '.' + extensions[format]
}

// Keep the preview server and the production copy step on the same explicit list.
export const assets = new Set([
  'index.html', 'LICENSE', 'docs/AI.md', 'docs/workbench.png',
  'src/app.js', 'src/artwork.js', 'src/catalog.json', 'src/curve.js', 'src/i18n.js', 'src/icons.js',
  'src/library.js', 'src/mark.svg', 'src/preset.js', 'src/runtime.js', 'src/style.css',
  'src/saved-presets.js', 'src/preset-dialog.js',
  ...catalog.controls.language.enum.map(lang => 'src/locales/' + identifier(lang) + '.json'),
  ...catalog.components.map(item => 'src/effects/' + identifier(item.id) + '.js'),
])
const examples = new Set(catalog.components.flatMap(({ name }) =>
  catalog.formats.map(format => exampleFile(name, format))))

export async function readAsset(root, file, built = false) {
  if (!assets.has(file) && !(built && examples.has(file))) throw Error('Unknown asset')
  const base = await realpath(root)
  const target = resolve(base, file)
  if (await realpath(target) !== target) throw Error('Linked assets are not published')
  return readFile(target)
}
