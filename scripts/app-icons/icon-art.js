// ── Geometry (each mascot in a 100×100 box) ───────────────────────────────────────────────
const pill = (x, y, w, h) => `M${x} ${y + w / 2} a${w / 2} ${w / 2} 0 0 1 ${w} 0 v${h - w} a${w / 2} ${w / 2} 0 0 1 ${-w} 0 Z`
const hpill = (x, y, w, h) => `M${x + h / 2} ${y} h${w - h} a${h / 2} ${h / 2} 0 0 1 0 ${h} h${-(w - h)} a${h / 2} ${h / 2} 0 0 1 0 ${-h} Z`
const ell = (cx, cy, rx, ry = rx) => `M${cx - rx} ${cy} a${rx} ${ry} 0 1 0 ${2 * rx} 0 a${rx} ${ry} 0 1 0 ${-2 * rx} 0 Z`
const rrect = (x, y, w, h, r) => `M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} H${x + r} Q${x} ${y + h} ${x} ${y + h - r} V${y + r} Q${x} ${y} ${x + r} ${y} Z`
function roundedPoly(pts, r) {
  const n = pts.length, at = (p, q, d) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy); return [p[0] + dx * d / l, p[1] + dy * d / l] }
  let d = ''
  for (let i = 0; i < n; i++) {
    const p = pts[i], prev = pts[(i + n - 1) % n], next = pts[(i + 1) % n]
    const a = at(p, prev, r), b = at(p, next, r)
    d += `${i ? 'L' : 'M'}${a[0].toFixed(2)} ${a[1].toFixed(2)} Q${p[0]} ${p[1]} ${b[0].toFixed(2)} ${b[1].toFixed(2)} `
  }
  return d + 'Z'
}

// Layers in drawing order. role = which colour; stroke = drawn as a line of that width.
const APPS = [
  {
    id: 'streamhub', name: 'StreamHub', blurb: 'The glowing chat bubble with its pause bars.', layers: [
      { role: 'main', d: 'M40.6 71.5 A27 27 0 1 0 28.6 60.5 Q26 72 21 80 Q32 78 40.6 71.5 Z' },
      { role: 'detail', d: pill(43, 37, 6, 20) },
      { role: 'detail', d: pill(55, 37, 6, 20) }
    ]
  },
  {
    id: 'apollo', name: 'Apollo Delta', blurb: 'The astronaut robot with its visor, antenna and collar.', shift: 1,
    layers: [
      { role: 'main', d: rrect(12, 46, 9, 26, 4.5) + rrect(79, 46, 9, 26, 4.5) },
      { role: 'detail', d: 'M50 30 L50 18', stroke: 2.8 },
      { role: 'ring', d: ell(50, 13, 6) },
      { role: 'detail', d: hpill(32, 85, 36, 8) },
      { role: 'main', d: ell(50, 56, 36, 32) },
      { role: 'detail', d: ell(50, 61, 31, 23) },
      { role: 'main', d: ell(50, 61, 26.5, 18.5) },
      { role: 'eyes', d: 'M33 66 C32.5 58 36 52.5 40.5 52.5 C45 52.5 48.5 58 48 66 Q40.5 58 33 66 Z' },
      { role: 'eyes', d: 'M52 66 C51.5 58 55 52.5 59.5 52.5 C64 52.5 67.5 58 67 66 Q59.5 58 52 66 Z' },
      { role: 'detail', d: 'M42 72 Q50 77.5 58 72', stroke: 2.4 }
    ]
  },
  {
    id: 'watchlist', name: 'WatchList', blurb: 'The monitor with its list, check mark and bookmark.', shift: 2,
    layers: [
      { role: 'main', d: rrect(19, 26, 62, 42.5, 7) },
      { role: 'main', d: rrect(47, 67, 6, 6.5, 1) },
      { role: 'main', d: hpill(37.3, 72.3, 25.4, 4.5) },
      { role: 'detail', d: hpill(27.5, 33.6, 28.3, 4.5) },
      { role: 'detail', d: hpill(27.5, 42.4, 22.7, 4.5) },
      { role: 'detail', d: hpill(27.5, 51.2, 17.2, 4.5) },
      { role: 'detail', d: ell(64.5, 51.8, 7.8) },
      { role: 'main', d: 'M60.9 52 L63.7 54.7 L68.4 49.2', stroke: 2.7 },
      { role: 'gap', d: 'M62.5 19 H72.7 V37 L67.6 33.4 L62.5 37 Z', stroke: 3.4 },
      { role: 'ring', d: 'M62.5 19 H72.7 V37 L67.6 33.4 L62.5 37 Z' }
    ]
  }
]

// ── Palettes: per style, per app (roles main / detail / ring / eyes / gap, plus backgrounds) ─
const P = {
  pixel: {
    streamhub: { bg: ['#1d2b53', '#16203f', '#0f1630'], main: '#29adff', shade: '#1d64c7', light: '#a8e4ff', detail: '#fff1e8', outline: '#05070f' },
    apollo: { bg: ['#7e2553', '#5a1d4a', '#3b1240'], main: '#fff1e8', shade: '#c2c3c7', light: '#ffffff', detail: '#1d2b53', eyes: '#29adff', ring: '#ffec27', outline: '#120617' },
    watchlist: { bg: ['#ff004d', '#c4103e', '#8a0c2f'], main: '#fff1e8', shade: '#c2c3c7', light: '#ffffff', detail: '#ff77a8', ring: '#ffa300', gap: '#7e2553', outline: '#2a0614' }
  },
  watercolor: {
    streamhub: { paper: '#f6efe2', wash: '#9cc6ef', main: '#2f6fd6', detail: '#fdf6e6', edge: '#173f8a' },
    apollo: { paper: '#f7efe1', wash: '#c3b7f2', main: '#ffffff', detail: '#2d2f6e', eyes: '#45b8d8', ring: '#e8a93b', edge: '#5b5fa8' },
    watchlist: { paper: '#f8efe4', wash: '#f3a8ae', main: '#e0475a', detail: '#fdf3e6', ring: '#f2b33d', gap: '#f8efe4', edge: '#8e1f30' }
  },
  oil: {
    streamhub: { bg: ['#203050', '#3d2a52'], main: '#3f7ff0', detail: '#f4e2b1' },
    apollo: { bg: ['#2f6f73', '#1f3c5a'], main: '#f1e6cf', detail: '#2a2140', eyes: '#7fd3e0', ring: '#e0a32e' },
    watchlist: { bg: ['#7a1e2c', '#3e1220'], main: '#f3e3c8', detail: '#b8323f', ring: '#e2a23a', gap: '#5a1622' }
  },
  neon: {
    streamhub: { wall: '#17121c', brick: '#241b2a', main: '#2ee6ff', detail: '#ff4fd8' },
    apollo: { wall: '#12141c', brick: '#1d2130', main: '#5cf2ff', detail: '#ff5ce1', eyes: '#ff5ce1', ring: '#ffe45c' },
    watchlist: { wall: '#1a1214', brick: '#2a1a1e', main: '#ff4d6d', detail: '#ffd23f', ring: '#3df5c4', gap: '#1a1214' }
  },
  paper: {
    streamhub: { bg: '#ff8a5b', back: '#ffd6a5', main: '#2b59c3', detail: '#fff4e0' },
    apollo: { bg: '#7fc8a9', back: '#fff1c1', main: '#fffaf0', detail: '#264653', eyes: '#f4a261', ring: '#e76f51' },
    watchlist: { bg: '#2a9d8f', back: '#f4e1c1', main: '#fffaf0', detail: '#e63946', ring: '#f4a261', gap: '#2a9d8f' }
  },
  blueprint: {
    streamhub: { bg: '#164a8a', ink: '#e8f1ff' }, apollo: { bg: '#123f7a', ink: '#e8f1ff' }, watchlist: { bg: '#18467f', ink: '#e8f1ff' }
  },
  glass: {
    streamhub: { panes: ['#7a1f3d', '#1f5f7a', '#2d7a4a', '#5a2d82', '#b8641f', '#1f3f7a'], main: '#2a6fdb', detail: '#f6d365' },
    apollo: { panes: ['#3c1f7a', '#1f6a7a', '#7a1f5a', '#2a3f8a', '#1f7a4a', '#5a1f82'], main: '#efe6c8', detail: '#1b2a6b', eyes: '#5fe3ff', ring: '#e3a72f' },
    watchlist: { panes: ['#8a1f2d', '#b8641f', '#5a1f3d', '#a83a1f', '#7a1f5a', '#1f4f7a'], main: '#f2ead6', detail: '#c42d3f', ring: '#e3a72f', gap: '#1c1712' }
  },
  synth: {
    streamhub: { detail: '#2b1055' }, apollo: { detail: '#1a0b3d', eyes: '#3df5ff', ring: '#ff9a3d' }, watchlist: { detail: '#ff3f8e', ring: '#3df5ff', gap: '#2b1055' }
  }
}

const STYLES = [
  { id: 'pixel', name: 'Pixel Art', note: 'A 32×32 sprite with a hard outline and two-tone shading, like a 16-bit game.' },
  { id: 'watercolor', name: 'Watercolour', note: 'Soft washes that bleed at the edges, on textured paper.' },
  { id: 'oil', name: 'Oil Paint', note: 'Thick brushstrokes you can see, lit from the top left.' },
  { id: 'neon', name: 'Neon Sign', note: 'Glowing tubes mounted on a dark brick wall.' },
  { id: 'paper', name: 'Paper Cut-Out', note: 'Layers of cut card stacked with soft shadows.' },
  { id: 'blueprint', name: 'Blueprint', note: 'A technical drawing with a grid, construction lines and measurements.' },
  { id: 'glass', name: 'Stained Glass', note: 'Jewel-toned panes held together by dark lead lines.' },
  { id: 'synth', name: 'Synthwave', note: 'Chrome over an 80s sunset and a neon grid horizon.' }
]

// ── Rendering ─────────────────────────────────────────────────────────────────────────────
let uid = 0
const svgOpen = (inner, defs = '') => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" role="img"><defs>${defs}</defs>${inner}</svg>`
const shapes = (app, fn) => app.layers.map((l, i) => fn(l, i)).join('')
const art = (app, inner) => `<g transform="translate(0 ${app.shift || 0})">${inner}</g>`
const lineAttrs = (w) => `fill="none" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`

