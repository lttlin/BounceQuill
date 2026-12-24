export function expand({ $, label, render, on, change, spring, artwork }) {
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
