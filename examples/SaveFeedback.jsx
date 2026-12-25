'use client'
// BounceQuill · MIT · OpenMotion contributors
import React, { useEffect, useRef } from 'react'

export default function SaveFeedback({ onValueChange } = {}) {
  const host = useRef(null)
  useEffect(() => {
    const instance = mount(host.current, confirmAction, {
  "speed": 1,
  "bounce": 40,
  "damping": 19,
  "color": "#ff6845",
  "reduce": false,
  "language": "en"
}, {
  "confirm.save": "Save item",
  "confirm.saved": "Saved"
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

function confirmAction({ $, root, label, render, on, change, spring, reduced }) {
  const save = label('confirm.save')
  render(`
    .om{position:relative}
    button{display:flex;align-items:center;justify-content:center;gap:11px;height:66px;width:202px;border-radius:22px;
      color:white;background:color-mix(in srgb,var(--ink) 14%,#1b1b23);box-shadow:0 8px 21px #29264425, inset 0 1px #ffffff46, inset 0 -2px #0002;
      font-size:19px;font-weight:600;letter-spacing:-.02em}
    button[aria-pressed=true]{background:color-mix(in srgb,var(--ink),black 44%)}
    svg{fill:none;stroke:currentColor;stroke-width:2.2;stroke-linejoin:round;stroke-linecap:round}
    .tick{stroke-dasharray:24}
    i{position:absolute;top:50%;left:50%;width:7px;height:14px;border-radius:4px;pointer-events:none;
      background:var(--ink);opacity:0}
    i:nth-child(even){background:#887afe}
    i:nth-child(3n){background:#ffc247;border-radius:50%;height:8px}
  `, `<button type="button" aria-pressed="false" >
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <path class="mark" d="M6 3h12q1 0 1 1v17l-7-5-7 5V4q0-1 1-1Z"/>
      <path class="tick" d="m4 12 5 5L20 6"/>
    </svg><span>${save}</span></button>${'<i></i>'.repeat(16)}`)
  const button = $('button')
  const sparks = [...root.querySelectorAll('i')]
  let saved = false
  const pop = spring(0, t => {
    button.style.transform = `scale(${1 - Math.sin(t * Math.PI) * .17})`
    $('.mark').style.opacity = 1 - 2 * t
    $('.tick').style.strokeDashoffset = Math.max(0, 24 * (1 - t))
    sparks.forEach((spark, i) => {
      const angle = i * Math.PI / 8, length = (i % 2 ? 1.2 : 1) * t
      const dx = Math.cos(angle) * 133 * length, dy = Math.sin(angle) * 95 * length
      spark.style.transform = `translate(${dx}px,${dy}px) rotate(${i * 22.5 + 90 + t * 150}deg)`
      spark.style.opacity = saved && !reduced() ? Math.max(0, Math.min(1, 6 * (1 - t), 5 * (t - .5))) : 0
    })
  })
  function toggle() {
    saved = !saved
    button.setAttribute('aria-pressed', saved)
    $('span').textContent = saved ? label('confirm.saved') : save
    pop.to(Number(saved))
    change(saved)
  }
  pop.set(0)
  on(button, 'click', toggle)
  return toggle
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