function pixel(app, pal) {
  const N = 32, cv = document.createElement('canvas'), ctx = cv.getContext('2d')
  const grid = Array.from({ length: N }, () => Array(N).fill(null))
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const px = (x + 0.5) * 100 / N, py = (y + 0.5) * 100 / N - (app.shift || 0)
    for (const l of app.layers) {
      const p = new Path2D(l.d)
      let hit
      if (l.stroke) { ctx.lineWidth = Math.max(l.stroke, 2.4); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; hit = ctx.isPointInStroke(p, px, py) }
      else hit = ctx.isPointInPath(p, px, py)
      if (hit) grid[y][x] = l.role
    }
  }
  const filled = (x, y) => x >= 0 && y >= 0 && x < N && y < N && grid[y][x] && grid[y][x] !== 'gap'
  let r = ''
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let c
    const role = grid[y][x]
    if (!filled(x, y)) {
      const near = filled(x + 1, y) || filled(x - 1, y) || filled(x, y + 1) || filled(x, y - 1)
      c = near ? pal.outline : pal.bg[Math.min(2, Math.floor((y + ((x + y) % 2)) / 11))]
    } else if (role === 'main') {
      c = !filled(x, y + 1) || !filled(x + 1, y) ? pal.shade : !filled(x, y - 1) || !filled(x - 1, y) ? pal.light : pal.main
    } else c = pal[role] || pal.main
    r += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${c}"/>`
  }
  return `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" role="img" shape-rendering="crispEdges">${r}</svg>`
}

function watercolor(app, pal) {
  const id = 'w' + uid++
  const defs = `
    <filter id="${id}b" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="${uid}"/><feDisplacementMap in="SourceGraphic" scale="6" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="0.45"/></filter>
    <filter id="${id}s" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed="${uid + 3}"/><feDisplacementMap in="SourceGraphic" scale="14" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="2.2"/></filter>
    <filter id="${id}p"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7"/><feColorMatrix type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.38  0 0 0 0 0.3  0 0 0 0.22 0"/></filter>`
  const body = shapes(app, (l) => {
    const c = pal[l.role] || pal.main
    if (l.stroke) return `<path d="${l.d}" stroke="${c}" ${lineAttrs(l.stroke)} opacity="0.9" filter="url(#${id}b)"/>`
    return `<g filter="url(#${id}b)"><path d="${l.d}" fill="${c}" opacity="${l.role === 'main' ? 0.82 : 0.9}"/><path d="${l.d}" fill="none" stroke="${pal.edge}" stroke-width="0.9" opacity="0.35"/></g>`
  })
  return svgOpen(`<rect width="100" height="100" fill="${pal.paper}"/><circle cx="52" cy="50" r="38" fill="${pal.wash}" opacity="0.55" filter="url(#${id}s)"/>${art(app, body)}<rect width="100" height="100" filter="url(#${id}p)"/>`, defs)
}

function oil(app, pal) {
  const id = 'o' + uid++
  const defs = `
    <linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${pal.bg[0]}"/><stop offset="1" stop-color="${pal.bg[1]}"/></linearGradient>
    <filter id="${id}w"><feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="${uid}"/><feDisplacementMap in="SourceGraphic" scale="3.2" xChannelSelector="R" yChannelSelector="G"/></filter>
    <filter id="${id}t" x="0" y="0" width="100%" height="100%"><feTurbulence type="turbulence" baseFrequency="0.11 0.028" numOctaves="3" seed="${uid + 11}" result="t"/><feDiffuseLighting in="t" surfaceScale="2.4" lighting-color="#ffffff" result="l"><feDistantLight azimuth="225" elevation="48"/></feDiffuseLighting><feComposite in="l" in2="SourceGraphic" operator="arithmetic" k1="1.25" k2="0" k3="0" k4="0" result="m"/><feComposite in="m" in2="SourceGraphic" operator="in"/></filter>`
  const body = shapes(app, (l) => {
    const c = pal[l.role] || pal.main
    return l.stroke ? `<path d="${l.d}" stroke="${c}" ${lineAttrs(l.stroke + 0.6)}/>` : `<path d="${l.d}" fill="${c}" stroke="${c}" stroke-width="0.8" stroke-linejoin="round"/>`
  })
  return svgOpen(`<g filter="url(#${id}t)"><rect width="100" height="100" fill="url(#${id}g)"/><g filter="url(#${id}w)">${art(app, body)}</g></g>`, defs)
}

function neon(app, pal) {
  const id = 'n' + uid++
  let bricks = ''
  for (let row = 0; row < 12; row++) for (let col = -1; col < 6; col++) bricks += `<rect x="${col * 20 + (row % 2) * 10 + 0.6}" y="${row * 9 + 0.6}" width="18.8" height="7.8" rx="0.8" fill="${pal.brick}"/>`
  const defs = `<filter id="${id}g" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur in="SourceGraphic" stdDeviation="1.3" result="a"/><feGaussianBlur in="SourceGraphic" stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="a"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <radialGradient id="${id}r" cx="0.5" cy="0.5" r="0.6"><stop offset="0" stop-color="#ffffff" stop-opacity="0.08"/><stop offset="1" stop-color="#000000" stop-opacity="0.45"/></radialGradient>`
  const small = (l) => /a[\d.]+ [\d.]+ 0 1 0/.test(l.d) && l.d.length < 60
  const tubes = shapes(app, (l) => {
    if (l.role === 'gap') return ''
    const c = pal[l.role] || pal.main
    if (small(l) && l.role !== 'detail') return `<path d="${l.d}" fill="${c}"/>`
    const w = l.stroke ? Math.min(l.stroke, 2.4) : 2
    return `<path d="${l.d}" stroke="${c}" ${lineAttrs(w)}/><path d="${l.d}" stroke="#ffffff" ${lineAttrs(w * 0.32)} opacity="0.85"/>`
  })
  return svgOpen(`<rect width="100" height="100" fill="${pal.wall}"/>${bricks}<rect width="100" height="100" fill="url(#${id}r)"/><g filter="url(#${id}g)">${art(app, `<g transform="translate(50 50) scale(0.86) translate(-50 -50)">${tubes}</g>`)}</g>`, defs)
}

function paper(app, pal) {
  const id = 'p' + uid++
  const defs = `<filter id="${id}d" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0.4" dy="1.4" stdDeviation="1.1" flood-color="#000" flood-opacity="0.32"/></filter>
    <filter id="${id}n"><feTurbulence type="fractalNoise" baseFrequency="1.2" numOctaves="1" seed="4"/><feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.16 0"/></filter>`
  const backing = app.layers.filter((l) => l.role === 'main' && !l.stroke).map((l) => `<path d="${l.d}" fill="${pal.back}" stroke="${pal.back}" stroke-width="7" stroke-linejoin="round"/>`).join('')
  const body = shapes(app, (l) => {
    const c = pal[l.role] || pal.main
    return l.stroke ? `<path d="${l.d}" stroke="${c}" ${lineAttrs(l.stroke)} filter="url(#${id}d)"/>` : `<path d="${l.d}" fill="${c}" filter="url(#${id}d)"/>`
  })
  return svgOpen(`<rect width="100" height="100" fill="${pal.bg}"/><circle cx="50" cy="50" r="42" fill="#ffffff" opacity="0.12"/>${art(app, `<g filter="url(#${id}d)">${backing}</g>${body}`)}<rect width="100" height="100" filter="url(#${id}n)"/>`, defs)
}

function blueprint(app, pal) {
  const id = 'b' + uid++
  const defs = `<pattern id="${id}s" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M5 0H0V5" fill="none" stroke="${pal.ink}" stroke-width="0.15" opacity="0.35"/></pattern>
    <pattern id="${id}l" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0H0V25" fill="none" stroke="${pal.ink}" stroke-width="0.3" opacity="0.4"/></pattern>`
  const body = shapes(app, (l) => (l.role === 'gap' ? '' : `<path d="${l.d}" stroke="${pal.ink}" ${lineAttrs(0.9)}/>`))
  const t = (x, y, s, anchor = 'start') => `<text x="${x}" y="${y}" fill="${pal.ink}" font-family="JetBrains Mono, Menlo, monospace" font-size="3.4" text-anchor="${anchor}" opacity="0.9">${s}</text>`
  const notes = {
    streamhub: `<circle cx="52" cy="47" r="1" fill="${pal.ink}"/><path d="M52 47 L71.1 27.9" stroke="${pal.ink}" stroke-width="0.4" stroke-dasharray="1.2 1"/>${t(66, 25, 'R27')}<path d="M43 61 V64 M61 61 V64 M43 63 H61" stroke="${pal.ink}" stroke-width="0.35"/>${t(52, 67.5, '18', 'middle')}`,
    apollo: `<path d="M50 6 V95 M6 57 H94" stroke="${pal.ink}" stroke-width="0.3" stroke-dasharray="2 1.2" opacity="0.7"/>${t(91, 52, 'R36', 'end')}${t(58, 16, 'Ø12')}`,
    watchlist: `<path d="M19 22 V18 M81 22 V18 M19 20 H59" stroke="${pal.ink}" stroke-width="0.35"/>${t(38, 18.5, '62', 'middle')}<path d="M86 26 V68.5 M84 26 H88 M84 68.5 H88" stroke="${pal.ink}" stroke-width="0.35"/>${t(90.5, 48, '42.5', 'middle').replace('<text', '<text transform="rotate(90 90.5 48)"')}`
  }[app.id]
  return svgOpen(`<rect width="100" height="100" fill="${pal.bg}"/><rect width="100" height="100" fill="url(#${id}s)"/><rect width="100" height="100" fill="url(#${id}l)"/>${art(app, body + notes)}${t(14, 91, 'REV B')}${t(86, 91, app.name.toUpperCase(), 'end')}`, defs)
}

