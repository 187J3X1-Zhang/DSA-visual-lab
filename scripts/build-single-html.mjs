import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const tmpOutDir = path.join(rootDir, 'dist-single-tmp')
const finalOutDir = path.join(rootDir, 'dist-single')
const finalHtmlPath = path.join(finalOutDir, 'DSA-Visual-Lab.html')

async function main() {
  fs.rmSync(tmpOutDir, { recursive: true, force: true })

  await build({
    configFile: false,
    root: rootDir,
    base: './',
    plugins: [react(), tailwindcss()],
    build: {
      outDir: tmpOutDir,
      emptyOutDir: true,
      cssCodeSplit: false,
      assetsInlineLimit: 0,
      rollupOptions: {
        output: {
          format: 'iife',
          inlineDynamicImports: true,
          entryFileNames: 'assets/app.js',
          assetFileNames: 'assets/[name][extname]',
        },
      },
    },
  })

  const assetsDir = path.join(tmpOutDir, 'assets')
  const assetFiles = fs.readdirSync(assetsDir)
  const jsFile = assetFiles.find((f) => f.endsWith('.js'))
  const cssFile = assetFiles.find((f) => f.endsWith('.css'))

  if (!jsFile || !cssFile) {
    throw new Error('Failed to locate built JS or CSS asset.')
  }

  let css = fs.readFileSync(path.join(assetsDir, cssFile), 'utf8')
  const js = fs.readFileSync(path.join(assetsDir, jsFile), 'utf8')

  // Strip legacy .woff and .ttf font-face entries to keep the single HTML compact;
  // keep .woff2 and inline each as a base64 data URI.
  css = css.replace(/src:([^;}]+)(;|\})/g, (fullMatch, srcBody, terminator) => {
    if (!srcBody.includes('.woff2')) return fullMatch
    const woff2Match = srcBody.match(/url\(([^)]+\.woff2)\)\s*format\(["']?woff2["']?\)/)
    if (!woff2Match) return fullMatch
    const rawUrl = woff2Match[1].replace(/^["']|["']$/g, '')
    const fontFilename = path.basename(rawUrl)
    const fontPath = path.join(assetsDir, fontFilename)
    if (!fs.existsSync(fontPath)) return fullMatch
    const b64 = fs.readFileSync(fontPath).toString('base64')
    return `src:url("data:font/woff2;base64,${b64}") format("woff2")${terminator}`
  })

  const safeCss = css.replace(/<\/style/gi, '<\\/style')
  const safeJs = js.replace(/<\/script/gi, '<\\/script')

  const html = `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>DSA Visual Lab · 数据结构与算法交互式可视化</title>
    <style>${safeCss}</style>
  </head>
  <body>
    <div id="root"></div>
    <script>${safeJs}</script>
  </body>
</html>
`

  fs.mkdirSync(finalOutDir, { recursive: true })
  fs.writeFileSync(finalHtmlPath, html, 'utf8')
  fs.rmSync(tmpOutDir, { recursive: true, force: true })

  const dist = path.join(rootDir, 'dist')
  if (fs.existsSync(path.join(dist, 'index.html')))
    fs.copyFileSync(finalHtmlPath, path.join(dist, 'DSA-Visual-Lab.html'))
  const sizeBytes = fs.statSync(finalHtmlPath).size
  const sizeMB = (sizeBytes / (1024 * 1024)).toFixed(2)
  console.log(`\n✓ Single-file static HTML generated: ${finalHtmlPath} (${sizeMB} MB)`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
