import en from './locales/en.json' with { type: 'json' }
import hans from './locales/zh-Hans.json' with { type: 'json' }
import hant from './locales/zh-Hant.json' with { type: 'json' }
import ja from './locales/ja.json' with { type: 'json' }
import ko from './locales/ko.json' with { type: 'json' }
import es from './locales/es.json' with { type: 'json' }

export const dictionaries = { en, 'zh-Hans': hans, 'zh-Hant': hant, ja, ko, es }
export const languages = Object.keys(dictionaries)

export function languageFor(saved, preferences = [], fallback = '') {
  if (languages.includes(saved)) return saved
  for (const preference of [...preferences, fallback]) {
    if (typeof preference !== 'string') continue
    const [code, ...parts] = preference.trim().toLowerCase().replaceAll('_', '-').split('-')
    if (code === 'zh') {
      if (parts.includes('hans')) return 'zh-Hans'
      if (parts.some(p => ['hant', 'tw', 'hk', 'mo'].includes(p))) return 'zh-Hant'
      return 'zh-Hans'
    }
    if (languages.includes(code)) return code
  }
  return 'en'
}

export function translate(language, key) {
  return dictionaries[language]?.[key] || en[key] || key
}

export function labelsFor(language, id) {
  return Object.fromEntries(Object.keys(en).filter(k => k.startsWith(id + '.'))
    .map(k => [k, translate(language, k)]))
}
