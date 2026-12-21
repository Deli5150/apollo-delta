// Builds Apollo Delta's Flatpak bundles (dist/ApolloDelta-<version>-<arch>.flatpak) on any computer
// with Docker (and macOS's sips for the icons): electron-builder makes the Linux app folders, then
// an Ubuntu container (scripts/flatpak/Dockerfile, build.sh) puts each on the Electron BaseApp with
// flatpak build-init/build-finish/build-export and writes the bundle. Nothing is compiled or run
// for the target, so both architectures are made natively on any computer.
//
//   node scripts/flatpak.mjs              x86_64 and aarch64 (exports the web build first)
//   node scripts/flatpak.mjs x86_64       one architecture
//   node scripts/flatpak.mjs --no-export  reuse desktop/web from the last build
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const here = path.join(root, 'scripts', 'flatpak')
const dist = path.join(root, 'dist')
const run = (cmd, args, cwd = root) => execFileSync(cmd, args, { cwd, stdio: 'inherit' })
const { version } = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))

const argv = process.argv.slice(2)
const ARCHES = { x86_64: { builder: '--x64', unpacked: 'linux-unpacked' }, aarch64: { builder: '--arm64', unpacked: 'linux-arm64-unpacked' } }
const arches = argv.filter((a) => a in ARCHES)
const targets = arches.length ? arches : Object.keys(ARCHES)

// 1. The Linux app folders (desktop.mjs also exports the web build and syncs the version).
if (argv.includes('--no-export')) run('npx', ['electron-builder', '--linux', 'dir', ...targets.map((a) => ARCHES[a].builder)], path.join(root, 'desktop'))
else run('node', ['scripts/desktop.mjs', '--linux', 'dir', ...targets.map((a) => ARCHES[a].builder)])

const today = new Date().toISOString().slice(0, 10)
const image = 'apollodelta-flatpak'
run('docker', ['build', '--pull', '-t', image, here])
for (const arch of targets) {
  const { unpacked } = ARCHES[arch]
  const app = path.join(dist, unpacked)
  if (!fs.existsSync(path.join(app, 'apollo-delta'))) throw new Error(`no Linux build in ${app}`)

  // 2. The workspace: permissions + stage/ (app, wrapper, desktop file, metainfo, icons).
  const work = path.join(dist, `flatpak-${arch}`)
  const stage = path.join(work, 'stage')
  fs.rmSync(work, { recursive: true, force: true })
  fs.mkdirSync(stage, { recursive: true })
  fs.cpSync(app, path.join(stage, 'app'), { recursive: true, verbatimSymlinks: true })
  fs.copyFileSync(path.join(here, 'permissions'), path.join(work, 'permissions'))
  for (const f of ['apollo-delta.sh', 'app.apollodelta.reddit.desktop']) fs.copyFileSync(path.join(here, f), path.join(stage, f))
  const meta = fs.readFileSync(path.join(here, 'app.apollodelta.reddit.metainfo.xml'), 'utf8').replace('@VERSION@', version).replace('@DATE@', today)
  fs.writeFileSync(path.join(stage, 'app.apollodelta.reddit.metainfo.xml'), meta)
  for (const size of [512, 256, 128]) run('sips', ['-z', String(size), String(size), path.join(root, 'assets', 'icon.png'), '--out', path.join(stage, `icon-${size}.png`)], root)

  // 3. Assemble and bundle in the container (privileged: build-export checks icons in bubblewrap).
  //    The runtimes stay in a Docker volume.
  const out = `ApolloDelta-${version}-${arch}.flatpak`
  run('docker', ['run', '--rm', '--privileged', '-v', `apollodelta-flatpak-${arch}:/var/lib/flatpak`, '-v', `${work}:/work`, '-v', `${dist}:/out`, image, arch, out])
  fs.rmSync(work, { recursive: true, force: true })
  console.log(`dist/${out}`)
}