function glass(app, pal) {
  const id = 'g' + uid++
  // A jittered grid of panes behind the mascot.
  const n = 5, pts = []
  let seed = app.id.length * 97
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280)
  for (let j = 0; j <= n; j++) { pts.push([]); for (let i = 0; i <= n; i++) { const edge = i === 0 || j === 0 || i === n || j === n; pts[j].push([i * 20 + (edge ? 0 : (rnd() - 0.5) * 9), j * 20 + (edge ? 0 : (rnd() - 0.5) * 9)]) } }
  let panes = '', k = 0
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = pts[j][i], b = pts[j][i + 1], c = pts[j + 1][i + 1], d = pts[j + 1][i]
    const tri = (p, q, r) => `<path d="M${p} L${q} L${r} Z" fill="${pal.panes[(k++ * 7 + i + j) % pal.panes.length]}" stroke="#1c1712" stroke-width="1.3" stroke-linejoin="round"/>`
    panes += (i + j) % 2 ? tri(a, b, c) + tri(a, c, d) : tri(a, b, d) + tri(b, c, d)
  }
  const defs = `<radialGradient id="${id}l" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="#ffffff" stop-opacity="0.35"/><stop offset="0.6" stop-color="#ffffff" stop-opacity="0.05"/><stop offset="1" stop-color="#000000" stop-opacity="0.3"/></radialGradient>
    <filter id="${id}m"><feTurbulence type="fractalNoise" baseFrequency="0.35" numOctaves="2" seed="2"/><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.12 0"/></filter>`
  const body = shapes(app, (l) => {
    const c = pal[l.role] || pal.main
    if (l.stroke) return `<path d="${l.d}" stroke="#1c1712" ${lineAttrs(l.stroke + 2)}/><path d="${l.d}" stroke="${c}" ${lineAttrs(l.stroke)}/>`
    return `<path d="${l.d}" fill="${c}" stroke="#1c1712" stroke-width="1.8" stroke-linejoin="round"/>`
  })
  return svgOpen(`${panes}${art(app, body)}<rect width="100" height="100" filter="url(#${id}m)"/><rect width="100" height="100" fill="url(#${id}l)"/>`, defs)
}

function synth(app, pal) {
  const id = 's' + uid++
  let grid = ''
  for (let i = 0; i < 7; i++) { const y = 70 + Math.pow(i / 6, 1.8) * 30; grid += `<path d="M0 ${y.toFixed(2)} H100" stroke="#ff3fd2" stroke-width="${0.35 + i * 0.12}" opacity="0.85"/>` }
  for (let i = -6; i <= 6; i++) grid += `<path d="M50 70 L${50 + i * 22} 100" stroke="#ff3fd2" stroke-width="0.45" opacity="0.85"/>`
  let stripes = ''
  for (let i = 0; i < 5; i++) stripes += `<rect x="0" y="${52 + i * 3.6}" width="100" height="${0.7 + i * 0.45}" fill="#000"/>`
  const defs = `<linearGradient id="${id}k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#140630"/><stop offset="0.45" stop-color="#5b1676"/><stop offset="0.7" stop-color="#ff5f8f"/></linearGradient>
    <linearGradient id="${id}u" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe36b"/><stop offset="1" stop-color="#ff3f8e"/></linearGradient>
    <mask id="${id}m"><rect width="100" height="100" fill="#fff"/>${stripes}</mask>
    <linearGradient id="${id}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="0.45" stop-color="#a9dcff"/><stop offset="0.5" stop-color="#3a2f7a"/><stop offset="0.62" stop-color="#8a6fd6"/><stop offset="1" stop-color="#ffd0f2"/></linearGradient>
    <filter id="${id}g" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="0" stdDeviation="1.6" flood-color="#ff3fd2" flood-opacity="0.9"/></filter>`
  const body = shapes(app, (l) => {
    const c = l.role === 'main' ? `url(#${id}c)` : pal[l.role] || `url(#${id}c)`
    return l.stroke ? `<path d="${l.d}" stroke="${c}" ${lineAttrs(l.stroke)}/>` : `<path d="${l.d}" fill="${c}" stroke="${l.role === 'main' ? '#ff6fe0' : 'none'}" stroke-width="0.7"/>`
  })
  return svgOpen(`<rect width="100" height="100" fill="url(#${id}k)"/><circle cx="50" cy="56" r="27" fill="url(#${id}u)" mask="url(#${id}m)"/><rect y="70" width="100" height="30" fill="#14052a"/>${grid}<g filter="url(#${id}g)"><g transform="translate(50 45) scale(0.82) translate(-50 -50)">${art(app, body)}</g></g>`, defs)
}

const RENDER = { pixel, watercolor, oil, neon, paper, blueprint, glass, synth }

// ── Recolours: each app's own icon, redrawn in new colours ────────────────────────────────
function classicSH(c, extra = {}) {
  const id = 'c' + uid++
  // flat: the recolours. No halo behind the bubble and no glow on the bars, only a soft shadow.
  const flat = Boolean(extra.flat)
  const defs = `<linearGradient id="${id}bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.bg1}"/><stop offset="1" stop-color="${c.bg2}"/></linearGradient>
    <radialGradient id="${id}gl" cx="0.52" cy="0.47" r="0.5"><stop offset="0" stop-color="${c.glow}" stop-opacity="0.55"/><stop offset="1" stop-color="${c.glow}" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id}b" cx="0.42" cy="0.3" r="0.85"><stop offset="0" stop-color="${c.hi}"/><stop offset="0.45" stop-color="${c.mid}"/><stop offset="1" stop-color="${c.deep}"/></radialGradient>
    <linearGradient id="${id}bar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.bar1}"/><stop offset="1" stop-color="${c.bar2}"/></linearGradient>
    <filter id="${id}f" x="-30%" y="-30%" width="160%" height="160%">${flat ? `<feDropShadow dx="0" dy="1.2" stdDeviation="1.4" flood-color="#000" flood-opacity="0.35"/>` : `<feDropShadow dx="0" dy="0" stdDeviation="2.6" flood-color="${c.glow}" flood-opacity="0.85"/>`}</filter>
    <filter id="${id}fb" x="-60%" y="-30%" width="220%" height="160%">${flat ? `<feOffset dx="0" dy="0"/>` : `<feDropShadow dx="0" dy="0" stdDeviation="1.4" flood-color="${c.bar2}" flood-opacity="0.9"/>`}</filter>${extra.defs || ''}`
  const bubble = APPS[0].layers[0].d
  const bubbleArt = `<path d="${bubble}" fill="url(#${id}b)" stroke="${c.rim}" stroke-width="0.9" stroke-opacity="0.85" filter="url(#${id}f)"/>
    <ellipse cx="49" cy="31" rx="15" ry="6" fill="#ffffff" opacity="0.16"/>`
  const bars = `<g filter="url(#${id}fb)"><path d="${pill(43, 37, 6, 20)}" fill="url(#${id}bar)"/><path d="${pill(55, 37, 6, 20)}" fill="url(#${id}bar)"/></g>`
  return svgOpen(`<rect width="100" height="100" fill="url(#${id}bg)"/>${flat ? '' : `<rect width="100" height="100" fill="url(#${id}gl)"/>`}${extra.back || ''}${extra.replace ? extra.replace(id) : bubbleArt + bars}${extra.front || ''}`, defs)
}


function classicWL(c) {
  const id = 'l' + uid++
  const defs = `<linearGradient id="${id}bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.bg[0]}"/><stop offset="0.55" stop-color="${c.bg[1]}"/><stop offset="1" stop-color="${c.bg[2]}"/></linearGradient>
    <radialGradient id="${id}gl" cx="0.3" cy="0.18" r="0.75"><stop offset="0" stop-color="#fff" stop-opacity="0.22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <mask id="${id}m"><rect width="100" height="100" fill="#fff"/>
      <path d="${hpill(27.54, 33.59, 28.32, 4.49)}" fill="#000"/><path d="${hpill(27.54, 42.38, 22.66, 4.49)}" fill="#000"/><path d="${hpill(27.54, 51.17, 17.19, 4.49)}" fill="#000"/>
      <circle cx="64.45" cy="51.76" r="7.81" fill="#000"/>
      <path d="M62.5 19.14 H72.66 V36.91 L67.58 33.4 L62.5 36.91 Z" fill="#000" stroke="#000" stroke-width="3.5" stroke-linejoin="round"/></mask>`
  const g = `<g fill="${c.fg}"><g mask="url(#${id}m)"><path d="${rrect(19.14, 25.78, 61.72, 42.58, 7)}"/><path d="${rrect(47.07, 67.38, 5.86, 6.05, 1)}"/><path d="${hpill(37.3, 72.27, 25.39, 4.49)}"/></g>
    <path d="M62.5 19.14 H72.66 V36.91 L67.58 33.4 L62.5 36.91 Z" stroke="${c.fg}" stroke-width="1" stroke-linejoin="round"/>
    <path d="M60.94 51.95 L63.67 54.69 L68.36 49.22" fill="none" stroke="${c.fg}" stroke-width="2.73" stroke-linecap="round" stroke-linejoin="round"/></g>`
  return svgOpen(`<rect width="100" height="100" fill="url(#${id}bg)"/><rect width="100" height="100" fill="url(#${id}gl)"/>${g}`, defs)
}

const SH_COLOURS = [
  ['Ember', { bg1: '#2a1f1c', bg2: '#120c0a', glow: '#ff5a2a', hi: '#ffb070', mid: '#f0562a', deep: '#a8241a', rim: '#ffc29a', bar1: '#fff4e0', bar2: '#ffc06a' }],
  ['Toxic', { bg1: '#1a2a22', bg2: '#08120d', glow: '#20e070', hi: '#9dffc4', mid: '#1fcf6a', deep: '#0e7a3e', rim: '#b4ffd2', bar1: '#f0fff5', bar2: '#8affb8' }],
  ['Amethyst', { bg1: '#261f33', bg2: '#100b18', glow: '#9a5cff', hi: '#d0a8ff', mid: '#8a4fff', deep: '#4a1fae', rim: '#e2c8ff', bar1: '#ffffff', bar2: '#d9b8ff' }],
  ['Gold', { bg1: '#2a2416', bg2: '#110e07', glow: '#ffc23a', hi: '#ffe9a0', mid: '#e8b43a', deep: '#9a6a10', rim: '#fff0b8', bar1: '#fffaf0', bar2: '#ffe08a' }],
  ['Sakura', { bg1: '#2e1f27', bg2: '#140b10', glow: '#ff6fae', hi: '#ffd0e4', mid: '#ff6fae', deep: '#c2316f', rim: '#ffe0ee', bar1: '#ffffff', bar2: '#ffc2dc' }],
  ['Silver', { bg1: '#2a2d33', bg2: '#101114', glow: '#c8d0dc', hi: '#f2f4f8', mid: '#9aa3b2', deep: '#4a5262', rim: '#ffffff', bar1: '#ffffff', bar2: '#d8dde6' }],
  ['Arctic', { bg1: '#1b2a30', bg2: '#091216', glow: '#3de0ff', hi: '#c4f6ff', mid: '#2ec4e6', deep: '#126f8f', rim: '#d6fbff', bar1: '#ffffff', bar2: '#a6f0ff' }],
  ['Daylight', { bg1: '#ffffff', bg2: '#dfe5ee', glow: '#5f9bff', hi: '#8fc2ff', mid: '#2f74ea', deep: '#1a44b8', rim: '#b8d8ff', bar1: '#ffffff', bar2: '#bfe4ff' }]
]
const SH_ORIGINAL = { bg1: '#1f2730', bg2: '#0c1016', glow: '#2a7bff', hi: '#6fb0ff', mid: '#2f6fe6', deep: '#1a3fae', rim: '#8cc4ff', bar1: '#e6fbff', bar2: '#7fd0ff' }

