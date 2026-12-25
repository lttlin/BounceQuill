'use client'
// BounceQuill · MIT · OpenMotion contributors
import React, { useEffect, useRef } from 'react'

export default function SwipeStack({ onValueChange } = {}) {
  const host = useRef(null)
  useEffect(() => {
    const instance = mount(host.current, swipe, {
  "speed": 1,
  "bounce": 40,
  "damping": 19,
  "color": "#ff6845",
  "reduce": false,
  "language": "en"
}, {
  "swipe.sierra": "Sierra Nevada",
  "swipe.ca": "California, USA",
  "swipe.dolomites": "Dolomites",
  "swipe.it": "Trentino, Italy",
  "swipe.lake": "Moraine Lake",
  "swipe.alberta": "Alberta, Canada",
  "swipe.tips": "Swipe, click or use left and right arrows"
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

function swipe({ $, root, label, render, on, change, drag, spring, reduced, artwork }) {
  const places = [
    [label('swipe.sierra'), label('swipe.ca')],
    [label('swipe.dolomites'), label('swipe.it')],
    [label('swipe.lake'), label('swipe.alberta')]
  ]
  render(`
    .om{width: min(59%, 282px);position:relative;padding:10px 0 0}
    .stack{position:relative;width:100%;aspect-ratio:16/21;isolation:isolate;user-select:none;-webkit-user-select:none}
    .deck{position:absolute;inset:0;z-index:4;width:100%;height:100%;touch-action:pan-y pinch-zoom;
      cursor:grab;border-radius:22px}
    .deck:active{cursor:grabbing}
    .card{position:absolute;inset:0;overflow:hidden;border-radius:7.5% / 5.7%;
      box-shadow:0 18px 30px -10px #211b4536,0 3px 9px #25144717;
      text-align:left;color:white;background:var(--ink);pointer-events:none;container-type:inline-size}
    .card>svg{position:absolute;inset:0}
    .compass{position:absolute;top:7%;left:8%;width:10%;height:auto}
    .number{text-shadow:0 1px 4px #12112755;position:absolute;right:8%;top:8%;font:600 4.3cqw ui-monospace,monospace;letter-spacing:.06em}
    .title{text-shadow:0 2px 6px #13122640;position:absolute;left:8%;bottom:7%;font-size:10cqw;letter-spacing:-.045em;font-weight:650}
    .location{display:flex;align-items:center;gap:1.8cqw;font-size:4.6cqw;letter-spacing:0;font-weight:450;
      opacity:.86;margin-top:.9cqw}
    .pager{display:flex;justify-content:center;gap:6px;position:relative;margin:36px auto 0}
    .pager i{height:6px;width:6px;border-radius:5px;background:#cbcbd5}
    .pager i.active{background:var(--ink);width:21px}
  `, `<div class="stack">
      ${places.map(([title, location], index) => `<span class="card" aria-hidden="true">
        ${artwork('deck' + index, index)}
        <span class="compass"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6">
          <circle cx="16" cy="16" r="14"/><path d="m16 6 8 17-8-4-8 4z" fill="currentColor" stroke="none" transform="rotate(32 16 16)"/>
        </svg></span>
        <span class="number">0${index + 1} / 03</span>
        <span class="title">${title}<span class="location">
          <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>
          </svg>${location}</span></span>
      </span>`).join('')}
      <button type="button" class="deck" aria-describedby="tips"></button>
    </div>
    <span id="tips" class="sr">${label('swipe.tips')}</span>
    <span class="sr" aria-live="polite"></span>
    <div class="pager" aria-hidden="true"><i></i><i></i><i></i></div>`)

  const deck = $('.deck')
  const cards = [...root.querySelectorAll('.card')]
  const dots = root.querySelectorAll('i')
  let index = 0, busy = false, width
  function paint(node, x, rotation, scale, z) {
    node.style.zIndex = z
    node.querySelector('.title').style.opacity = Math.max(0, (scale - .91) / .09)
    node.style.transform = `translate3d(${x}%,0,0) rotate(${rotation}deg) scale(${scale})`
  }
  const slide = spring(0, x => {
    const mix = Math.min(1, Math.abs(x))
    const side = x < 0 ? 1 : -1
    const next = (index + side + 3) % 3
    const rear = (index - side + 3) % 3
    paint(cards[next], side * 23 * (1 - mix), side * 10 * (1 - mix), .91 + .09 * mix, 2)
    paint(cards[rear], -side * 23 * (1 - 2 * mix), -side * 10 * (1 - 2 * mix), .91, 1)
    // Halfway through the handoff the departing card passes behind its neighbor.
    const leaving = mix < .53
    const distance = leaving ? x * 198 : -side * (23 + (1 - Math.min(Math.abs(x), 1.06)) * 175)
    paint(cards[index], distance, leaving ? x * 32 : -side * (10 + (1 - Math.abs(x)) * 13),
      leaving ? 1 - mix * .1 : .91, leaving ? 3 : 0)
  })
  function sync() {
    slide.set(0)
    deck.setAttribute('aria-label', places[index].join(', ') + ' · 0' + (index + 1) + ' / 03')
    $('.sr[aria-live]').textContent = places[index][0]
    dots.forEach((dot, i) => dot.classList.toggle('active', i === index))
  }
  function swipeTo(direction = -1) {
    if (busy) return
    busy = true
    slide.to(direction, () => {
      index = (index - direction + 3) % 3
      sync()
      busy = false
      change(index)
    })
  }
  drag(deck, {
    start() {
      width = deck.offsetWidth
      if (busy) return false
      slide.set(0)
    },
    move(dx) { if (!reduced()) slide.set(.49 * Math.tanh(dx / width * 1.15)) },
    end(dx, canceled) {
      if (!canceled && Math.abs(dx) > width * .22) swipeTo(Math.sign(dx))
      else slide.to(0)
    },
    click: () => swipeTo()
  })
  on(deck, 'keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    swipeTo(event.key === 'ArrowRight' ? -1 : 1)
  })
  sync()
  return () => swipeTo()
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
