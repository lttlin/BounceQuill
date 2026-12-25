'use client'
// BounceQuill · MIT · OpenMotion contributors
import React, { useEffect, useRef } from 'react'

export default function SpringPanel({ onValueChange } = {}) {
  const host = useRef(null)
  useEffect(() => {
    const instance = mount(host.current, panel, {
  "speed": 1,
  "bounce": 40,
  "damping": 19,
  "color": "#ff6845",
  "reduce": false,
  "language": "en"
}, {
  "panel.title": "Lakeside loop",
  "panel.stats": "4.8 km · 1 h 30 min",
  "panel.start": "Pinewood trailhead",
  "panel.lookout": "Lake lookout",
  "panel.finish": "Old footbridge",
  "panel.notes": "Trail notes",
  "panel.note": "Just past the pines, a short spur leads to a wooden bench overlooking the lake."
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

function panel({ $, root, label, render, on, change, spring, signal }) {
  render(`
    :host([data-om-preview]){min-height:272px;align-items:start}
    .om{width:min(94%,368px);color-scheme:light;background:white;border-radius:22px;
      box-shadow:0 16px 38px -10px #2a284524,0 2px 6px #2722440a,inset 0 0 0 1px #14163312;
      overflow-wrap:anywhere;container-type:inline-size}
    h3{margin:0;font-size:18px;line-height:1.25;letter-spacing:-.03em}
    #trigger{width:100%;min-height:88px;display:flex;align-items:center;gap:4cqw;padding:5cqw;
      text-align:left;letter-spacing:inherit;border-radius:22px}
    .map{width:19cqw;height:19cqw;flex:none;border-radius:14px;background:color-mix(in srgb,var(--ink) 12%,white)}
    .stats{display:block;margin-top:5px;color:#666977;font-size:13px;letter-spacing:0;font-weight:450}
    .arrow{flex:none;margin-left:auto;border-radius:50%;background:#f3f3f7;width:32px;height:32px;
      padding:7px;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;fill:none}
    #trigger[aria-expanded=true] .arrow,#trigger:hover .arrow{background:color-mix(in srgb,var(--ink) 19%,white)}
    #route{height:0;overflow:clip}
    .content{margin:0 6cqw;padding:12px 0 16px;border-top:1px solid #ececf2;font-size:14px}
    ol{list-style:none;padding:0;margin:0}
    li{display:flex;position:relative;align-items:center;gap:13px;min-height:36px;font-weight:500}
    li:before{content:"";width:7px;height:7px;flex:none;border-radius:50%;background:white;z-index:1;
      border:2px solid color-mix(in srgb,var(--ink) 85%,#242431)}
    li:first-child:before,li:last-child:before{background:var(--ink)}
    li:not(:last-child):after{content:"";position:absolute;top:50%;left:5px;height:100%;border-left:1px dashed #b3b5c1}
    time{margin-left:auto;font:13px ui-monospace,monospace;color:#666977}
    summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:10px;
      min-height:42px;margin-top:10px;padding:9px 13px;border-radius:12px;font-weight:550;
      background:color-mix(in srgb,var(--ink) 9%,#fafafa)}
    summary::-webkit-details-marker{display:none}
    summary svg{margin-left:auto;flex:none}
    details[open] .plus{display:none}
    p{color:#565a69;line-height:1.55;margin:12px 4px 0}
    #trigger:focus-visible,summary:focus-visible{outline:3px solid #4941bf;outline-offset:3px}
  `, `<h3>
    <button id="trigger" type="button" aria-expanded="false" aria-controls="route">
      <svg class="map" aria-hidden="true" viewBox="0 0 72 72">
        <g fill="none" stroke="var(--ink)" stroke-width="1.3" opacity=".3">
          <path d="M-4 52Q17 57 15 35T50 -3M-4 42Q8 46 7 29T30 -4M-4 61Q26 66 24 41T72 -3"/>
          <path d="M36 76Q32 47 55 47T74 21M45 75Q42 56 60 55T76 38M56 75Q53 62 75 62"/>
        </g>
        <path d="M15 51C33 60 52 46 36 38S24 15 54 19" fill="none" stroke="var(--ink)" stroke-width="4"/>
        <g fill="#262735" stroke="white" stroke-width="2">
          <circle cx="15" cy="51" r="5"/><circle cx="54" cy="19" r="5"/>
        </g>
      </svg>
      <span>${label('panel.title')}<span class="stats">${label('panel.stats')}</span></span>
      <svg class="arrow" aria-hidden="true" viewBox="0 0 20 20"><path d="m5 8 5 5 5-5"/></svg>
    </button>
  </h3>
  <div id="route" role="region" aria-labelledby="trigger" hidden inert>
    <div class="content">
      <ol>
        <li>${label('panel.start')}<time>07:30</time></li>
        <li>${label('panel.lookout')}<time>08:10</time></li>
        <li>${label('panel.finish')}<time>09:00</time></li>
      </ol>
      <details>
        <summary>${label('panel.notes')}
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" stroke-linecap="round" stroke-width="1.6">
            <path d="M2 8h12"/><path class="plus" d="M8 2v12"/>
          </svg>
        </summary>
        <p>${label('panel.note')}</p>
      </details>
    </div>
  </div>`)

  const trigger = $('#trigger'), region = $('#route'), content = $('.content')
  const arrow = $('.arrow')
  let open = false, target = 0, visible = 0, ceiling = 0
  const rotation = spring(0, t => { arrow.style.transform = `rotate(${180 * t}deg)` })
  const height = spring(0, px => {
    // Stop at the floor on close. A very elastic spring must not expose the contents again.
    visible = Math.max(0, Math.min(px, open ? ceiling : visible))
    region.style.height = visible + 'px'
  })

  function resize(next) {
    target = next
    ceiling = Math.max(visible, next + 14)
    height.set(visible)
    height.to(next, () => {
      region.hidden = !open
      region.style.height = open ? 'auto' : '0px'
    })
  }

  // Read the unconstrained inner box, never the height we animate. Restore the
  // last painted height before the browser displays a resize of the open panel.
  const observer = new ResizeObserver(() => {
    if (!open || signal.aborted || !content.getClientRects().length) return
    const next = content.offsetHeight
    if (next !== target) resize(next)
  })
  observer.observe(content, { box: 'border-box' })
  signal.addEventListener('abort', () => observer.disconnect(), { once: true })

  function toggle() {
    open = !open
    trigger.setAttribute('aria-expanded', open)
    if (!open && region.contains(root.activeElement)) trigger.focus()
    region.inert = !open
    if (open) region.hidden = false
    resize(open ? content.offsetHeight : 0)
    rotation.to(Number(open))
    change(open)
  }
  // Tabbing straight into the opening panel must reveal the focused control.
  on(region, 'focusin', () => {
    if (open && visible < target) {
      height.set(target)
      region.style.height = 'auto'
    }
  })
  on(trigger, 'click', toggle)
  on($('.om'), 'keydown', event => {
    if (open && event.key === 'Escape' && !event.defaultPrevented) {
      event.preventDefault()
      event.stopPropagation()
      toggle()
    }
  })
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