const AD_COLOURS = [
  ['Midnight', { bg: ['#2a3060', '#11142b', '#07081a'], body: ['#ffffff', '#cfd6ff'], visor: '#0b0e24', eyes: '#5366d6', ring: ['#5366d6', '#8fa2ff'], orb: '#8fa2ff' }, 'In the app'],
  ['Sunrise', { bg: ['#ffc46b', '#ff6f5c', '#d9367a'], body: ['#ffffff', '#ffe6dc'], visor: '#40143a', eyes: '#ff5c4a', ring: ['#ffb020', '#ffd45c'], orb: '#ffd45c' }, 'In the app'],
  ['Mint', { bg: ['#6ff0c0', '#1fbf8f', '#0d7d63'], body: ['#ffffff', '#ddf7ee'], visor: '#0a3a30', eyes: '#14a57a', ring: ['#e8b43a', '#ffd45c'], orb: '#ffd45c' }, 'In the app'],
  ['Grape', { bg: ['#c39bff', '#8a4fff', '#5a1fcf'], body: ['#ffffff', '#ebe0ff'], visor: '#2a0f5a', eyes: '#d94fd0', ring: ['#ff5cf0', '#ff9cf6'], orb: '#ff9cf6' }, 'In the app'],
  ['Mono', { bg: ['#4a4a52', '#232327', '#111113'], body: ['#f4f4f6', '#c9c9cf'], visor: '#111113', face: '#1d1d22', eyes: '#ffffff', mouth: '#ffffff', ring: ['#8a8a92', '#c9c9cf'], orb: '#ffffff' }, 'In the app'],
  ['Daylight', { bg: ['#ffffff', '#eef1ff', '#dfe5ff'], body: ['#5a7bff', '#3a2bc4'], visor: '#ffffff', face: '#ffffff', eyes: '#3a2bc4', mouth: '#3a2bc4', ring: ['#ffb020', '#ffd45c'], orb: '#ffd45c', stem: '#3a2bc4' }, 'In the app'],
  ['Nebula', { bg: ['#ff5cf0', '#7b5cff', '#1a1233'], body: ['#ffffff', '#ffe0fb'], visor: '#1a1233', eyes: '#1fb8e0', ring: ['#5cffa8', '#fff35c'], orb: '#5cffa8' }, 'In the app'],
  ['Ember', { bg: ['#ff8a55', '#e8452c', '#9e1f2a'], body: ['#ffffff', '#ffe4dc'], visor: '#3b0f14', eyes: '#ff5a2a', ring: ['#ffb020', '#ffd45c'], orb: '#ffd45c' }, 'New'],
  ['Ocean', { bg: ['#4fe0f0', '#1a8fc4', '#0f4f8a'], body: ['#ffffff', '#dff4ff'], visor: '#0a2a45', eyes: '#1a8fc4', ring: ['#ff9e5c', '#ffc48a'], orb: '#ffc48a' }, 'New'],
  ['Forest', { bg: ['#6fd47a', '#2e8a4a', '#145a32'], body: ['#ffffff', '#e2f5e4'], visor: '#0f2e1c', eyes: '#2e8a4a', ring: ['#e8b43a', '#ffd45c'], orb: '#ffd45c' }, 'New'],
  ['Gold', { bg: ['#ffe9a0', '#e8b43a', '#9a6a10'], body: ['#ffffff', '#fff3d6'], visor: '#3a2608', eyes: '#d99a10', ring: ['#c98a10', '#ffd45c'], orb: '#ffd45c' }, 'New'],
  ['Sakura', { bg: ['#ffdcea', '#ff8fbf', '#d9367a'], body: ['#ffffff', '#ffe6f0'], visor: '#4a0f2a', eyes: '#e2569a', ring: ['#ffffff', '#ffe6f0'], orb: '#ffe36b' }, 'New']
]

const WL_COLOURS = [
  ['Ocean', { bg: ['#5fb4ff', '#2f7bf0', '#173f9e'], fg: '#ffffff' }],
  ['Emerald', { bg: ['#4fe0a0', '#1fb87a', '#0d6e4a'], fg: '#ffffff' }],
  ['Violet', { bg: ['#b48cff', '#8a4fff', '#4f1fbf'], fg: '#ffffff' }],
  ['Sunset', { bg: ['#ffb347', '#ff7a3d', '#d9364f'], fg: '#ffffff' }],
  ['Gold', { bg: ['#ffe08a', '#e8b43a', '#9a6a10'], fg: '#ffffff' }],
  ['Graphite', { bg: ['#6b6f7a', '#45484f', '#24262b'], fg: '#ffffff' }],
  ['Midnight', { bg: ['#2a2f45', '#171a2a', '#0a0c16'], fg: '#ff5a6e' }],
  ['Daylight', { bg: ['#ffffff', '#f3f4f7', '#e2e5ee'], fg: '#e23a4e' }]
]


// ── StreamHub holidays ────────────────────────────────────────────────────────────────────
function christmas() {
  let seed = 11
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280)
  const flake = () => { const x = rnd() * 100, y = rnd() * 92, r = 0.45 + rnd() * 1.25; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="#fff" opacity="${(0.55 + rnd() * 0.45).toFixed(2)}"/>` }
  const star = (x, y, r) => `<g stroke="#fff" stroke-width="0.5" stroke-linecap="round" opacity="0.9">${[0, 60, 120].map((a) => `<path d="M${x - r} ${y} H${x + r}" transform="rotate(${a} ${x} ${y})"/>`).join('')}</g>`
  let back = '', front = ''
  for (let i = 0; i < 34; i++) back += flake()
  for (let i = 0; i < 12; i++) front += flake()
  front += star(14, 28, 2.4) + star(86, 64, 2) + star(80, 12, 1.8) + star(22, 70, 1.6)
  const drift = `<path d="M0 93 Q12 88 24 92 Q36 96 48 91 Q60 86 72 91 Q86 96 100 90 V100 H0 Z" fill="#f2f7ff" opacity="0.95"/>`
  return classicSH(SH_ORIGINAL, {
    back, front: front + drift
  })
}

// ── Halloween (approved): the bubble in ghostly white on a Halloween night ───────────────────
function halloween() {
  const c = { bg1: '#2b1a45', bg2: '#0a0611', glow: '#d9ccff', hi: '#ffffff', mid: '#f1f0f8', deep: '#bfbbd6', rim: '#ffffff', bar1: '#4a2f86', bar2: '#2a1650' }
  // A bat in flight: round body with two pointed ears, and wings with scalloped trailing edges
  // (the "fingers"), drawn about 22 wide at scale 1.
  const bat = (x, y, s, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})" fill="#07050b">
    <path d="M0 -1.6 C-1.2 -3.6 -3.4 -4.6 -5.6 -4.2 C-7.8 -3.8 -9.6 -4.6 -11 -6.2 C-10.8 -3.6 -9.6 -1.4 -7.6 -0.2 C-7.4 1.4 -6.4 2.6 -5 3 C-4.8 1.8 -3.8 1 -2.6 1.2 C-2.2 2.4 -1.2 3.2 0 3.4 C1.2 3.2 2.2 2.4 2.6 1.2 C3.8 1 4.8 1.8 5 3 C6.4 2.6 7.4 1.4 7.6 -0.2 C9.6 -1.4 10.8 -3.6 11 -6.2 C9.6 -4.6 7.8 -3.8 5.6 -4.2 C3.4 -4.6 1.2 -3.6 0 -1.6 Z"/>
    <ellipse cx="0" cy="0.4" rx="1.5" ry="2.6"/>
    <path d="M-1.3 -1.4 L-1.1 -3.8 L-0.3 -2.2 Z M1.3 -1.4 L1.1 -3.8 L0.3 -2.2 Z"/>
  </g>`
  let seed = 5
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280)
  let stars = ''
  for (let i = 0; i < 14; i++) stars += `<circle cx="${(rnd() * 100).toFixed(1)}" cy="${(rnd() * 45).toFixed(1)}" r="${(0.25 + rnd() * 0.5).toFixed(2)}" fill="#fff" opacity="${(0.4 + rnd() * 0.5).toFixed(2)}"/>`
  const moon = `<circle cx="79" cy="20" r="14" fill="url(#MOONH)"/><circle cx="79" cy="20" r="9.5" fill="#ffc35c"/><circle cx="79" cy="20" r="9.5" fill="url(#MOONG)"/>
    <circle cx="75.5" cy="17" r="1.8" fill="#e5a243" opacity="0.55"/><circle cx="82" cy="23.5" r="1.3" fill="#e5a243" opacity="0.55"/><circle cx="82.5" cy="16" r="0.9" fill="#e5a243" opacity="0.5"/>`
  const fog = `<path d="M-5 84 Q15 78 32 83 T68 82 T105 80 V100 H-5 Z" fill="#b9a6ff" opacity="0.13"/><path d="M-5 90 Q20 85 40 90 T80 88 T105 89 V100 H-5 Z" fill="#d6ccff" opacity="0.12"/>`
  return classicSH(c, {
    defs: `<radialGradient id="MOONG" cx="0.35" cy="0.35" r="0.8"><stop offset="0" stop-color="#fff3c4" stop-opacity="0.85"/><stop offset="1" stop-color="#ff9a2a" stop-opacity="0"/></radialGradient>
      <radialGradient id="MOONH" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffb347" stop-opacity="0.45"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>`,
    back: stars + moon + bat(18, 22, 0.9, -12) + bat(33, 12, 0.58, 10) + bat(89, 42, 0.55, -16),
    front: fog
  })
}

