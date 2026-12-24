import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { generate } from '../src/library.js'

test('CLI rejects invalid options without quoting input or writing partial output', () => {
  const run = value => spawnSync(process.execPath, ['scripts/export.mjs','toggle','html',value], {encoding:'utf8'})
  for (const input of ['draft-only-example', '{"draft-only-example":1}', 'null', 'false', '[]', '{"speed":-1}']) {
    const result = run(input)
    assert.equal(result.status, 1)
    assert.equal(result.stdout, '')
    assert.match(result.stderr, /Usage:/)
    assert.doesNotMatch(result.stderr, /draft-only|Unexpected token|SyntaxError/)
  }
  const result = run('{"language":"es"}')
  assert.equal(result.status, 0)
  assert.equal(result.stderr, '')
  assert.equal(result.stdout, generate('toggle','html',{language:'es'}))
})

test('SpringPanel CLI emits the same localized source as the workbench in each format', () => {
  const options = { language:'zh-Hant', speed:1.2, bounce:65, damping:15, color:'#7658eb', reduce:true }
  for (const format of ['html', 'react', 'vue']) {
    const result = spawnSync(process.execPath, ['scripts/export.mjs', 'panel', format, JSON.stringify(options)],
      { encoding:'utf8' })
    assert.equal(result.status, 0)
    assert.equal(result.stderr, '')
    assert.equal(result.stdout, generate('panel', format, options))
    assert.match(result.stdout, /環湖步道/)
    assert.doesNotMatch(result.stdout, /Lakeside loop/)
  }
})
