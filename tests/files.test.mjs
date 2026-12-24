import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { assets, exampleFile, readAsset } from '../scripts/files.mjs'
import { serve } from '../scripts/serve.mjs'

test('every listed workbench asset is present and readable', async () => {
  for (const file of assets) assert.ok((await readAsset('.', file)).length, file)
})

test('generated example paths use catalog names and supported formats only', () => {
  assert.equal(exampleFile('DragSwitch', 'react'), 'examples/DragSwitch.jsx')
  for (const name of ['.', 'draft.md', 'extra/file', 'extra\\file', '']) {
    assert.throws(() => exampleFile(name, 'html'), /Invalid catalog identifier/)
  }
  assert.throws(() => exampleFile('DragSwitch', 'other'), /Unknown format/)
})

test('local notes and arbitrary example files stay outside the published set', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'om-files-'))
  t.after(() => rm(dir, { force: true, recursive: true }))
  await mkdir(join(dir, 'docs'))
  await mkdir(join(dir, 'examples'))
  await writeFile(join(dir, 'docs', 'draft.md'), 'test note')
  await writeFile(join(dir, 'examples', 'extra.html'), 'test example')
  await assert.rejects(readAsset(dir, 'docs/draft.md'))
  await assert.rejects(readAsset(dir, 'examples/extra.html', true))
  await t.test('a listed path cannot point at a private note', async sub => {
    try {
      await symlink('draft.md', join(dir, 'docs', 'AI.md'))
    } catch (err) {
      if (err.code === 'EPERM') return sub.skip('Creating symlinks requires permission')
      throw err
    }
    await assert.rejects(readAsset(dir, 'docs/AI.md'), /Linked assets/)
  })
})

test('the local preview serves the app but not unlisted resources', async t => {
  const server = await serve('.', 0)
  t.after(() => server.close())
  const origin = 'http://127.0.0.1:' + server.address().port
  for (const path of ['/', '/src/catalog.json', '/src/preset.js', '/docs/AI.md']) {
    const res = await fetch(origin + path)
    assert.equal(res.status, 200)
    assert.ok((await res.text()).length)
  }
  for (const path of ['/docs/draft.md', '/src/local-data.json', '/examples/extra.html']) {
    const res = await fetch(origin + path)
    assert.equal(res.status, 404)
    await res.text()
  }
})
