'use client'
// BounceQuill · MIT · OpenMotion contributors
import React, { useEffect, useRef } from 'react'

export default function LayoutShift({ onValueChange } = {}) {
  const host = useRef(null)
  useEffect(() => {
    const instance = mount(host.current, layout, {
  "speed": 1,
  "bounce": 40,
  "damping": 19,
  "color": "#ff6845",
  "reduce": false,
  "language": "en"
}, {
  "layout.orbit": "Orbit",
  "layout.pulse": "Pulse",
  "layout.bloom": "Bloom",
  "layout.wave": "Wave",
  "layout.grid": "Grid",
  "layout.list": "List"
})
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

function layout({ $, root, label, render, on, change, spring }) {
  const names = [label('layout.orbit'), label('layout.pulse'), label('layout.bloom'), label('layout.wave')]
  const shapes = [
    '<circle cx="20" cy="20" r="13"/><ellipse cx="20" cy="20" rx="20" ry="6" transform="rotate(-36 20 20)"/>',
    '<path d="M0 21h9l6-14 9 26 5-12h11"/>',
    '<path d="M20 20C-1-3 41-3 20 20C43-1 43 41 20 20C41 43-1 43 20 20C-3 41-3-1 20 20Z"/>',
    '<path d="M2 19q8-13 18 0t18 0M2 27q8-13 18 0t18 0"/>'
  ]
  render(`
    .om{width:min(90%,348px);container-type:inline-size}
    .selector{margin:0 auto 18px;display:flex;padding:4px;background:#eaeaf0;border-radius:12px;width:fit-content}
    button{height:36px;padding:0 18px;color:#555768;border-radius:9px;font-weight:500}
    [aria-pressed=true]{background:white;box-shadow:0 2px 4px #1d254815;color:#141627}
    .items{height:88cqw;position:relative}
    .item{position:absolute;background:white;box-shadow:0 4px 12px #2522430c,inset 0 0 0 1px #1416330c;
      border-radius:16px;display:flex;align-items:center;gap:10px;font-weight:600;letter-spacing:-.02em}
    svg{position:absolute;border-radius:12px;padding:2.2cqw;color:white}
    b{font:inherit;position:absolute}
  `, `<div class="selector">
    <button type="button" class="grid">${label('layout.grid')}</button>
    <button type="button" class="list">${label('layout.list')}</button></div>
    <div class="items">${names.map((name, i) => `<div class="item">
      <svg style="background:${['var(--ink)', '#7b62f0', '#eb7ba4', '#2fada1'][i]}" viewBox="0 0 40 40"
        stroke="currentColor" stroke-width="2.5" fill="none" stroke-linejoin="round" aria-hidden="true">${shapes[i]}</svg>
      <b>${name}</b></div>`).join('')}</div>`)
  const items = [...root.querySelectorAll('.item')]
  let list = false
  const morph = spring(0, t => {
    t = Math.max(-.05, Math.min(t, 1.05))
    items.forEach((item, i) => {
      const x = (i % 2) * 52 * (1 - t)
      const y = Math.floor(i / 2) * 46 * (1 - t) + i * 23 * t
      item.style.transform = `translate(${x}cqw,${y}cqw)`
      item.style.width = 48 + t * 52 + 'cqw'
      item.style.height = 42 - t * 23 + 'cqw'
      const icon = item.querySelector('svg')
      icon.style.left = 15 - t * 12 + 'cqw'
      icon.style.top = 7 - t * 3.5 + 'cqw'
      icon.style.width = 18 - t * 6 + 'cqw'
      item.querySelector('b').style.left = 24 - t * 5 + 'cqw'
      item.querySelector('b').style.transform = `translate(${(t - 1) * 50}%, ${(1 - t) * 10}cqw)`
    })
  })
  function show(value) {
    const changed = list !== value
    list = value
    $('.list').setAttribute('aria-pressed', list)
    $('.grid').setAttribute('aria-pressed', !list)
    morph.to(Number(list))
    if (changed) change(list ? 'list' : 'grid')
  }
  on($('.grid'), 'click', () => show(false))
  on($('.list'), 'click', () => show(true))
  show(false)
  return () => show(!list)
}

function springRates(options) {
  const frequency = 12 + options.bounce * 0.13
  const decay = options.damping * 0.5
  return { decay, w: Math.sqrt(frequency ** 2 - decay ** 2) }
}

function response(t, options) {
  const { decay, w } = springRates(options)
  return 1 - Math.exp(-decay * t) * (Math.cos(w * t) + decay / w * Math.sin(w * t))
}

function mount(host, setup, options, labels, artwork) {
  const root = host.shadowRoot || host.attachShadow({ mode: 'open' })
  const media = matchMedia('(prefers-reduced-motion: reduce)')
  const controller = new AbortController()
  const jobs = new Set()
  const reduced = () => options.reduce || media.matches
  const on = (target, event, fn) => target.addEventListener(event, fn, { signal: controller.signal })
  const $ = selector => root.querySelector(selector)
  const label = key => labels[key]
  const change = value => host.dispatchEvent(new CustomEvent('openmotion:change', {
    detail: { value }, bubbles: true, composed: true
  }))

  function render(css, html) {
    root.innerHTML = `<style>
      :host{display:grid;place-items:center;width:100%;min-width:0;line-height:1.35;
        color:#1b1c28;font:15px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
      *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
      button{cursor:pointer;background:none;border:0;color:inherit;font:inherit;padding:0}
      button:focus-visible{outline:3px solid var(--ink);outline-offset:5px}
      svg{display:block;pointer-events:none}
      .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
      ${css}
    </style><div class="om" lang="${options.language}">${html}</div>`
    setColor()
  }

  function setColor() {
    $('.om').style.setProperty('--ink', options.color)
  }

  // Each channel has a single owner. Interruptions pick up the last rendered value.
  function spring(initial, paint) {
    let frame = 0, value = initial, goal = initial, done
    function set(next) {
      cancelAnimationFrame(frame)
      jobs.delete(finish)
      value = next
      paint(value)
    }
    function finish() {
      set(goal)
      done?.()
    }
    function to(target, callback) {
      goal = target
      done = callback
      if (reduced() || goal === value) return finish()
      cancelAnimationFrame(frame)
      const start = value
      let time = 0, last = performance.now()
      function tick(now) {
        time += Math.max(now - last, 0) * options.speed / 1000
        last = now
        if (time * options.damping > 14 || reduced()) return finish()
        value = start + (goal - start) * response(time, options)
        paint(value)
        frame = requestAnimationFrame(tick)
      }
      jobs.add(finish)
      frame = requestAnimationFrame(tick)
    }
    controller.signal.addEventListener('abort', () => cancelAnimationFrame(frame), { once: true })
    return { set, to, read: () => value }
  }

  // Capture keeps drags active outside the button. Native clicks cover taps and keyboards.
  function drag(node, { start, move, end, click }) {
    let active = null, origin, last, moved
    on(node, 'pointerdown', event => {
      if (event.button !== 0 || active !== null || !event.isPrimary || start() === false) return
      active = event.pointerId
      origin = last = event.clientX
      moved = false
      node.setPointerCapture(active)
    })
    on(node, 'pointermove', event => {
      if (active !== event.pointerId) return
      last = event.clientX
      if (Math.abs(last - origin) > 4) moved = true
      if (moved) move(last - origin)
    })
    function release(event) {
      if (active !== event.pointerId) return
      active = null
      if (moved) end(last - origin, event.type !== 'pointerup')
    }
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) on(node, event, release)
    on(node, 'click', event => {
      if (!moved || event.detail === 0) click()
      moved = false
    })
  }

  const replay = setup({ root, $, label, on, change, render, spring, drag, artwork, reduced, signal: controller.signal })
  function settle() {
    if (reduced()) [...jobs].forEach(finish => finish())
  }
  on(media, 'change', settle)
  return {
    replay,
    configure(next) {
      Object.assign(options, next)
      setColor()
      settle()
    },
    destroy() {
      controller.abort()
      jobs.clear()
      root.replaceChildren()
    }
  }
}

/*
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
*/