// ── Apollo Delta's mascot (the astronaut robot of the default icon, 2026-12-18), for every icon ──
// Drawn in its own coordinates, 1024 wide: helmet centre 512,575 (x 102–922, top y 210), visor
// opening x 185–839 / y 415–860, eyes centred at 358,630 and 664,630, mouth at y≈790, antenna
// ball at 512,82, ear pieces at x 40–130 and 894–984, collar at y 925–1010. MASCOT scales it to
// fit the square with room for launcher masks.
const MASCOT = 'translate(512 600) scale(0.84) translate(-512 -600)'
const EYE_L = 358, EYE_R = 664, EYE_Y = 630
/** The happy closed eye: a dome with its bottom pushed up by a smile. */
const happyEye = (cx, s = 1) => `M ${cx - 86 * s} ${EYE_Y + 70 * s} C ${cx - 94 * s} ${EYE_Y - 20 * s} ${cx - 52 * s} ${EYE_Y - 77 * s} ${cx} ${EYE_Y - 77 * s} C ${cx + 52 * s} ${EYE_Y - 77 * s} ${cx + 94 * s} ${EYE_Y - 20 * s} ${cx + 86 * s} ${EYE_Y + 70 * s} Q ${cx} ${EYE_Y - 20 * s} ${cx - 86 * s} ${EYE_Y + 70 * s} Z`
const MOUTH = 'M 405 772 Q 512 846 619 772'
const HELMET = ell(512, 575, 410, 365)
const VISOR = ell(512, 637, 372, 268)
const FACE = ell(512, 637, 328, 224)
const EARS = rrect(40, 470, 92, 276, 46) + rrect(892, 470, 92, 276, 46)
const STALKS = [[230, 46], [296, 44], [360, 124]].map(([y, h]) => pill(86, y, 32, h) + pill(906, y, 32, h)).join('')
const SHOULDERS = 'M 150 1240 Q 160 1010 300 985 L 724 985 Q 864 1010 874 1240 Z'
const COLLAR = rrect(270, 918, 484, 96, 36)

/** A four-pointed sparkle. */
const sparkle = (x, y, r, op = 0.8) => `<path d="M ${x} ${y - r} Q ${x + r * 0.16} ${y - r * 0.16} ${x + r} ${y} Q ${x + r * 0.16} ${y + r * 0.16} ${x} ${y + r} Q ${x - r * 0.16} ${y + r * 0.16} ${x - r} ${y} Q ${x - r * 0.16} ${y - r * 0.16} ${x} ${y - r} Z" fill="#fff" opacity="${op}"/>`

function apolloSvg(s, o = {}) {
  // s: bg (3 stops), body (helmet, 2 stops), visor (the dark ring), eyes, ring (accent colours:
  // collar and helmet trims), orb (antenna ball); optional face (inside the visor; else white),
  // mouth, cheeks, stem (antenna stem).
  // o (all optional): bg — markup replacing the background; noStars; noAntenna; noEyes;
  // back / front / face — markup in the mascot's coordinates, behind it / in front / over the face;
  // mouth — a path replacing the smile; over — markup over everything; outline — draw the robot as
  // lines of that colour; glass — see-through helmet at that opacity; shadow; defs; backdrop.
  const id = 'ad' + uid++
  const face = s.face || '#ffffff'
  const stars = o.noStars ? '' : sparkle(110, 165, 24) + sparkle(905, 845, 28, 0.7) + sparkle(860, 300, 12, 0.6) + `<g fill="#fff"><circle cx="200" cy="330" r="6" opacity="0.6"/><circle cx="830" cy="150" r="7" opacity="0.6"/><circle cx="960" cy="560" r="5" opacity="0.5"/><circle cx="70" cy="620" r="5" opacity="0.45"/></g>`
  const scene = o.bg ? '' : `<circle cx="512" cy="330" r="360" fill="#fff" opacity="0.07"/><circle cx="512" cy="330" r="250" fill="#fff" opacity="0.08"/>
<circle cx="512" cy="640" r="500" fill="none" stroke="#fff" stroke-width="5" opacity="0.22"/>
<path d="M 225 245 Q 300 190 390 170" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity="0.35"/><circle cx="225" cy="245" r="9" fill="#fff" opacity="0.8"/>`
  const fillB = `url(#${id}b)`
  const line = o.outline ? ` stroke="${o.outline}" stroke-width="18" stroke-linejoin="round"` : ''
  const op = o.glass ? ` fill-opacity="${o.glass}"` : ''
  const rim = o.glass ? ` stroke="#fff" stroke-opacity="0.85" stroke-width="10"` : line
  const stem = o.antenna || s.stem || s.visor
  const antenna = o.noAntenna ? '' : `<path d="M 494 300 L 500 150 H 524 L 530 300 Z" fill="${stem}"${line}/><ellipse cx="512" cy="296" rx="52" ry="22" fill="${stem}"/>
<circle cx="512" cy="82" r="76" fill="${o.outline ? s.body[0] : s.orb}"${o.glass ? op + rim : line}/>${o.outline ? '' : `<circle cx="512" cy="82" r="76" fill="url(#${id}orb)"/><ellipse cx="486" cy="54" rx="24" ry="16" fill="#fff" opacity="0.75"/>`}`
  const eyes = o.noEyes ? '' : `<path d="${happyEye(EYE_L)}" fill="${s.eyes}"/><path d="${happyEye(EYE_R)}" fill="${s.eyes}"/>`
  const cheeks = s.cheeks ? `<ellipse cx="262" cy="745" rx="40" ry="22" fill="${s.cheeks}" opacity="0.7"/><ellipse cx="762" cy="745" rx="40" ry="22" fill="${s.cheeks}" opacity="0.7"/>` : ''
  const trims = o.outline ? '' : `<path d="M 168 800 Q 215 900 330 948 L 344 918 Q 238 872 198 788 Z M 856 800 Q 809 900 694 948 L 680 918 Q 786 872 826 788 Z" fill="${s.ring[0]}"/>`
  const collar = `<path d="${COLLAR}" fill="${o.outline ? s.body[0] : s.visor}"${line}/>${o.outline ? '' : `<path d="M 300 946 H 410 L 432 988 H 300 Z M 724 946 H 614 L 592 988 H 724 Z" fill="${s.ring[1]}"/><path d="${rrect(452, 944, 120, 46, 12)}" fill="#000" opacity="0.25"/>`}`
  const shine = o.outline ? '' : `<path d="M 230 430 Q 260 300 380 250" fill="none" stroke="#fff" stroke-width="30" stroke-linecap="round" opacity="${o.glass ? 0.5 : 0.65}"/><circle cx="215" cy="500" r="15" fill="#fff" opacity="${o.glass ? 0.5 : 0.6}"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
<defs><linearGradient id="${id}bg" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="${s.bg[0]}"/><stop offset="0.55" stop-color="${s.bg[1]}"/><stop offset="1" stop-color="${s.bg[2]}"/></linearGradient>
<radialGradient id="${id}h" cx="0.5" cy="0.3" r="0.6"><stop offset="0" stop-color="#fff" stop-opacity="${o.bg ? 0.12 : 0.2}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<linearGradient id="${id}b" x1="0" y1="0" x2="0.2" y2="1"><stop offset="0" stop-color="${s.body[0]}"/><stop offset="1" stop-color="${s.body[1]}"/></linearGradient>
<linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${face}"/><stop offset="1" stop-color="${face}" stop-opacity="${o.outline ? 1 : 0.86}"/></linearGradient>
<radialGradient id="${id}orb" cx="0.38" cy="0.32" r="0.75"><stop offset="0.5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.18"/></radialGradient>
<filter id="${id}sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="14" stdDeviation="22" flood-color="#000" flood-opacity="0.38"/></filter>${o.defs || ''}</defs>
${o.transparent ? '' : `<!--bg-->${o.bg || `<rect width="1024" height="1024" fill="url(#${id}bg)"/>`}<rect width="1024" height="1024" fill="url(#${id}h)"/>${scene}${stars}${o.backdrop || ''}<!--/bg-->`}
<g transform="${MASCOT}"${o.shadow ? ` filter="url(#${id}sh)"` : ''}>
${o.back || ''}
<path d="${SHOULDERS}" fill="${fillB}"${op}${rim}/>
${collar}
<path d="${STALKS}" fill="${s.body[0]}"${op}${rim}/>
<path d="${EARS}" fill="${fillB}"${op}${rim}/>
<path d="M 62 520 V 700 M 962 520 V 700" stroke="#000" stroke-width="14" stroke-linecap="round" opacity="${o.outline ? 0 : 0.08}"/>
${antenna}
<path d="${HELMET}" fill="${fillB}"${op}${rim}/>
${shine}${trims}
<path d="${VISOR}" fill="${s.visor}"${o.outline ? ` stroke="${o.outline}" stroke-width="18"` : ''}/>
<path d="${FACE}" fill="url(#${id}f)"${o.glass ? ` fill-opacity="${s.face ? Math.min(1, o.glass + 0.35) : 0.94}"` : ''}/>
${eyes}
<path d="${o.mouth || MOUTH}" fill="none" stroke="${s.mouth || s.visor}" stroke-width="24" stroke-linecap="round"/>
${cheeks}${o.face || ''}
${o.front || ''}
</g>${o.over || ''}</svg>`
}

