'use client'
// BounceQuill · MIT · OpenMotion contributors
import React, { useEffect, useRef } from 'react'

export default function SharedExpand({ onValueChange } = {}) {
  const host = useRef(null)
  useEffect(() => {
    const instance = mount(host.current, expand, {
  "speed": 1,
  "bounce": 40,
  "damping": 19,
  "color": "#ff6845",
  "reduce": false,
  "language": "en"
}, {
  "expand.sierra": "Sierra Nevada",
  "expand.trail": "Alpine trail · California",
  "expand.time": "4 hours"
}, artwork)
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

function expand({ $, label, render, on, change, spring, artwork }) {
  const title = label('expand.sierra')
  render(`
    .om{width:min(92%,340px);height:370px;display:grid;place-items:center;container-type:inline-size}
    button{position:relative;width:100%;height:106px;overflow:hidden;text-align:left;background:white;
      box-shadow:0 16px 40px #2a284516,0 2px 6px #2722440a,inset 0 0 0 1px #14163312;border-radius:23px}
    .photo{position:absolute;overflow:hidden;top:12px;left:12px;border-radius:15px}
    .photo svg{position:absolute;inset:0;object-fit:cover}
    .copy{position:absolute;right:calc(10cqw + 21px)}
    b{display:block;letter-spacing:-.04em;line-height:1.28}
    small{display:block;color:#696977;margin-top:4px;font-size:3.9cqw;line-height:1.3}
    .meta{display:flex;position:absolute;bottom:23px;left:22px;gap:4cqw;font-size:4cqw;font-weight:550}
    .action{position:absolute;right:17px;display:grid;place-items:center;background:#f2f2f7;
      width:10cqw;height:10cqw;border-radius:50%;font-size:6cqw}
  `, `<button type="button" aria-expanded="false" aria-labelledby="trail">
    <span class="photo">${artwork('cover')}</span>
    <span class="copy"><b id="trail">${title}</b><small>${label('expand.trail')}</small></span>
    <span class="meta" id="info"><span>↗ 2,180 m</span><span>◷ ${label('expand.time')}</span><span>⌁ 12 km</span></span>
    <span class="action" aria-hidden="true">+</span>
  </button>`)
  const button = $('button')
  const photo = $('.photo'), copy = $('.copy'), action = $('.action')
  let open = false
  const size = spring(0, t => {
    t = Math.max(-.045, Math.min(t, 1.055))
    button.style.height = 106 + t * 241 + 'px'
    photo.style.width = `calc(${82 * (1 - t)}px + ${t} * (100% - 24px))`
    photo.style.height = 82 + 115 * t + 'px'
    copy.style.left = 99 - t * 77 + 'px'
    copy.style.top = 27 + 198 * t + 'px'
    $('b').style.fontSize = 5.4 + t * 2.6 + 'cqw'
    action.style.top = 37 + t * 188 + 'px'
    action.style.transform = `rotate(${45 * t}deg)`
    $('.meta').style.opacity = Math.max(0, t * 5 - 4)
  })
  function toggle() {
    open = !open
    button.setAttribute('aria-expanded', open)
    if (open) button.setAttribute('aria-describedby', 'info')
    else button.removeAttribute('aria-describedby')
    $('.meta').setAttribute('aria-hidden', !open)
    size.to(Number(open))
    change(open)
  }
  size.set(0)
  $('.meta').setAttribute('aria-hidden', 'true')
  on(button, 'click', toggle)
  on(button, 'keydown', event => {
    if (open && event.key === 'Escape') {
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

function artwork(id, variation = 0) {
  let seed = 829 + 41 * variation
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const tint = (other, amount) => `color-mix(in srgb, var(--ink) ${amount}%, ${other})`
  const colors = [
    [tint('#ffb77b', 84), tint('#ffdf94', 16), tint('#e48866', 62), tint('#7e3050', 46), tint('#311c41', 21), '#201828'],
    ['#8a87fb', '#ffc3e5', '#bb9ddd', '#8173c1', '#504997', '#201d48'],
    ['#157f96', '#f2efad', '#6fbdaf', '#328e96', '#0c5469', '#102e43']
  ][variation % 3]
  const [sky, light, ridge, rock, hill, base] = colors
  function peaks(y, amp, offset) {
    let d = `M-10 430`
    for (let x = -10; x <= 335; x += 4) {
      const height = Math.cos(x / 54 + offset) * amp + 8 * Math.sin(x / 17 + offset) + random() * 8
      d += `L${x} ${Math.round(y + height)}`
    }
    return d + 'V430Z'
  }
  function forest(depth, fill, count) {
    let d = ''
    for (let n = 0; n < count; n++) {
      const x = Math.round(328 * random() - 4)
      const y = Math.round(depth + 32 * Math.sin(x / 74 - .8))
      const h = Math.round((12 + random() * 46) * (1 - .63 * Math.sin(x / 100)))
      d += `M${x} ${y - h}l${-Math.ceil(h / 7)} ${h + 6}h${Math.ceil(h / 7) * 2}Z`
    }
    return `<path d="${d}" fill="${fill}"/>`
  }
  const sun = [184, 125, 207][variation % 3]
  return `<svg aria-hidden="true" viewBox="0 0 320 420" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">
    <defs>
      <linearGradient id="${id}-sky" x2="0" y2="1">
        <stop stop-color="${sky}"/><stop offset="1" stop-color="${light}"/>
      </linearGradient>
      <linearGradient id="${id}-shade" x2="0" y2="1">
        <stop stop-color="${base}" stop-opacity="0"/><stop offset="1" stop-color="#101121" stop-opacity=".6"/>
      </linearGradient>
      <filter id="${id}-grain"><feTurbulence type="fractalNoise" baseFrequency=".67" numOctaves="3" stitchTiles="stitch"/></filter>
    </defs>
    <rect width="320" height="260" fill="url(#${id}-sky)"/>
    <circle cx="${sun}" cy="149" r="61" fill="#fff5c6" opacity=".13"/>
    <circle cx="${sun}" cy="149" r="48" fill="#fff8cf"/>
    <g fill="none" stroke="${base}" stroke-linecap="round" stroke-width="1.8" transform="translate(${variation * 30} 0)">
      <path d="M67 114q6 0 9 5 2-7 11-9M91 98q4 0 6 3 2-4 7-5M107 118q3-2 6 1 1-4 5-5"/>
    </g>
    <path d="${peaks(193, 22, 1 + variation)}" fill="${ridge}"/>
    <path d="${peaks(226, 38, 3 + variation)}" fill="${rock}"/>
    <path d="M0 266L320 260V390H0" fill="${light}"/>
    <path d="M0 292L209 308 94 326 280 383H0M320 276L150 280 280 308 169 327 320 357" fill="${rock}"/>
    ${forest(258, hill, 115)}
    <path d="M0 233Q100 273 194 291L0 310M320 232Q257 274 150 282L320 305" fill="${hill}"/>
    ${forest(304, base, 130)}
    <path d="M0 281Q82 326 146 335L98 349Q226 333 320 283V420H0" fill="${base}"/>
    <rect y="260" width="320" height="160" fill="url(#${id}-shade)"/>
    <rect width="320" height="420" filter="url(#${id}-grain)" opacity=".18" style="mix-blend-mode:soft-light"/>
  </svg>`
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
