// Renders the app's own icon into every size the apps need. Run with Electron:
//   desktop/node_modules/.bin/electron scripts/render-icons.cjs
// The icon is the picture in assets/src/icon-default.png (full-bleed, 1024 px; chosen 2026-12-18).
// Layers that need the robot on its own (Android's themed monochrome icon, the tray, the splash)
// use the same robot drawn in vector by scripts/app-icons/icon-art.js.
// The alternate icons (Settings → App Icon) are rendered separately:
//   DEFAULT_ICON=assets/src/icon-default.png desktop/node_modules/.bin/electron scripts/app-icons/render-icons.cjs apollo assets/app-icons
const { app, BrowserWindow } = require('electron')
const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')

const root = path.join(__dirname, '..')
const a = (p) => path.join(root, p)
const picture = 'data:image/png;base64,' + fs.readFileSync(a('assets/src/icon-default.png')).toString('base64')

app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, frame: false, transparent: true, webPreferences: { offscreen: true }, width: 1024, height: 1024 })
  await win.loadURL('data:text/html,<meta charset="utf-8"><body></body>')
  await win.webContents.executeJavaScript(fs.readFileSync(path.join(__dirname, 'app-icons/icon-art.js'), 'utf8') + ';0')
  const robot = await win.webContents.executeJavaScript('apolloSvg(AD_DEFAULT, { transparent: true })')
  const robotSrc = 'data:image/svg+xml;base64,' + Buffer.from(robot).toString('base64')

  /** Draws on a size×size canvas in the page and writes the PNG. kind: picture | mac | android | robot | mono. */
  async function render(kind, size, file, scale = 1) {
    const png = await win.webContents.executeJavaScript(`(async () => {
      const load = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i }
      const size = ${size}, scale = ${scale}, kind = ${JSON.stringify(kind)}
      const c = document.createElement('canvas'); c.width = c.height = size
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'
      if (kind === 'picture') g.drawImage(await load(${JSON.stringify(picture)}), 0, 0, size, size)
      else if (kind === 'mac') {
        // Apple's grid: an 824 px rounded square in the 1024 canvas, with a soft shadow.
        const s = size / 1024, x = 100 * s, r = 185 * s, d = 824 * s
        const shape = () => { g.beginPath(); g.roundRect(x, x, d, d, r) }
        g.save(); g.shadowColor = 'rgba(0,0,0,0.3)'; g.shadowBlur = 20 * s; g.shadowOffsetY = 10 * s; shape(); g.fillStyle = '#000'; g.fill(); g.restore()
        g.save(); shape(); g.clip(); g.drawImage(await load(${JSON.stringify(picture)}), x, x, d, d); g.restore()
      } else if (kind === 'android') {
        // Adaptive-icon background layer: launchers show only its middle part, so the picture is
        // drawn smaller (scale) over a gradient of its own edge colours. Its top and sides fade into
        // the gradient. The picture stops at the robot's collar, so the rest of the collar and a
        // torso are drawn below it (in the picture's colours) down to the edge, or the robot would
        // have no body.
        const img = await load(${JSON.stringify(picture)})
        // Raised a little (top), so the circle a launcher cuts shows the robot's shoulders too.
        const d = Math.round(size * scale), o = Math.round((size - d) / 2), top = Math.round(o - size * 0.02), h = size - top, f = d * 0.08
        const t = document.createElement('canvas'); t.width = d; t.height = h
        const tg = t.getContext('2d')
        // Below the picture, in its coordinates (1024 wide): the torso carries on from its bottom
        // edge (x 205–819 there), shaded like that row.
        tg.save(); tg.scale(d / 1024, d / 1024)
        const torso = tg.createLinearGradient(205, 0, 819, 0)
        for (const [x, c] of [[205, '#d2dbf2'], [258, '#eaeaf4'], [370, '#d8dbec'], [500, '#b6b3d4'], [630, '#d2d3e8'], [760, '#e6e8f3'], [819, '#cfdbf4']]) torso.addColorStop((x - 205) / 614, c)
        tg.fillStyle = torso
        tg.beginPath(); tg.moveTo(205, 1020); tg.bezierCurveTo(180, 1100, 166, 1200, 160, 1400); tg.lineTo(864, 1400); tg.bezierCurveTo(858, 1200, 844, 1100, 819, 1020); tg.closePath(); tg.fill()
        const shade = tg.createLinearGradient(0, 1020, 0, 1400)
        shade.addColorStop(0, 'rgba(40,30,110,0)'); shade.addColorStop(1, 'rgba(40,30,110,0.22)')
        tg.fillStyle = shade; tg.fill()
        tg.strokeStyle = '#9390bc'; tg.lineWidth = 7; tg.beginPath(); tg.moveTo(510, 1018); tg.lineTo(510, 1400); tg.stroke()
        tg.restore()
        tg.drawImage(img, 0, 0, d, d)
        const px = (x, y) => { const p = tg.getImageData(x, y, 1, 1).data; return 'rgb(' + p[0] + ',' + p[1] + ',' + p[2] + ')' }
        const bg = g.createLinearGradient(0, 0, 0, size)
        bg.addColorStop(0, px(4, 4)); bg.addColorStop(0.5, px(4, d / 2)); bg.addColorStop(1, px(4, d - 4))
        g.fillStyle = bg; g.fillRect(0, 0, size, size)
        tg.globalCompositeOperation = 'destination-in'
        for (const [x0, y0, x1, y1, len] of [[0, 0, d, 0, d], [d, 0, 0, 0, d], [0, 0, 0, h, h]]) {
          const e = tg.createLinearGradient(x0, y0, x1, y1)
          e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(f / len, '#000'); e.addColorStop(1, '#000')
          tg.fillStyle = e; tg.fillRect(0, 0, d, h)
        }
        g.drawImage(t, o, top)
      } else {
        const d = size * scale, o = (size - d) / 2
        g.drawImage(await load(${JSON.stringify(robotSrc)}), o, o, d, d)
        if (kind === 'mono') {
          // Themed icons go by shape only: the robot's light parts in white, its visor, eyes and
          // smile cut out.
          const im = g.getImageData(0, 0, size, size), p = im.data
          for (let i = 0; i < p.length; i += 4) {
            const l = (0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]) / 255
            p[i + 3] = Math.round(p[i + 3] * Math.max(0, Math.min(1, (l - 0.55) / 0.2)))
            p[i] = p[i + 1] = p[i + 2] = 255
          }
          g.putImageData(im, 0, 0)
        }
      }
      return c.toDataURL('image/png').split(',')[1]
    })()`)
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, Buffer.from(png, 'base64'))
  }

  await render('picture', 1024, a('assets/icon.png'))
  await render('picture', 48, a('assets/favicon.png'))
  await render('picture', 1024, a('desktop/build/icon.png'))
  await render('android', 1024, a('assets/android-icon-background.png'), 0.56)
  await render('mono', 1024, a('assets/android-icon-monochrome.png'), 0.62)
  await render('robot', 1024, a('assets/splash-icon.png'), 0.8)
  await render('robot', 64, a('desktop/build/tray.png'), 1)
  // macOS .icns, in the rounded-square shape of other Mac apps.
  const set = a('desktop/build/icon.iconset')
  fs.rmSync(set, { recursive: true, force: true })
  for (const s of [16, 32, 128, 256, 512]) {
    await render('mac', s, path.join(set, `icon_${s}x${s}.png`))
    await render('mac', s * 2, path.join(set, `icon_${s}x${s}@2x.png`))
  }
  execFileSync('/usr/bin/iconutil', ['-c', 'icns', set, '-o', a('desktop/build/icon.icns')])
  fs.rmSync(set, { recursive: true, force: true })
  console.log('icons written')
  app.quit()
})
