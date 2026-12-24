export function layout({ $, root, label, render, on, change, spring }) {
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
