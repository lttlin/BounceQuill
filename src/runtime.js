export function springRates(options) {
  const frequency = 12 + options.bounce * 0.13
  const decay = options.damping * 0.5
  return { decay, w: Math.sqrt(frequency ** 2 - decay ** 2) }
}

// Analytic step response for a unit-mass spring. Time is in seconds.
export function response(t, options) {
  const { decay, w } = springRates(options)
  return 1 - Math.exp(-decay * t) * (Math.cos(w * t) + decay / w * Math.sin(w * t))
}

export function mount(host, setup, options, labels, artwork) {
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
