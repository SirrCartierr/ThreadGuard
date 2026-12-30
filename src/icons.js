const paths = {
  overview: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  inbox: '<path d="M3 5h18l1 10v5H2v-5L3 5Z"/><path d="M2 15h6l2 3h4l2-3h6"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/>',
  brain: '<path d="M12 5a3 3 0 0 0-5-2 4 4 0 0 0-3 5 4 4 0 0 0-1 6 4 4 0 0 0 4 5 3 3 0 0 0 5 1V5Zm0 0a3 3 0 0 1 5-2 4 4 0 0 1 3 5 4 4 0 0 1 1 6 4 4 0 0 1-4 5 3 3 0 0 1-5 1"/><path d="M7 8c2 0 3 1 3 3m7-3c-2 0-3 1-3 3M7 15c1-1 2-1 3-1m7 1c-1-1-2-1-3-1"/>',
  settings: '<path d="m9 3-.7 2.2-2 .9-2.1-1-2 3.5 1.8 1.5v2.5l-1.8 1.6 2 3.5 2.1-1 2 .9L9 20h4l.7-2 2-.9 2.1 1 2-3.5-1.8-1.6v-2.5l1.8-1.5-2-3.5-2.1 1-2-.9L13 3H9Z"/><circle cx="11" cy="11.5" r="3"/>',
  shield: '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-5"/>',
  scan: '<path d="M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m8 0h3a2 2 0 0 0 2-2v-3M4 12h16"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',
  alert: '<path d="m12 3 10 18H2L12 3Z"/><path d="M12 9v5m0 3h.01"/>',
  filter: '<path d="M3 5h18l-7 8v6l-4 2v-8L3 5Z"/>',
  repeat: '<path d="m17 2 4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4m14-1v2a3 3 0 0 1-3 3H3"/>',
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  external: '<path d="M13 4h7v7m0-7L9 15"/><path d="M10 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
};
export function icon(name, size = 20) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths[name] || ''}</svg>`;
}
export function spider(size = 40) {
  const half = '<path d="M43 42 26 29 23 14 8 1 17 17 19 33 42 51ZM40 48 15 40 1 19 9 45 40 55ZM41 54 13 57 0 82 18 63 43 60ZM43 61 26 73 23 89 12 100 30 91 33 77 47 66Z"/>';
  return `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 100 100" fill="currentColor">
    <g>${half}<g transform="translate(100) scale(-1 1)">${half}</g></g>
    <path d="M50 9 63 29 59 43 50 49 41 43 37 29ZM50 51 59 46 62 57 55 68 56 78 50 72 44 78 45 68 38 57 41 46Z"/>
    <path fill="#22070e" d="m50 18 5 13-5 10-5-10Zm-8 36 6 3v4l-5-3Zm16 0-6 3v4l5-3Z"/>
  </svg>`;
}

export function webArt() {
  const cx = 166, cy = 108, count = 22;
  const point = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  let lines = '';
  for (let i = 0; i < count; i++) {
    const [x, y] = point(220, i * Math.PI * 2 / count); lines += `<path d="M${cx} ${cy}L${x} ${y}"/>`;
  }
  for (const radius of [35, 44, 54, 67, 82, 101, 123, 148, 176, 207]) {
    let d = '';
    for (let i = 0; i <= count; i++) {
      const [x, y] = point(radius, i * Math.PI * 2 / count);
      if (!i) d = `M${x} ${y}`;
      else { const [mx, my] = point(radius * .91, (i - .5) * Math.PI * 2 / count); d += ` Q${mx} ${my} ${x} ${y}`; }
    }
    lines += `<path d="${d}Z"/>`;
    for (let j=0;j<5;j++) {
      const [x,y] = point(radius, (radius+7*j) * 2*Math.PI / count);
      lines += `<circle cx="${x}" cy="${y}" r="${j%2 ? 1.3 : .75}" fill="#ff5466"/>`;
    }
  }
  return `<div class="web-art" aria-hidden="true"><svg viewBox="0 0 332 216" class="web-lines" fill="none" stroke="currentColor" stroke-width=".8">${lines}</svg><div class="hero-spider">${spider(94)}</div></div>`;
}
