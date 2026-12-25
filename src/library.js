import { labelsFor } from './i18n.js'
import catalog from './catalog.json' with { type: 'json' }
import { mount, response, springRates } from './runtime.js'
import { artwork } from './artwork.js'
import { swipe } from './effects/swipe.js'
import { expand } from './effects/expand.js'
import { toggle } from './effects/toggle.js'
import { confirmAction } from './effects/confirm.js'
import { layout } from './effects/layout.js'
import { panel } from './effects/panel.js'

export { catalog, response }
const effects = { swipe, expand, toggle, confirm: confirmAction, layout, panel }

function definition(id) {
  const entry = catalog.components.find(item => item.id === id)
  if (!entry) throw new RangeError('Unknown component')
  return { ...entry, effect: effects[id], scenery: ['swipe', 'expand'].includes(id) }
}

export function settings(overrides = {}) {
  const options = { ...catalog.defaults }
  for (const [key, value] of Object.entries(overrides)) {
    const rule = catalog.controls[key]
    if (!Object.hasOwn(options, key)) throw new RangeError('Unknown option')
    if (typeof value !== typeof options[key] ||
      (typeof value === 'number' && !(value >= rule.min && value <= rule.max)) ||
      (rule.enum && !rule.enum.includes(value)) ||
      (key === 'color' && !/^#[a-f0-9]{6}$/i.test(value))) {
      throw new RangeError(`Invalid ${key}`)
    }
    options[key] = value
  }
  return options
}

export function createMotion(host, id, overrides) {
  const { effect, scenery } = definition(id)
  const options = settings(overrides)
  const instance = mount(host, effect, options, labelsFor(options.language, id), scenery ? artwork : undefined)
  return {
    destroy: instance.destroy,
    replay: instance.replay,
    configure(changes) {
      if ('language' in changes && changes.language !== options.language) {
        throw new RangeError('Remount to change language')
      }
      instance.configure(settings({ ...options, ...changes }))
    }
  }
}

// Keep these modules as unminified ESM. Every function below is self-contained.
export function generate(id, format, overrides) {
  const { name, effect, scenery } = definition(id)
  const config = settings(overrides)
  const options = JSON.stringify(config, null, 2)
  const words = JSON.stringify(labelsFor(config.language, id), null, 2)
  const source = [effect, springRates, response, mount, ...(scenery ? [artwork] : [])].join('\n\n')
  const setup = `${effect.name}, ${options}, ${words}${scenery ? ', artwork' : ''}`
  const credit = 'BounceQuill · MIT · OpenMotion contributors'
  const notice = `/*
MIT License

Copyright (c) 2026 OpenMotion contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/`
  if (format === 'html') return `<!doctype html>
<html lang="${config.language}">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${name}</title>
<body style="margin:0;display:grid;place-items:center;min-height:100svh;overflow-x:clip">
<div data-om-preview></div>
<script>
// ${credit}
{
const host = document.currentScript.previousElementSibling
${source}

mount(host, ${setup})
}
${notice}
</script>
</body>
</html>
`
  if (format === 'react') return `'use client'
// ${credit}
import React, { useEffect, useRef } from 'react'

export default function ${name}({ onValueChange } = {}) {
  const host = useRef(null)
  useEffect(() => {
    const instance = mount(host.current, ${setup})
    return instance.destroy
  }, [])
  useEffect(() => {
    if (!onValueChange) return
    const node = host.current
    const notify = event => onValueChange(event.detail.value)
    node.addEventListener('openmotion:change', notify)
    return () => node.removeEventListener('openmotion:change', notify)
  }, [onValueChange])
  return <div ref={host} />
}

${source}

${notice}
`
  if (format === 'vue') return `<template>
  <div ref="host"></div>
</template>

<script setup>
// ${credit}
import { onMounted, onBeforeUnmount, ref } from 'vue'

const host = ref(null)
const emit = defineEmits(['value-change'])
const notify = event => emit('value-change', event.detail.value)
let instance
onMounted(() => {
  instance = mount(host.value, ${setup})
  host.value.addEventListener('openmotion:change', notify)
})
onBeforeUnmount(() => {
  host.value?.removeEventListener('openmotion:change', notify)
  instance?.destroy()
})

${source}

${notice}
</script>
`
  throw new RangeError('Unknown format')
}
