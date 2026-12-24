// Original vector scenery. Reuse a palette across a deck by shifting the hue.
export function artwork(id, variation = 0) {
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
