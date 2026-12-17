// Include every built asset in the offline shell and derive its version from its content.
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const hash = createHash('sha256')
const assets = []
function visit(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const file = path.join(dir, entry.name)
    if (entry.isDirectory()) visit(file)
    else if (entry.isFile()) {
      const relative = path.relative(dist, file).split(path.sep).join('/')
      // The design studio is an isolated online preview, not part of the app shell.
      if (relative.startsWith('.vite/') || relative.startsWith('tasarim-atolyesi/') || relative.startsWith('yeni-tasarim/')) continue
      hash.update(relative).update('\0').update(readFileSync(file))
      // Cache the locally vendored renderer used by the main counter; the demo remains online-only.
      if (relative !== 'sw.js' && (!relative.startsWith('prototip-3d/') || relative === 'prototip-3d/vendor/three.module.min.js')) assets.push(`./${relative}`)
    }
  }
}
visit(dist)
const swPath = path.join(dist, 'sw.js')
const sw = readFileSync(swPath, 'utf8')
if (!sw.includes('tesbihat-v__VERSION__') || !sw.includes('__PRECACHE_ASSETS__')) throw new Error('Service worker placeholders missing')
const version = hash.digest('hex').slice(0, 16)
writeFileSync(swPath, sw.replace('tesbihat-v__VERSION__', `tesbihat-v${version}`).replace("JSON.parse('__PRECACHE_ASSETS__')", JSON.stringify(assets)))
console.log(`Service worker cache: tesbihat-v${version}, ${assets.length} assets`)

// A separate scope and cache for the preview. Walk the Vite graph so only its
// own entry, shared imports, styles and referenced fonts/images are downloaded.
const manifest = JSON.parse(readFileSync(path.join(dist, '.vite/manifest.json'), 'utf8'))
const previewFiles = new Set(['yeni-tasarim/index.html', 'yeni-tasarim/manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'prototip-3d/vendor/three.module.min.js'])
const visited = new Set()
function collect(key) {
  if (visited.has(key)) return
  const chunk = manifest[key]
  if (!chunk) throw new Error(`Missing preview manifest entry: ${key}`)
  visited.add(key)
  if (chunk.file) previewFiles.add(chunk.file)
  for (const asset of [...(chunk.css ?? []), ...(chunk.assets ?? [])]) previewFiles.add(asset)
  for (const dependency of [...(chunk.imports ?? []), ...(chunk.dynamicImports ?? [])]) collect(dependency)
}
const nestedHtml = readFileSync(path.join(dist, 'yeni-tasarim/index.html'), 'utf8')
const entryFile = nestedHtml.match(/<script[^>]+src="\.\.\/([^"]+)"/)?.[1]
const entryKey = Object.keys(manifest).find(key => manifest[key].file === entryFile)
if (!entryKey) throw new Error('Application entry missing from manifest')
collect(entryKey)
const previewPath = path.join(dist, 'yeni-tasarim/sw.js')
const previewTemplate = readFileSync(previewPath, 'utf8')
if (!previewTemplate.includes('ruhi-next-v__VERSION__') || !previewTemplate.includes('__PRECACHE_ASSETS__')) throw new Error('Preview worker placeholders missing')
const previewHash = createHash('sha256').update(previewTemplate)
for (const file of [...previewFiles].sort()) previewHash.update(file).update('\0').update(readFileSync(path.join(dist, file)))
const previewVersion = previewHash.digest('hex').slice(0, 16)
const previewAssets = [...previewFiles].sort().map(file => file === 'yeni-tasarim/index.html' ? './index.html' : `../${file}`)
writeFileSync(previewPath, previewTemplate.replace('ruhi-next-v__VERSION__', `ruhi-next-v${previewVersion}`).replace("JSON.parse('__PRECACHE_ASSETS__')", JSON.stringify(previewAssets)))
console.log(`Preview cache: ruhi-next-v${previewVersion}, ${previewAssets.length} assets`)
