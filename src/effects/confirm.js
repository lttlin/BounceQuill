export function confirmAction({ $, root, label, render, on, change, spring, reduced }) {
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