// ── Apollo Delta's themed sets (original artwork, all built on the astronaut robot) ────────────
const rng = (seed) => () => ((seed = (seed * 9301 + 49297) % 233280) / 233280)
/** Horizontal flag stripes filling the square. */
const stripes = (cols) => cols.map((c, i) => `<rect x="0" y="${(1024 * i / cols.length).toFixed(1)}" width="1024" height="${(1024 / cols.length + 1).toFixed(1)}" fill="${c}"/>`).join('')
const PINK = '#e0448c'
const WHITE_BOT = { bg: ['#000', '#000', '#000'], body: ['#ffffff', '#dcdcf0'], visor: '#3b3480', eyes: PINK, ring: ['#f07a2e', '#ff9a4a'], orb: '#ffffff' }
const PRIDE = [
  ['Rainbow', ['#e40303', '#ff8c00', '#ffed00', '#008026', '#004dff', '#750787']],
  ['Trans', ['#5bcefa', '#f5a9b8', '#ffffff', '#f5a9b8', '#5bcefa']],
  ['Bi', ['#d60270', '#d60270', '#9b4f96', '#0038a8', '#0038a8']],
  ['Pan', ['#ff218c', '#ffd800', '#21b1ff']],
  ['Lesbian', ['#d52d00', '#ff9a56', '#ffffff', '#d362a4', '#a30262']],
  ['Nonbinary', ['#fcf434', '#ffffff', '#9c59d1', '#2c2c2c']],
  ['Ace', ['#000000', '#a3a3a3', '#ffffff', '#800080']]
]
function progress() {
  // Rainbow stripes with the chevron of the Progress flag on the left.
  const ch = ['#000000', '#613915', '#5bcefa', '#f5a9b8', '#ffffff']
  const chev = ch.map((c, i) => { const w = 470 - i * 80; return `<path d="M${-80 - i * 80} 0 L${w} 512 L${-80 - i * 80} 1024 Z" fill="${c}"/>` }).join('')
  return apolloSvg(WHITE_BOT, { bg: stripes(PRIDE[0][1]) + chev, noStars: true, shadow: true })
}
const pride = () => [
  ...PRIDE.map(([name, cols]) => ({ id: `pride-${slug(name)}`, name, group: 'Pride', svg: apolloSvg(WHITE_BOT, { bg: stripes(cols), noStars: true, shadow: true }) })),
  { id: 'pride-progress', name: 'Progress', group: 'Pride', svg: progress() }
]

// Accessories, in the mascot's coordinates (helmet top y≈210; at x 300 it's y≈263).
const santaHat = `<path d="M 290 300 Q 320 90 520 40 Q 720 0 830 150 Q 740 120 700 180 Q 690 240 734 300 Z" fill="#d8262e"/><path d="M 520 40 Q 680 10 780 100 Q 680 110 600 190 Z" fill="#ff5a5f" opacity="0.5"/>
<path d="${rrect(262, 250, 500, 100, 50)}" fill="#fff"/><circle cx="842" cy="160" r="62" fill="#fff"/>`
const crown = `<path d="M 352 330 L 330 110 L 432 210 L 512 70 L 592 210 L 694 110 L 672 330 Z" fill="#ffc83a" stroke="#c98a10" stroke-width="14" stroke-linejoin="round"/>
<rect x="346" y="286" width="332" height="56" rx="16" fill="#e8a820"/><circle cx="512" cy="250" r="26" fill="#e23a6e"/><circle cx="420" cy="290" r="16" fill="#3ad0ff"/><circle cx="604" cy="290" r="16" fill="#3ad0ff"/>
<circle cx="330" cy="110" r="20" fill="#ffe08a"/><circle cx="512" cy="70" r="22" fill="#ffe08a"/><circle cx="694" cy="110" r="20" fill="#ffe08a"/>`
const partyHat = `<path d="M 392 290 L 512 0 L 632 290 Z" fill="#ff5cb0"/><path d="M 452 145 L 572 145 L 588 190 L 436 190 Z M 418 236 L 606 236 L 618 270 L 406 270 Z" fill="#ffe14a"/>
<circle cx="512" cy="0" r="42" fill="#5ce1ff"/>`
const lens = (cx) => `M ${cx - 118} 588 Q ${cx - 118} 562 ${cx - 92} 562 H ${cx + 92} Q ${cx + 118} 562 ${cx + 114} 592 L ${cx + 102} 664 Q ${cx + 94} 706 ${cx + 52} 706 H ${cx - 52} Q ${cx - 94} 706 ${cx - 104} 664 Z`
const shades = `<path d="${lens(EYE_L)} ${lens(EYE_R)}" fill="#0b0b12"/><path d="M 470 590 H 554" stroke="#0b0b12" stroke-width="22"/>
<path d="M ${EYE_L - 80} 580 L ${EYE_L - 36} 580 L ${EYE_L - 78} 640 Z M ${EYE_R - 80} 580 L ${EYE_R - 36} 580 L ${EYE_R - 78} 640 Z" fill="#fff" opacity="0.5"/>`
const headphonesBack = `<path d="M 70 640 Q 60 110 512 96 Q 964 110 954 640" fill="none" stroke="#24242e" stroke-width="58" stroke-linecap="round"/>`
const headphonesFront = `<path d="${rrect(10, 452, 150, 312, 72)}" fill="#ff4f6a"/><path d="${rrect(864, 452, 150, 312, 72)}" fill="#ff4f6a"/>
<path d="${rrect(34, 490, 34, 150, 17)}" fill="#fff" opacity="0.4"/><path d="${rrect(888, 490, 34, 150, 17)}" fill="#fff" opacity="0.4"/>`
// A gold sun visor pulled down over the face, reflecting a little planet.
const sunVisor = `<defs><linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1a8"/><stop offset="0.45" stop-color="#f2b431"/><stop offset="1" stop-color="#a8650c"/></linearGradient></defs>
<path d="${FACE}" fill="url(#gold)"/><path d="M 250 560 Q 330 450 470 430" fill="none" stroke="#fff" stroke-width="26" stroke-linecap="round" opacity="0.7"/>
<circle cx="680" cy="700" r="62" fill="#ff7a4a" opacity="0.85"/><path d="M 600 715 Q 680 670 770 680" fill="none" stroke="#ffd0a8" stroke-width="12" stroke-linecap="round" opacity="0.9"/>`
const topHat = `<ellipse cx="512" cy="282" rx="250" ry="52" fill="#15151c"/><rect x="382" y="20" width="260" height="262" rx="22" fill="#1d1d26"/><rect x="382" y="200" width="260" height="50" fill="#d8262e"/><rect x="400" y="36" width="34" height="200" rx="17" fill="#fff" opacity="0.12"/>`

function space(seed, bg = '#0b0b24') {
  const r = rng(seed)
  let d = `<rect width="1024" height="1024" fill="${bg}"/><circle cx="820" cy="210" r="250" fill="#7b5cff" opacity="0.18"/><circle cx="210" cy="860" r="300" fill="#ff5cf0" opacity="0.12"/>`
  for (let i = 0; i < 70; i++) d += `<circle cx="${(r() * 1024).toFixed(0)}" cy="${(r() * 1024).toFixed(0)}" r="${(1.5 + r() * 4).toFixed(1)}" fill="#fff" opacity="${(0.35 + r() * 0.6).toFixed(2)}"/>`
  return d + `<circle cx="870" cy="160" r="70" fill="#ff9e5c"/><path d="M 780 190 Q 870 120 964 132" fill="none" stroke="#ffd0a8" stroke-width="12" stroke-linecap="round"/>`
}
const accessories = () => [
  { id: 'acc-shades', name: 'Shades', group: 'Accessories', svg: apolloSvg({ ...AD_DEFAULT, bg: ['#ffc46b', '#ff7a5c', '#e2366f'] }, { face: shades }) },
  { id: 'acc-headphones', name: 'Headphones', group: 'Accessories', svg: apolloSvg({ ...AD_DEFAULT, bg: ['#5ce1ff', '#2f8bff', '#2a3fc4'] }, { back: headphonesBack, front: headphonesFront }) },
  { id: 'acc-crown', name: 'Royal', group: 'Accessories', svg: apolloSvg({ ...AD_DEFAULT, bg: ['#c39bff', '#7a3fe0', '#3e1490'] }, { noAntenna: true, front: crown }) },
  { id: 'acc-tophat', name: 'Dapper', group: 'Accessories', svg: apolloSvg({ ...AD_DEFAULT, bg: ['#6fd49a', '#2a8a6a', '#0f4a44'] }, { noAntenna: true, front: topHat }) },
  { id: 'acc-astronaut', name: 'Sun Visor', group: 'Accessories', svg: apolloSvg(AD_DEFAULT, { bg: space(7), noStars: true, noEyes: true, mouth: 'M 0 0', face: sunVisor }) }
]

function snow(seed, n, maxY = 1024) {
  const r = rng(seed)
  let d = ''
  for (let i = 0; i < n; i++) d += `<circle cx="${(r() * 1024).toFixed(0)}" cy="${(r() * maxY).toFixed(0)}" r="${(4 + r() * 9).toFixed(1)}" fill="#fff" opacity="${(0.5 + r() * 0.5).toFixed(2)}"/>`
  return d
}
const heart = (x, y, s, c, op = 1, rot = 0) => `<path transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" d="M0 30 C -40 0 -40 -32 -18 -36 C -6 -38 0 -28 0 -22 C 0 -28 6 -38 18 -36 C 40 -32 40 0 0 30 Z" fill="${c}" opacity="${op}"/>`
function fireworks() {
  const burst = (x, y, r, c) => { let d = ''; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; d += `<path d="M${(x + Math.cos(a) * r * 0.35).toFixed(0)} ${(y + Math.sin(a) * r * 0.35).toFixed(0)} L${(x + Math.cos(a) * r).toFixed(0)} ${(y + Math.sin(a) * r).toFixed(0)}" stroke="${c}" stroke-width="10" stroke-linecap="round"/><circle cx="${(x + Math.cos(a) * r * 1.12).toFixed(0)}" cy="${(y + Math.sin(a) * r * 1.12).toFixed(0)}" r="7" fill="${c}"/>` } return d }
  return burst(170, 170, 110, '#ffd45c') + burst(860, 150, 100, '#ff5cb0') + burst(900, 520, 70, '#5ce1ff') + burst(120, 540, 60, '#7dff9a')
}
const holidays = () => [
  { id: 'holiday-christmas', name: 'Christmas', group: 'Holidays', svg: apolloSvg({ ...AD_DEFAULT, bg: ['#2a4aa8', '#13235a', '#070d26'] }, { noStars: true, noAntenna: true, backdrop: snow(3, 46), front: santaHat, over: `<path d="M0 940 Q 150 890 300 930 Q 460 970 620 922 Q 800 880 1024 930 V1024 H0 Z" fill="#f2f7ff"/>` }) },
  { id: 'holiday-halloween', name: 'Halloween', group: 'Holidays', svg: apolloSvg({ bg: ['#4a2a6a', '#1d0f33', '#0a0611'], body: ['#ff9a2a', '#e0620e'], visor: '#2a1206', face: '#2a1206', eyes: '#ffe14a', ring: ['#7dff6a', '#b0ff8a'], orb: '#7dff6a', mouth: '#ffe14a', stem: '#3d7a1e' }, { noStars: true, backdrop: `<circle cx="840" cy="170" r="100" fill="#ffd27a" opacity="0.9"/><circle cx="810" cy="150" r="16" fill="#e5a243" opacity="0.5"/>` }) },
  { id: 'holiday-valentines', name: "Valentine's", group: 'Holidays', svg: apolloSvg({ bg: ['#ffc3d9', '#ff6f9e', '#d9306a'], body: ['#ffffff', '#ffe6f0'], visor: '#7a1840', eyes: '#ff3d74', ring: ['#ff3d74', '#ff8fb0'], orb: '#ff3d74', cheeks: '#ff9ab8' }, { noStars: true, backdrop: heart(140, 200, 2.2, '#fff', 0.5, -14) + heart(880, 190, 1.6, '#fff', 0.45, 12) + heart(900, 840, 2.4, '#fff', 0.35, 18) + heart(120, 840, 1.4, '#fff', 0.45, -10), noEyes: true, face: heart(EYE_L, EYE_Y, 2.6, '#ff3d74') + heart(EYE_R, EYE_Y, 2.6, '#ff3d74') }) },
  { id: 'holiday-newyear', name: 'New Year', group: 'Holidays', svg: apolloSvg({ ...AD_DEFAULT, bg: ['#3a3a7a', '#14143a', '#06061a'] }, { noStars: true, noAntenna: true, backdrop: fireworks(), front: partyHat }) }
]

