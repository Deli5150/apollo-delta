const { app, BrowserWindow, clipboard, dialog, ipcMain, Menu, nativeImage, net, Notification, protocol, session, shell, Tray } = require('electron')
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const updater = require('./updater.cjs')
const reddit = require('./reddit.cjs')
const ai = require('./ai.cjs')
const media = require('./media.cjs')
const { version } = require('./package.json')

// Apollo Delta's desktop shell: the app's web build (web/, from `expo export`) served over app://,
// its settings in a JSON file, the Reddit sessions and requests (reddit.cjs), inbox alerts as
// system notifications, and the updater (updater.cjs).

const WEB = path.join(__dirname, 'web')
const DATA = () => path.join(app.getPath('userData'), 'apollodelta.json')

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } }])

// Test hook (with DELTA_SHOTS): run on a copy of the data beside an installed Apollo Delta. Its own
// data folder keeps the two apart, so it skips the single-instance lock (on macOS that lock is
// app-wide, whatever the folder).
const testCopy = Boolean(process.env.DELTA_SHOTS && process.env.DELTA_USER_DATA)
if (testCopy) app.setPath('userData', process.env.DELTA_USER_DATA)

// ── Linux start-up safety ──
// A launch log (userData/launch.log) so a window that never appears can be diagnosed, and "safe
// graphics" (no GPU) after a start whose window never painted: some drivers/compositors (seen on
// Bazzite) leave a hidden window unpainted, and then nothing shows at all.
const LINUX = process.platform === 'linux'
const SAFE_GRAPHICS = () => path.join(app.getPath('userData'), 'safe-graphics')
function launchLog(msg) {
  if (!LINUX) return
  try {
    const file = path.join(app.getPath('userData'), 'launch.log')
    fs.mkdirSync(path.dirname(file), { recursive: true })
    if (fs.existsSync(file) && fs.statSync(file).size > 256_000) fs.rmSync(file)
    fs.appendFileSync(file, `${new Date().toISOString()} [${process.pid}] ${msg}\n`)
  } catch {}
}
const safeGraphics = LINUX && (process.argv.includes('--safe-graphics') || fs.existsSync(SAFE_GRAPHICS()))
if (safeGraphics) app.disableHardwareAcceleration()
launchLog(`start ${version} flatpak=${process.env.FLATPAK_ID || '-'} session=${process.env.XDG_SESSION_TYPE || '-'} wayland=${process.env.WAYLAND_DISPLAY || '-'} display=${process.env.DISPLAY || '-'} safeGraphics=${safeGraphics} args=${process.argv.slice(1).join(' ')}`)

if (!testCopy && !app.requestSingleInstanceLock()) {
  launchLog('another copy is running: asked it to show its window')
  app.exit(0)
}

let win = null
let tray = null
let painted = false

/** Starts Apollo Delta again with the GPU off, and remembers that for later starts. */
function restartWithSafeGraphics(why) {
  if (!LINUX || safeGraphics || testCopy) return
  launchLog(`switching to safe graphics: ${why}`)
  try {
    fs.writeFileSync(SAFE_GRAPHICS(), `${new Date().toISOString()} ${why}\n`)
  } catch {}
  const args = [...process.argv.slice(1).filter((a) => a !== '--safe-graphics'), '--safe-graphics']
  // In the Flatpak, through its launcher (zypak); process.argv[0] is the bare Electron binary.
  app.relaunch(process.env.FLATPAK_ID ? { execPath: '/app/bin/apollo-delta', args } : { args })
  app.isQuitting = true
  app.exit(0)
}

app.on('child-process-gone', (_e, d) => {
  launchLog(`child process gone: ${d.type} ${d.reason} (${d.exitCode})`)
  if (d.type === 'GPU' && !painted && ['crashed', 'launch-failed', 'abnormal-exit', 'oom'].includes(d.reason)) restartWithSafeGraphics(`GPU process ${d.reason}`)
})

