import { mkdir, rm, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { assets, exampleFile, readAsset } from './files.mjs'
import { catalog, generate } from '../src/library.js'

await rm('dist', { force: true, recursive: true })
await mkdir('dist/examples', { recursive: true })
for (const file of assets) {
  const data = await readAsset('.', file)
  await mkdir('dist/' + dirname(file), { recursive: true })
  await writeFile('dist/' + file, data)
}
for (const { id, name } of catalog.components) {
  for (const format of catalog.formats) {
    await writeFile('dist/' + exampleFile(name, format), generate(id, format))
  }
}
console.log('Built static workbench and %d examples.', catalog.components.length * catalog.formats.length)
