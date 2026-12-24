import { cp, mkdir, rm, writeFile } from 'node:fs/promises'
import { catalog, generate } from '../src/library.js'

await rm('dist', { force: true, recursive: true })
await mkdir('dist/examples', { recursive: true })
for (const path of ['index.html', 'src', 'docs', 'LICENSE']) {
  await cp(path, 'dist/' + path, { recursive: true })
}
const extensions = { html: 'html', vue: 'vue', react: 'jsx' }
for (const { id, name } of catalog.components) {
  for (const format of catalog.formats) {
    await writeFile(`dist/examples/${name}.${extensions[format]}`, generate(id, format))
  }
}
console.log('Built static workbench and %d examples.', catalog.components.length * catalog.formats.length)