// YouTube's embed refuses to play without a Referer, and pages on app:// don't send one: give its
// requests the app's website instead. Reddit's media hosts get reddit.com, as in a browser.
function fixReferers() {
  // One listener: Electron keeps only the last onBeforeSendHeaders per session, so a second call
  // would silently drop the first (that's how YouTube lost its Referer: "Error 153").
  const youTube = ['https://www.youtube-nocookie.com/*', 'https://www.youtube.com/*']
  const media = ['https://*.redd.it/*', 'https://*.redditmedia.com/*', 'https://*.redditstatic.com/*', 'https://*.imgur.com/*']
  session.defaultSession.webRequest.onBeforeSendHeaders({ urls: [...youTube, ...media] }, (details, callback) => {
    const headers = details.requestHeaders
    if (!headers.Referer || headers.Referer.startsWith('app://')) {
      headers.Referer = /^https:\/\/www\.youtube(-nocookie)?\.com\//.test(details.url) ? 'https://deli5150.github.io/apollo-delta/' : 'https://www.reddit.com/'
    }
    callback({ requestHeaders: headers })
  })
}

function serveWeb() {
  protocol.handle('app', async (req) => {
    const { pathname } = new URL(req.url)
    // The hidden summarizer window's files and the model (ai.cjs).
    const fromAi = await ai.serve(decodeURIComponent(pathname)).catch(() => new Response('Not found', { status: 404 }))
    if (fromAi) return fromAi
    let file = path.normalize(path.join(WEB, decodeURIComponent(pathname)))
    if (!file.startsWith(WEB) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(WEB, 'index.html')
    return net.fetch(pathToFileURL(file).toString())
  })
}

// The title bar is hidden on macOS: leave room for the traffic lights and make the top draggable.
const MAC_CHROME_CSS = `
  #root { margin-top: 28px; height: calc(100% - 28px) !important; }
  #delta-drag { position: fixed; top: 0; left: 0; right: 0; height: 28px; -webkit-app-region: drag; z-index: 0; background: transparent; }
`

function createWindow() {
  win = new BrowserWindow({
    width: 1240,
    height: 820,
    minWidth: 420,
    minHeight: 600,
    title: 'Apollo Delta',
    backgroundColor: '#0b0d14',
    show: false,
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    autoHideMenuBar: true,
    icon: process.platform === 'linux' ? path.join(__dirname, 'build/tray.png') : undefined,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: false }
  })
  // `npm run dev` points the app at the Expo dev server (live reload) instead of the built web/.
  // DELTA_DEMO=1 opens the demo (src/lib/reddit/demo.ts): sample posts, nothing sent to Reddit.
  win.loadURL((process.env.DELTA_DEV_URL || 'app://delta/') + (process.env.DELTA_DEMO ? '?demo=1' : ''))
  const reveal = () => {
    if (win.isDestroyed() || win.isVisible()) return
    // Screenshot test runs open behind your windows instead of taking focus.
    if (process.env.DELTA_SHOTS) win.showInactive()
    else if (!process.argv.includes('--hidden')) win.show()
  }
  win.once('ready-to-show', () => {
    painted = true
    launchLog('window painted')
    reveal()
  })
  // Some Linux desktops (Wayland compositors, some GPU drivers) never paint a hidden window, so
  // ready-to-show can fail to come: show it anyway after a moment, and if it still hasn't painted
  // a while later, start again without the GPU.
  setTimeout(() => {
    if (!painted) launchLog('not painted after 4s: showing the window anyway')
    reveal()
  }, 4000)
  setTimeout(() => {
    if (!painted && !process.argv.includes('--hidden')) restartWithSafeGraphics('window not painted after 15s')
  }, 15000)
  win.webContents.on('did-finish-load', () => launchLog('page loaded'))
  win.webContents.on('render-process-gone', (_e, d) => launchLog(`page process gone: ${d.reason} (${d.exitCode})`))
  win.webContents.on('did-finish-load', () => {
    // Slim scrollbars that sit on any theme.
    win.webContents.insertCSS(`
      ::-webkit-scrollbar { width: 10px; height: 10px; background: transparent; }
      ::-webkit-scrollbar-track { background: transparent; }
      ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.16); border-radius: 5px; border: 2px solid transparent; background-clip: padding-box; }
      ::-webkit-scrollbar-thumb:hover { background-color: rgba(255,255,255,0.28); }
    `)
  })
  if (process.platform === 'darwin') {
    win.webContents.on('did-finish-load', () => {
      win.webContents.insertCSS(MAC_CHROME_CSS)
      win.webContents.executeJavaScript(`if(!document.getElementById('delta-drag')){const d=document.createElement('div');d.id='delta-drag';document.body.prepend(d)}`)
    })
  }
  // Links open in the browser, never inside Apollo Delta.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) void shell.openExternal(url)
    return { action: 'deny' }
  })
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('app://') && !(process.env.DELTA_DEV_URL && url.startsWith(process.env.DELTA_DEV_URL))) {
      e.preventDefault()
      if (/^https?:/.test(url)) void shell.openExternal(url)
    }
  })
  // Closing the window keeps Apollo Delta running for inbox alerts (quit from the menu, dock or tray).
  win.on('close', (e) => {
    if (!app.isQuitting) {
      e.preventDefault()
      win.hide()
    }
  })
}