const terminal = { bg: ['#041a0a', '#020d05', '#000000'], body: ['#3dff7a', '#14a844'], visor: '#021006', face: '#021006', eyes: '#9dffb8', mouth: '#9dffb8', ring: ['#14a844', '#3dff7a'], orb: '#9dffb8' }
const scan = () => { let d = ''; for (let y = 0; y < 1024; y += 12) d += `<rect y="${y}" width="1024" height="5" fill="#000" opacity="0.28"/>`; return d }
// Glass packs: a see-through robot over soft blurred colour.
const blobs = (cols, seed) => {
  const r = rng(seed)
  return `<g filter="url(#blur)">${cols.map((c, i) => `<circle cx="${(150 + r() * 724).toFixed(0)}" cy="${(150 + r() * 724).toFixed(0)}" r="${(220 + r() * 160).toFixed(0)}" fill="${c}" opacity="0.9"/>`).join('')}</g>`
}
const BLUR = `<filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="90"/></filter>`
const FROSTED = [
  ['Frost', ['#7fc6ff', '#4a72ea', '#6a3bd6'], ['#5ce1ff', '#b083ff', '#ffd45c']],
  ['Peach', ['#ffc49a', '#ff8a6b', '#e2507a'], ['#ffe08a', '#ff6fae', '#ffb36b']],
  ['Lagoon', ['#7ff0d0', '#1fbf9f', '#0d6f73'], ['#a5ffe1', '#2fd0e0', '#e8ff8a']],
  ['Orchid', ['#d2b0ff', '#9a5cff', '#5a1fcf'], ['#ff9cf6', '#7b5cff', '#5ce1ff']],
  ['Cinder', ['#ff9a6b', '#e8452c', '#8a1a2a'], ['#ffd45c', '#ff5a2a', '#ff6fae']],
  ['Glacier', ['#d8f4ff', '#8fd0ff', '#4a8ae0'], ['#ffffff', '#5ce1ff', '#b8c8ff']],
  ['Meadow', ['#b8f28a', '#4fbf5a', '#1a6a3a'], ['#fff35c', '#7dff9a', '#2fd0e0']],
  ['Smoke', ['#9aa0b4', '#5a6074', '#2a2e3a'], ['#c8d0dc', '#8a92a8', '#ffffff']]
]
const FROST_BOT = { body: ['#ffffff', '#ffffff'], visor: '#2a2660', eyes: PINK, ring: ['#ffffff', '#ffffff'], orb: '#ffffff' }
const frosted = () => FROSTED.map(([name, bg, glow], i) => ({
  id: `frost-${slug(name)}`, name, group: 'Frosted',
  svg: apolloSvg({ ...FROST_BOT, bg }, { glass: 0.42, noStars: true, defs: BLUR, backdrop: blobs(glow, 20 + i), shadow: true })
}))
const CRYSTAL = [
  ['Prism', ['#ff5cf0', '#5ce1ff', '#fff35c'], '#5ce1ff'],
  ['Aurora', ['#5cffa8', '#2f8bff', '#b083ff'], '#7dffc4'],
  ['Ruby', ['#ff3b5c', '#ff8a3d', '#9a1f6a'], '#ff6b8a'],
  ['Sapphire', ['#2f6bff', '#5ce1ff', '#3a2bc4'], '#8fd0ff'],
  ['Topaz', ['#ffb020', '#ffe14a', '#ff6a2a'], '#ffe08a'],
  ['Amethyst', ['#9a5cff', '#ff5cf0', '#4a1fae'], '#d0a8ff']
]
const CRYSTAL_BOT = { bg: ['#12121e', '#0a0a12', '#040408'], body: ['#ffffff', '#cfd6ff'], visor: '#05050c', face: '#05050c' }
const crystal = () => CRYSTAL.map(([name, glow, eye], i) => ({
  id: `crystal-${slug(name)}`, name, group: 'Crystal',
  svg: apolloSvg({ ...CRYSTAL_BOT, eyes: eye, mouth: eye, ring: [glow[0], glow[1]], orb: eye }, { glass: 0.22, noStars: true, defs: BLUR, backdrop: blobs(glow, 40 + i) })
}))

// ── Moods: the robot's face, changed (eyes at 358 / 664, y 630; visor opening x 185–839) ─────
const eyePair = (fn) => fn(EYE_L) + fn(EYE_R)
const MOODS = [
  ['Sleepy', eyePair((x) => `<path d="M ${x - 72} 640 Q ${x} 700 ${x + 72} 640" fill="none" stroke="${PINK}" stroke-width="26" stroke-linecap="round"/>`), `<g fill="#fff" font-family="Arial Rounded MT Bold, Arial, sans-serif" font-weight="800"><text x="760" y="300" font-size="120">z</text><text x="850" y="210" font-size="86" opacity="0.8">z</text><text x="915" y="140" font-size="60" opacity="0.6">z</text></g>`, ['#6a7be6', '#2f2f8a', '#151540'], null],
  ['Wink', `<path d="${happyEye(EYE_L)}" fill="${PINK}"/><path d="M ${EYE_R - 74} 660 Q ${EYE_R} 570 ${EYE_R + 74} 660" fill="none" stroke="${PINK}" stroke-width="26" stroke-linecap="round"/>`, '', ['#ffc46b', '#ff7a5c', '#d9367a'], 'M 405 772 Q 540 850 640 750'],
  ['Starstruck', eyePair((x) => `<path transform="translate(${x} ${EYE_Y}) scale(3.4)" d="M0 -26 L7.6 -8 L27 -8 L11.6 4 L17 23 L0 12 L-17 23 L-11.6 4 L-27 -8 L-7.6 -8 Z" fill="#ffb020"/>`), '', ['#c39bff', '#7a3fe0', '#3e1490'], 'M 430 770 Q 512 870 594 770 Z'],
  ['Grumpy', eyePair((x) => `<ellipse cx="${x}" cy="650" rx="56" ry="44" fill="#e8453a"/>`) + `<path d="M 250 548 L 410 592 M 774 548 L 614 592" stroke="#3b3480" stroke-width="26" stroke-linecap="round"/>`, '', ['#ff8a55', '#c8302a', '#6a121a'], 'M 420 808 Q 512 748 604 808'],
  ['Dizzy', eyePair((x) => `<path transform="translate(${x} ${EYE_Y}) scale(2.3)" d="M 0 0 m -4 0 a 4 4 0 1 1 8 0 a 10 10 0 1 1 -18 0 a 16 16 0 1 1 30 0 a 22 22 0 1 1 -42 0" fill="none" stroke="#1fbf8f" stroke-width="7" stroke-linecap="round"/>`), '', ['#6ff0c0', '#1fbf8f', '#0d5d63'], 'M 440 790 Q 476 760 512 790 Q 548 820 584 790'],
  ['Cyclops', `<ellipse cx="512" cy="620" rx="112" ry="118" fill="#3ec6ff"/><circle cx="512" cy="620" r="52" fill="#141a3a"/><circle cx="540" cy="590" r="22" fill="#fff"/>`, '', ['#6fd47a', '#2e8a4a', '#123d2a'], null]
]
const moods = () => MOODS.map(([name, face, over, bg, mouth]) => ({
  id: `mood-${slug(name)}`, name, group: 'Moods',
  svg: apolloSvg({ ...AD_DEFAULT, bg }, { noEyes: true, face, over, ...(mouth ? { mouth } : {}) })
}))

