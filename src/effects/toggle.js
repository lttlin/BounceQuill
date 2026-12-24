export function toggle({ $, label, render, on, change, drag, spring }) {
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