function showWindow() {
  if (!win) createWindow()
  else {
    win.show()
    win.focus()
  }
}

function createTray() {
  if (process.platform === 'darwin') return
  const icon = nativeImage.createFromPath(path.join(__dirname, 'build', 'tray.png')).resize({ width: 18, height: 18 })
  tray = new Tray(icon)
  tray.setToolTip('Apollo Delta')
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: 'Open Apollo Delta', click: showWindow },
      { type: 'separator' },
      { label: 'Quit', click: () => ((app.isQuitting = true), app.quit()) }
    ])
  )
  tray.on('click', showWindow)
}

// ── Data ─────────────────────────────────────────────────────────────────────────────────────

ipcMain.on('version', (e) => (e.returnValue = version))

ipcMain.handle('data:load', () => {
  for (const f of [DATA(), `${DATA()}.bak`]) {
    try {
      const text = fs.readFileSync(f, 'utf8')
      JSON.parse(text)
      return text
    } catch {}
  }
  return null
})

ipcMain.handle('data:save', (_e, json) => {
  const file = DATA()
  fs.mkdirSync(path.dirname(file), { recursive: true })
  if (fs.existsSync(file)) fs.copyFileSync(file, `${file}.bak`)
  fs.writeFileSync(`${file}.tmp`, json)
  fs.renameSync(`${file}.tmp`, file)
})

ipcMain.handle('file:save', async (_e, name, content) => {
  const { canceled, filePath } = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('downloads'), name) })
  if (canceled || !filePath) return false
  fs.writeFileSync(filePath, content)
  return true
})

ipcMain.on('open-external', (_e, url) => {
  if (/^https?:\/\//.test(url)) void shell.openExternal(url)
})

// ── Notifications ────────────────────────────────────────────────────────────────────────

function notify(title, body) {
  if (!Notification.isSupported()) return
  const n = new Notification({ title, body, silent: false })
  n.on('click', showWindow)
  n.show()
}
ipcMain.on('notify', (_e, title, body) => notify(title, body))
ipcMain.on('badge', (_e, count) => {
  if (process.platform === 'darwin') app.dock?.setBadge(count ? String(count) : '')
  else app.setBadgeCount?.(count)
})

// ── Cache ────────────────────────────────────────────────────────────────────────────────────
// Feeds and your subscriptions, kept as files so the app opens straight onto them.

const CACHE = () => path.join(app.getPath('userData'), 'cache')
const cacheFile = (key) => path.join(CACHE(), `${String(key).replace(/[^a-z0-9_.-]/gi, '_')}.json`)

ipcMain.handle('cache:get', (_e, key) => {
  try {
    return fs.readFileSync(cacheFile(key), 'utf8')
  } catch {
    return null
  }
})
ipcMain.handle('cache:set', (_e, key, json) => {
  fs.mkdirSync(CACHE(), { recursive: true })
  fs.writeFileSync(cacheFile(key), json)
})
ipcMain.handle('cache:clear', () => fs.rmSync(CACHE(), { recursive: true, force: true }))

// ── Files ────────────────────────────────────────────────────────────────────────────────────

ipcMain.handle('file:open', async (_e, extensions) => {
  const { canceled, filePaths } = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: [{ name: 'Files', extensions }] })
  if (canceled || !filePaths[0]) return null
  const buf = fs.readFileSync(filePaths[0])
  return { name: path.basename(filePaths[0]), base64: buf.toString('base64') }
})

