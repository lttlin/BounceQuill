export function swipe({ $, root, label, render, on, change, drag, spring, reduced, artwork }) {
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
