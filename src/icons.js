const paths = {
  bookmark: '<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-5-7 5V4a1 1 0 0 1 1-1Z"/>',
  edit: '<path d="m4 15 12-12 5 5L9 20l-6 1zM13 6l5 5"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.5"/>',
  link: '<path d="M10 14l4-4m-6 1-2 2a4.2 4.2 0 0 0 6 6l2-2m-4-10 2-2a4.2 4.2 0 0 1 6 6l-2 2"/>',
  stack: '<rect x="8" y="4" width="12" height="16" rx="2.5" transform="rotate(10 14 12)"/><path d="m4 18-2-12q0-2 2-2l2-.5"/>',
  expand: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M13 7h4v4m0-4-5 5M7 14v3h3"/>',
  switch: '<rect x="2" y="6" width="20" height="12" rx="6"/><circle cx="15.5" cy="12" r="3" fill="currentColor" stroke="none"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  panel: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 11h18M7 7.5h4m3.5 7 2 2 2-2"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  book: '<path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14"/>',
  github: '<path d="M9 22v-3c-3 .7-4.4-1.6-4.4-1.6-.6-1.2-1.6-1.5-1.6-1.5M15 22v-3.9q0-1.7-1-2.3c3.4-.5 7-1.4 7-7 0-1.8-.7-3-1.6-4Q20 3.4 19 1.6s-1.2-.4-4.3 1.4a15 15 0 0 0-5.4 0C6 1.2 5 1.6 5 1.6q-1 1.8-.4 3.2C3.7 5.8 3 7 3 8.8c0 5.6 3.6 6.5 7 7q-1 .6-1 2.3V20"/>',
  world: '<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.25" ry="9.5"/><path d="M2.5 12h19"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5"/>',
  replay: '<path d="M3 4v6h6M3 10a9 9 0 1 1 2 8"/>',
  pin: '<path d="M14 3l7 7-3 1-4 4-1 5-9-9 5-1 4-4zM9 15l-6 6"/>',
  restore: '<path d="m8 4-5 5 5 5M3 9h12a5 5 0 0 1 0 10h-4"/>',
  full: '<path d="M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5"/>',
  shrink: '<path d="M8 4v5H3m18 0h-5V4M3 15h5v5m8 0v-5h5"/>',
  play: '<path d="M6 5q0-2 2-1l12 7q1.5 1 0 2L8 20q-2 1-2-1Z"/>',
  code: '<path d="m7 7-5 5 5 5m10 0 5-5-5-5m-3-14-4 18" transform="translate(0 0)"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M15 5q0-2-2-2H5Q3 3 3 5v8q0 2 2 2"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  upRight: '<path d="M6 18 18 6M7 6h11v11"/>',
  sliders: '<path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2.3"/><circle cx="15" cy="17" r="2.3"/>',
  spark: '<path d="M10 4q.8 8.2 8 9-7.2.8-8 9-.8-8.2-8-9 7.2-.8 8-9ZM19 2v6M16 5h6"/>',
  data: '<path d="M9 3H7q-2 0-2 2v4q0 3-3 3 3 0 3 3v4q0 2 2 2h2m6-18h2q2 0 2 2v4q0 3 3 3-3 0-3 3v4q0 2-2 2h-2"/>',
  hand: '<path d="M7.5 13.5V5A1.5 1.5 0 0 1 11 5v6-8a1.7 1.7 0 0 1 3.4 0v8-6a1.7 1.7 0 0 1 3.4 0v7-4a1.6 1.6 0 0 1 3.2 0v6q0 8-7.5 8-4.5 0-7-4l-4-6c-1-2 1-3 2.5-1.8Z"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  moon: '<path d="M20.5 14A9 9 0 0 1 10 3.5 9.2 9.2 0 1 0 20.5 14Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19m-14 0 1.5-1.5m11-11L19 5"/>',
  tick: '<path d="m4 12 5 5L20 6"/>',
  palette: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18A9 9 0 0 1 12 3" fill="currentColor"/>',
  move: '<path d="M2 7h6m-4 5h10M2 17h5M12 6a7 7 0 1 1 0 12"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>'
}

export function icon(name, size = 18) {
  return `<svg class="icon" width="${size}" height="${size}" aria-hidden="true" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`
}
