'use client'
// BounceQuill · MIT · OpenMotion contributors
import React, { useEffect, useRef } from 'react'

export default function DragSwitch({ onValueChange } = {}) {
  const host = useRef(null)
  useEffect(() => {
    const instance = mount(host.current, toggle, {
  "speed": 1,
  "bounce": 40,
  "damping": 19,
  "color": "#ff6845",
  "reduce": false,
  "language": "en"
}, {
  "toggle.name": "Notifications",
  "toggle.on": "Notifications on",
  "toggle.off": "Notifications off"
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

function toggle({ $, label, render, on, change, drag, spring }) {
  render(`
    .om{width:min(74%,214px);container-type:inline-size}
    button{position:relative;isolation:isolate;width:100%;aspect-ratio:2;display:block;touch-action:pan-y pinch-zoom;
      background:#b6bacb;border-radius:100px;cursor:grab;user-select:none;
      box-shadow:inset 0 4px 12px #24284a29,inset 0 -2px 3px #ffffff70,0 2px 1px white}
    button:active{cursor:grabbing}
    i{position:absolute;inset:0;border-radius:inherit;background:var(--ink);z-index:-1;
      box-shadow:inset 0 4px 12px #24284a29,inset 0 -2px 3px #ffffff70}
    .knob{position:absolute;top:8%;left:4%;height:84%;aspect-ratio:1;display:grid;place-items:center;
      border-radius:50%;background:linear-gradient(white,#f5f6fb);box-shadow:0 5px 10px #292c463d,0 1px 3px #292c4630,
      inset 0 0 0 2px white;will-change:transform}
    .knob svg{width:48%;height:48%}
    path{stroke-linecap:round;stroke-width:3;fill:none;stroke-linejoin:round}
    strong{color:var(--om-label,#333446);display:block;text-align:center;font-weight:550;font-size:16px;margin-top:25px}
  `, `<button type="button" role="switch" aria-checked="false" aria-label="${label('toggle.name')}">
    <i></i><span class="knob"><svg viewBox="0 0 24 24">
      <path class="off" d="M7 7l10 10M7 17 17 7" stroke="#979aad"/>
      <path class="on" d="m5 12 5 5 9-10" stroke="var(--ink)"/>
    </svg></span></button><strong></strong>`)
  const button = $('button')
  let enabled = false, origin
  const knob = spring(0, t => {
    $('.knob').style.transform = `translateX(${Math.max(-.06,Math.min(1.06,t)) * 50}cqw) rotate(${(t - 1) * 90}deg)`
    $('i').style.opacity = t
    $('.on').style.opacity = 2 * t - .5
    $('.off').style.opacity = 1.5 - 2 * t
  })
  function set(value) {
    const changed = enabled !== value
    enabled = value
    button.setAttribute('aria-checked', enabled)
    $('strong').textContent = enabled ? label('toggle.on') : label('toggle.off')
    knob.to(Number(enabled))
    if (changed) change(value)
  }
  const flip = () => set(!enabled)
  drag(button, {
    start() { origin = knob.read() },
    move(dx) { knob.set(Math.max(0, Math.min(1, origin + 2 * dx / button.offsetWidth))) },
    end(dx, canceled) { set(canceled ? enabled : knob.read() >= .5) },
    click: flip
  })
  on(button, 'keydown', event => {
    if (['ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault()
      set(event.key === 'ArrowRight')
    }
  })
  set(false)
  return flip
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