/** Saves a picture or video from Reddit into Downloads (or where you choose). */
ipcMain.handle('media:save', async (_e, url, ask) => {
  const name = media.fileName(url)
  let target = path.join(app.getPath('downloads'), name)
  if (ask) {
    const r = await dialog.showSaveDialog(win, { defaultPath: target })
    if (r.canceled || !r.filePath) return false
    target = r.filePath
  }
  const get = async (u) => {
    const res = await fetch(u, { headers: { 'User-Agent': reddit.userAgent() } })
    return res.ok ? Buffer.from(await res.arrayBuffer()) : null
  }
  let data = await get(url)
  if (!data) throw new Error('download failed')
  // Its sound is a separate file: put the two together, as the Android app does (issue #8).
  for (const audioUrl of media.redditAudioUrls(url)) {
    const audio = await get(audioUrl).catch(() => null)
    if (!audio) continue
    try {
      data = media.muxAudioVideo(data, audio)
    } catch (e) {
      console.warn('Keeping the video without its sound:', e.message)
    }
    break
  }
  fs.writeFileSync(target, data)
  shell.showItemInFolder(target)
  return true
})

ipcMain.on('copy-image', async (_e, url) => {
  const res = await fetch(url, { headers: { 'User-Agent': reddit.userAgent() } })
  const img = nativeImage.createFromBuffer(Buffer.from(await res.arrayBuffer()))
  if (!img.isEmpty()) clipboard.writeImage(img)
})

// ── App icon ─────────────────────────────────────────────────────────────────────────────────
// Alternate icons (Settings → App Icon): the app draws the picked icon and hands over a PNG.

const ICON = () => path.join(app.getPath('userData'), 'app-icon.png')
function applyIcon() {
  if (!fs.existsSync(ICON())) return
  if (process.platform === 'darwin') app.dock?.setIcon(nativeImage.createFromPath(ICON()))
  else win?.setIcon(nativeImage.createFromPath(ICON()))
}
ipcMain.handle('icon:set', (_e, dataUrl) => {
  if (dataUrl) fs.writeFileSync(ICON(), Buffer.from(dataUrl.split(',')[1], 'base64'))
  else fs.rmSync(ICON(), { force: true })
  if (dataUrl) applyIcon()
  else if (process.platform === 'darwin') app.dock?.setIcon(nativeImage.createFromPath(path.join(__dirname, 'build', 'icon.png')))
  else win?.setIcon(nativeImage.createFromPath(path.join(__dirname, 'build', 'icon.png')))
})

// ── Reddit ───────────────────────────────────────────────────────────────────────────────────

reddit.setUp(ipcMain, () => win)

// ── Updates ──────────────────────────────────────────────────────────────────────────────────

ipcMain.handle('update:status', () => updater.updateStatus())
ipcMain.handle('update:check', (_e, quiet) => updater.checkForUpdates(Boolean(quiet)))
ipcMain.handle('update:download', () => updater.downloadUpdate())
ipcMain.handle('update:install', () => updater.installUpdate())
ipcMain.on('update:auto', (_e, enabled) => updater.setAuto(enabled))

// ── App ──────────────────────────────────────────────────────────────────────────────────────

app.on('second-instance', () => {
  launchLog('opened again: showing the window')
  showWindow()
})
app.on('activate', showWindow)
app.on('before-quit', () => {
  app.isQuitting = true
  ai.stopWorker()
})
app.on('window-all-closed', () => {})

app.whenReady().then(() => {
  launchLog(`ready; GPU: ${JSON.stringify(app.getGPUFeatureStatus())}`)
  app.setAppUserModelId('app.apollodelta.reddit')
  serveWeb()
  ai.register()
  fixReferers()
  createWindow()
  createTray()
  applyIcon()
  updater.startUpdater((status) => win?.webContents.send('update:status', status))
  if (process.env.DELTA_SHOTS) void screenshots(process.env.DELTA_SHOTS)
})