// ── Remix: costumes and patterns ───────────────────────────────────────────────────────────
const halo = `<ellipse cx="512" cy="110" rx="190" ry="48" fill="none" stroke="#ffe27a" stroke-width="34"/><ellipse cx="512" cy="110" rx="190" ry="48" fill="none" stroke="#fff6c4" stroke-width="10" opacity="0.8"/>`
const horns = `<path d="M 380 290 Q 300 180 340 40 Q 410 170 470 240 Z M 644 290 Q 724 180 684 40 Q 614 170 554 240 Z" fill="#ff3b3b" stroke="#a01818" stroke-width="10" stroke-linejoin="round"/>`
const ears = `<path d="M 300 330 L 262 60 L 470 230 Z M 724 330 L 762 60 L 554 230 Z" fill="#ffffff" stroke="#dcdcf0" stroke-width="12" stroke-linejoin="round"/><path d="M 306 290 L 290 120 L 424 232 Z M 718 290 L 734 120 L 600 232 Z" fill="#ff9ab8"/>`
const whiskers = `<path d="M 250 730 L 160 708 M 250 760 L 156 772 M 774 730 L 864 708 M 774 760 L 868 772" stroke="#3b3480" stroke-width="12" stroke-linecap="round"/>`
const scallops = (x0, x1, y, n) => { let d = ''; const w = (x1 - x0) / n; for (let i = n - 1; i >= 0; i--) d += ` Q ${(x0 + w * (i + 0.5)).toFixed(0)} ${y - 50} ${(x0 + w * i).toFixed(0)} ${y}`; return d }
const ghostSheet = `<path d="M 40 1000 Q 30 300 512 120 Q 994 300 984 1000${scallops(40, 984, 1000, 8)} Z" fill="#f4f2ff" opacity="0.95"/>
<ellipse cx="400" cy="560" rx="52" ry="70" fill="#1a1233"/><ellipse cx="624" cy="560" rx="52" ry="70" fill="#1a1233"/><ellipse cx="512" cy="720" rx="36" ry="46" fill="#1a1233"/>`
function wrapped() {
  let st = '<rect width="1024" height="1024" fill="#d8262e"/>'
  for (let i = -1024; i < 2048; i += 120) st += `<path d="M ${i} 0 L ${i + 1024} 1024" stroke="#ffffff" stroke-width="34" opacity="0.9"/><path d="M ${i + 60} 0 L ${i + 1084} 1024" stroke="#2e8a4a" stroke-width="16"/>`
  return st + `<rect x="472" y="0" width="80" height="1024" fill="#ffd45c"/>`
}
const bow = `<path d="M 512 190 Q 390 60 330 170 Q 360 260 512 205 Q 664 260 694 170 Q 634 60 512 190 Z" fill="#ffd45c" stroke="#d99a10" stroke-width="12" stroke-linejoin="round"/><circle cx="512" cy="196" r="38" fill="#ffe27a" stroke="#d99a10" stroke-width="10"/>`
const gloss = `<path d="M 0 0 H 1024 V 420 Q 512 560 0 420 Z" fill="#fff" opacity="0.28"/>`
const remix = () => [
  { id: 'remix-halo', name: 'Angel', group: 'Remix', svg: apolloSvg({ ...AD_DEFAULT, bg: ['#aedaff', '#6f8bff', '#5a4bd6'] }, { noAntenna: true, front: halo }) },
  { id: 'remix-horns', name: 'Mischief', group: 'Remix', svg: apolloSvg({ ...AD_DEFAULT, bg: ['#6a1f32', '#2a0a14', '#0a0206'], eyes: '#ff3b3b', ring: ['#ff3b3b', '#ff8a8a'] }, { noAntenna: true, front: horns }) },
  { id: 'remix-kitty', name: 'Kitty', group: 'Remix', svg: apolloSvg({ ...AD_DEFAULT, bg: ['#ffd8ea', '#ff9fc6', '#e2569a'], eyes: '#2fae6a', cheeks: '#ff9ab8' }, { noAntenna: true, back: ears, face: whiskers }) },
  { id: 'remix-ghost', name: 'Boo', group: 'Remix', svg: apolloSvg({ ...AD_DEFAULT, bg: ['#4a3f7a', '#1d1640', '#0a0618'] }, { noAntenna: true, front: ghostSheet }) },
  { id: 'remix-wrapped', name: 'Gift Wrap', group: 'Remix', svg: apolloSvg(AD_DEFAULT, { bg: wrapped(), noStars: true, noAntenna: true, front: bow, shadow: true }) },
  { id: 'remix-glossy', name: 'Gloss', group: 'Remix', svg: apolloSvg({ ...AD_DEFAULT, bg: ['#8fe8ff', '#2a9cff', '#1a4fd6'] }, { noStars: true, over: gloss }) }
]

// ── Two-Tone: a coloured robot on a pale ground ────────────────────────────────────────────
const TWO_TONE = [
  ['Teal', '#e2fbf7', ['#2fd0c0', '#0f8f8a'], '#06302e'],
  ['Peach', '#fff0e6', ['#ffab7a', '#ff7350'], '#4a1a10'],
  ['Lime', '#f2ffe0', ['#a8e83a', '#5fae1a'], '#1a3008'],
  ['Berry', '#fbe8f4', ['#e84a9a', '#a8236a'], '#3a0a24'],
  ['Cobalt', '#e6ecff', ['#4b6bff', '#2a2bb4'], '#0a0c3a'],
  ['Tangerine', '#fff4e0', ['#ffb020', '#ff7a10'], '#3a2000']
]
const twoTone = () => TWO_TONE.map(([name, ground, body, visor]) => ({
  id: `two-${slug(name)}`, name, group: 'Two-Tone',
  svg: apolloSvg({ bg: [ground, ground, ground], body, visor, face: ground, eyes: body[1], mouth: visor, ring: [visor, visor], orb: body[0], stem: visor }, { noStars: true, bg: `<rect width="1024" height="1024" fill="${ground}"/>` })
}))

// More glass: the angel and the kitty in frosted glass.
const glassMore = () => [
  { id: 'frost-halo', name: 'Angel Frost', group: 'Frosted', svg: apolloSvg({ ...FROST_BOT, bg: ['#aedaff', '#6f8bff', '#5a4bd6'] }, { glass: 0.42, noStars: true, noAntenna: true, defs: BLUR, backdrop: blobs(['#fff6c4', '#b083ff', '#5ce1ff'], 61), front: halo, shadow: true }) },
  { id: 'crystal-kitty', name: 'Crystal Kitty', group: 'Crystal', svg: apolloSvg({ ...CRYSTAL_BOT, eyes: '#9dffb8', mouth: '#9dffb8', ring: ['#ff5cf0', '#ff9cf6'], orb: '#ff9cf6' }, { glass: 0.22, noStars: true, noAntenna: true, defs: BLUR, backdrop: blobs(['#ff5cf0', '#7b5cff', '#5cffa8'], 71), back: ears.replaceAll('#ffffff', 'rgba(255,255,255,0.35)') }) }
]

const flat = (c) => `<rect width="1024" height="1024" fill="${c}"/>`
const minimal = () => [
  { id: 'min-glyph', name: 'Glyph', group: 'Minimal', svg: apolloSvg({ bg: ['#4a5cf0', '#4a5cf0', '#4a5cf0'], body: ['#ffffff', '#ffffff'], visor: '#ffffff', face: '#4a5cf0', eyes: '#ffffff', mouth: '#ffffff', ring: ['#ffffff', '#ffffff'], orb: '#ffffff', stem: '#ffffff' }, { noStars: true, bg: flat('#4a5cf0') }) },
  { id: 'min-outline', name: 'Outline', group: 'Minimal', svg: apolloSvg({ bg: ['#101218', '#101218', '#101218'], body: ['#101218', '#101218'], visor: '#101218', face: '#101218', eyes: '#ffffff', mouth: '#ffffff', ring: ['#ffffff', '#ffffff'], orb: '#ffffff' }, { noStars: true, bg: flat('#101218'), outline: '#ffffff', antenna: '#101218' }) },
  { id: 'min-paperwhite', name: 'Paper', group: 'Minimal', svg: apolloSvg({ bg: ['#f6f4ef', '#f6f4ef', '#f6f4ef'], body: ['#f6f4ef', '#f6f4ef'], visor: '#f6f4ef', face: '#f6f4ef', eyes: '#1a1a1a', mouth: '#1a1a1a', ring: ['#1a1a1a', '#1a1a1a'], orb: '#1a1a1a' }, { noStars: true, bg: flat('#f6f4ef'), outline: '#1a1a1a', antenna: '#f6f4ef' }) },
  { id: 'min-terminal', name: 'Terminal', group: 'Minimal', svg: apolloSvg(terminal, { noStars: true, bg: flat('#020d05'), over: scan() + `<rect width="1024" height="1024" fill="url(#vig)"/>`, defs: `<radialGradient id="vig" cx="0.5" cy="0.5" r="0.7"><stop offset="0.6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.6"/></radialGradient>` }) },
  { id: 'min-blackout', name: 'Blackout', group: 'Minimal', svg: apolloSvg({ bg: ['#1c1c22', '#0c0c0e', '#000000'], body: ['#2a2a30', '#18181c'], visor: '#000000', face: '#111114', eyes: '#ff3b3b', mouth: '#ff3b3b', ring: ['#3a3a42', '#2a2a30'], orb: '#ff3b3b', stem: '#000000' }, { noStars: true }) }
]

// The default (the user's picture, assets/src/icon-default.png) is drawn as is when the renderer
// passes it in; this is the same robot in vector, for the art-only and monochrome layers.
const AD_DEFAULT = { bg: ['#3fb2f5', '#4a72ea', '#6a3bd6'], body: ['#ffffff', '#dcdcf0'], visor: '#3b3480', eyes: PINK, ring: ['#f07a2e', '#ff9a4a'], orb: '#ffffff' }
const pictureSvg = (dataUrl) => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 1024 1024"><image width="1024" height="1024" href="${dataUrl}" xlink:href="${dataUrl}"/></svg>`
const WL_DEFAULT = { bg: ['#ff6271', '#e23a4e', '#a5172c'], fg: '#ffffff' }

// ── The catalogue: every icon each app offers, by group (ids are stored in settings) ──────────
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-')
const artStyles = (app) => STYLES.map((s) => ({ id: `art-${s.id}`, name: s.name, group: 'Art Styles', svg: RENDER[s.id](app, P[s.id][app.id]) }))
const CATALOGUE = {
  streamhub: () => [
    ...SH_COLOURS.map(([name, c]) => ({ id: `color-${slug(name)}`, name, group: 'Colours', svg: classicSH(c, { flat: true }) })),
    ...artStyles(APPS[0]),
    { id: 'holiday-christmas', name: 'Christmas', group: 'Holidays', svg: christmas() },
    { id: 'holiday-halloween', name: 'Halloween', group: 'Holidays', svg: halloween() }
  ],
  apollo: () => [
    { id: 'default', name: 'Delta', group: 'Colours', svg: window.DEFAULT_ICON ? pictureSvg(window.DEFAULT_ICON) : apolloSvg(AD_DEFAULT) },
    ...AD_COLOURS.map(([name, c]) => ({ id: name === 'Daylight' ? 'light' : slug(name), name, group: 'Colours', svg: apolloSvg(c) })),
    ...artStyles(APPS[1]),
    ...frosted(),
    ...crystal(),
    ...glassMore(),
    ...moods(),
    ...remix(),
    ...twoTone(),
    ...accessories(),
    ...holidays(),
    ...pride(),
    ...minimal()
  ],
  watchlist: () => [
    { id: 'default', name: 'Cinema', group: 'Colours', svg: classicWL(WL_DEFAULT) },
    ...WL_COLOURS.map(([name, c]) => ({ id: `color-${slug(name)}`, name, group: 'Colours', svg: classicWL(c) })),
    ...artStyles(APPS[2])
  ]
}
window.CATALOGUE = CATALOGUE
