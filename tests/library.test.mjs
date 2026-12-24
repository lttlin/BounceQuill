import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { catalog, settings, generate, response } from '../src/library.js'
import { dictionaries, translate, languageFor, languages, labelsFor } from '../src/i18n.js'

test('preference list order, saved choices and fallback', () => {
  for (const [list, wanted] of [
    [['fr-CA','zh-HK','en-US'], 'zh-Hant'], [['ZH-mo'], 'zh-Hant'],
    [['zh-TW'], 'zh-Hant'], [['zh-Hant-CN'], 'zh-Hant'], [['zh-Hans-TW'], 'zh-Hans'],
    [['zh-CN'], 'zh-Hans'], [['zh_SG'], 'zh-Hans'], [['zh'], 'zh-Hans'],
    [['en-CA','ja'], 'en'], [['pt','es-419'], 'es'], [['ko-KR'], 'ko'], [['ja-JP'], 'ja'],
    [['xx','ar'], 'en'], [[], 'en']
  ]) assert.equal(languageFor(null, list), wanted)
  assert.equal(languageFor('es', ['en']), 'es')
  assert.equal(languageFor('broken', ['ja']), 'ja')
  assert.equal(translate('fr', 'preview'), 'Preview')
  const { es } = dictionaries
  const prior = es.preview
  try {
    delete es.preview
    assert.equal(translate('es', 'preview'), 'Preview')
  } finally { es.preview = prior }
})

test('six complete locale files, with matching placeholders and catalog labels', () => {
  assert.equal(languages.length, 6)
  assert.deepEqual(languages, catalog.controls.language.enum)
  const keys = Object.keys(dictionaries.en).sort()
  const placeholders = text => text.match(/\{\w+\}/g) || []
  for (const lang of languages) {
    const strings = dictionaries[lang]
    assert.deepEqual(Object.keys(strings).sort(), keys)
    for (const key of keys) {
      assert.ok(strings[key].trim(), lang + '.' + key)
      assert.deepEqual(placeholders(strings[key]), placeholders(dictionaries.en[key]))
    }
    for (const { id, title, description, hint } of catalog.components) {
      assert.ok(strings[title] && strings[description] && strings[hint])
      const effect = readFileSync('src/effects/' + id + '.js', 'utf8')
      const used = [...effect.matchAll(/label\('([^']+)'\)/g)].map(match => match[1])
      assert.deepEqual([...new Set(used)].sort(), Object.keys(labelsFor(lang, id)).sort())
    }
  }
})

test('spring stays finite at parameter limits and settles on target', () => {
  for (const bounce of [0, 40, 100]) for (const damping of [12, 19, 23]) {
    assert.equal(response(0, { bounce, damping }), 0)
    for (let i = 0; i <= 100; i++) {
      const x = response(i / 100, { bounce, damping })
      assert.ok(x >= 0 && x < 1.5)
    }
    assert.ok(Math.abs(response(2, { bounce, damping }) - 1) < .0001)
  }
})

test('export accepts only known IDs, formats, locales and bounded options', () => {
  for (const override of [{ speed: -1 }, { speed: NaN }, { damping: 24 }, { bounce: 101 },
    { color: '</script>' }, { language: 'xx' }, { reduce: 1 }, { data: 'extra' }]) {
    assert.throws(() => generate('swipe','html', override), RangeError)
  }
  assert.throws(() => generate('toString','html'), RangeError)
  assert.throws(() => generate('expand','jsx'), RangeError)
  assert.deepEqual(settings(), catalog.defaults)
})

test('exports contain only the chosen translations and deterministic options', () => {
  for (const language of languages) for (const { id } of catalog.components) {
    for (const format of catalog.formats) {
      const options = { language, speed: 1.25, color: '#b4c318', reduce: true }
      const code = generate(id, format, options)
      assert.equal(code, generate(id, format, options))
      for (const value of Object.values(labelsFor(language, id))) assert.ok(code.includes(value))
      for (const value of Object.values(options)) assert.ok(code.includes(JSON.stringify(value)))
      assert.ok(!code.includes('from ./'))
      assert.ok(!code.includes('https://'))
    }
  }
})

test('standalone examples retain the license', () => {
  const license = readFileSync('LICENSE', 'utf8').trim()
  for (const format of catalog.formats) assert.ok(generate('toggle', format).includes(license))
})