/** Test hook: DELTA_SHOTS=<dir> [DELTA_SHOT_STEPS="name:click text,…"] saves screenshots, then quits. */
async function screenshots(dir) {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms))
  fs.mkdirSync(dir, { recursive: true })
  win.webContents.on('console-message', (e) => {
    if (e.level === 'warning' || e.level === 'error') console.log(`[page ${e.level}] ${e.message}`)
  })
  await wait(4000)
  let mouse = [0, 0]
  const steps = (process.env.DELTA_SHOT_STEPS || 'home:,library:Library,settings:Settings').split(',')
  for (const step of steps) {
    const [name, ...clicks] = step.split(':')
    for (const text of clicks.filter(Boolean)) {
      if (text.startsWith('!')) {
        await win.webContents.executeJavaScript(text.slice(1).replace(/%2C/g, ',').replace(/%3A/g, ':').replace(/%26/g, '&')).catch((e) => console.log(`[step failed] ${e.message}`))
        await wait(900)
        continue
      }
      // ^dx;n scrolls sideways at the mouse n times by dx (a trackpad's two-finger swipe), then
      // stops, without the usual wait, so a test can shoot while it springs back if it likes.
      if (text.startsWith('^')) {
        // A third number keeps the fingers down (no movement) that many ms more, in the background.
        const [dx, n, hold = 0] = text.slice(1).split(';').map(Number)
        for (let i = 0; i < n; i++) {
          win.webContents.sendInputEvent({ type: 'mouseWheel', x: mouse[0], y: mouse[1], deltaX: dx, deltaY: 0, canScroll: true })
          await wait(16)
        }
        if (hold) {
          const until = Date.now() + hold
          void (async () => {
            while (Date.now() < until) {
              win.webContents.sendInputEvent({ type: 'mouseWheel', x: mouse[0], y: mouse[1], deltaX: dx > 0 ? 0.01 : -0.01, deltaY: 0, canScroll: true })
              await wait(60)
            }
          })()
        }
        continue
      }
      // ~text or ~@aria-label moves the real mouse onto that element (the one nearest the mouse),
      // ~x;y to a point in the window: for hover states.
      if (text.startsWith('~')) {
        const t = text.slice(1)
        const at = /^\d+;\d+$/.test(t)
          ? t.split(';').map(Number)
          : await win.webContents.executeJavaScript(`(() => {
              const t = ${JSON.stringify(t)}, [mx, my] = ${JSON.stringify(mouse)}
              const els = t.startsWith('@') ? [...document.querySelectorAll('[aria-label=' + JSON.stringify(t.slice(1)) + ']')] : [...document.querySelectorAll('div,span')].filter((e) => e.childElementCount === 0 && e.textContent.trim() === t)
              const c = els.filter((e) => e.offsetParent).map((e) => e.getBoundingClientRect()).map((r) => [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)])
              c.sort((a, b) => Math.hypot(a[0] - mx, a[1] - my) - Math.hypot(b[0] - mx, b[1] - my))
              return c[0] ?? null
            })()`)
        if (!at) console.log(`[step failed] nothing to hover: ${t}`)
        else {
          mouse = at
          win.webContents.sendInputEvent({ type: 'mouseMove', x: at[0], y: at[1] })
        }
        await wait(900)
        continue
      }
      if (text.startsWith('@')) {
        await win.webContents.executeJavaScript(`(() => { const el = [...document.querySelectorAll('[aria-label=${JSON.stringify(text.slice(1))}]')].filter((e) => e.offsetParent).pop(); el && el.click() })()`)
        await wait(900)
        continue
      }
      // Only visible elements: hidden tabs stay mounted and would otherwise swallow the click.
      await win.webContents.executeJavaScript(`(() => { const els = [...document.querySelectorAll('div,span')].filter(e => e.childElementCount === 0 && e.textContent.trim() === ${JSON.stringify(text)} && e.offsetParent); const el = els[els.length - 1]; el && el.click(); return !!el })()`)
      await wait(900)
    }
    await wait(1200)
    console.log('shot', name, await win.webContents.executeJavaScript('JSON.stringify([innerWidth, innerHeight, document.documentElement.scrollWidth, document.body.scrollWidth, devicePixelRatio])'))
    const img = await win.webContents.capturePage()
    fs.writeFileSync(path.join(dir, `${name}.png`), img.toPNG())
  }
  app.isQuitting = true
  app.quit()
}
