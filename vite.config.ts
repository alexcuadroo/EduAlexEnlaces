import { defineConfig, type Plugin } from 'vite'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderPage, type LinksData } from './src/render.ts'
import { renderCuaderno } from './src/variants/cuaderno/render.ts'
import { renderInicio } from './src/variants/inicio/render.ts'
import { renderMetro } from './src/variants/metro/render.ts'
import { renderPizarron } from './src/variants/pizarron/render.ts'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const APP_PLACEHOLDER = '<!--app-content-->'

/** Estilos alternativos: cada uno es una página propia que usa el mismo links.json. */
const VARIANTS: Record<string, (data: LinksData) => string> = {
  cuaderno: renderCuaderno,
  inicio: renderInicio,
  metro: renderMetro,
  pizarron: renderPizarron,
}

function rendererFor(filename: string): (data: LinksData) => string {
  const match = filename.replace(/\\/g, '/').match(/estilos\/([^/]+)\/index\.html$/)
  return (match && VARIANTS[match[1]]) || renderPage
}

function readLinksData(): LinksData {
  const jsonPath = path.resolve(__dirname, 'public/links.json')
  if (!fs.existsSync(jsonPath)) {
    throw new Error(`No se encontró links.json en ${jsonPath}`)
  }

  const data = JSON.parse(fs.readFileSync(jsonPath, 'utf-8')) as LinksData
  if (!data || typeof data.name !== 'string' || !Array.isArray(data.links)) {
    throw new Error('links.json no tiene una estructura válida')
  }
  return data
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function reorderLinksPlugin(): Plugin {
  return {
    name: 'reorder-links',
    configureServer(server) {
      server.middlewares.use('/reorder', (req, res, next) => {
        if (req.method !== 'GET') return next()
        const filePath = path.resolve(__dirname, 'scripts/reorder.html')
        if (!fs.existsSync(filePath)) {
          res.statusCode = 404
          res.end('Not found')
          return
        }
        const html = fs.readFileSync(filePath, 'utf-8')
        res.setHeader('Content-Type', 'text/html')
        res.end(html)
      })

      server.middlewares.use('/api/links.json', (req, res, next) => {
        if (req.method !== 'PUT') return next()

        let body = ''
        req.on('data', (chunk) => { body += chunk })
        req.on('end', () => {
          try {
            const jsonPath = path.resolve(__dirname, 'public/links.json')
            const existing = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'))
            const update = JSON.parse(body)
            const merged = { ...existing, ...update }
            fs.writeFileSync(jsonPath, JSON.stringify(merged, null, 2) + '\n', 'utf-8')
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ ok: true }))
          } catch (err) {
            res.statusCode = 500
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }))
          }
        })
      })
    },
  }
}

function prerenderPlugin(): Plugin {
  return {
    name: 'prerender-links',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (!html.includes(APP_PLACEHOLDER)) {
          throw new Error(`Falta el placeholder ${APP_PLACEHOLDER} en ${ctx.filename}`)
        }
        return html.replace(APP_PLACEHOLDER, rendererFor(ctx.filename)(readLinksData()))
      },
    },
  }
}

interface AssetLike {
  type: 'asset'
  fileName: string
  source: string | Uint8Array
}

function isAsset(entry: { type: string; fileName: string }): entry is AssetLike {
  return entry.type === 'asset'
}

function sourceToString(source: string | Uint8Array): string {
  return typeof source === 'string' ? source : Buffer.from(source).toString('utf8')
}

/**
 * Inlines the build CSS into the HTML (removing a render-blocking request) and
 * preloads the LCP font. Keeps JS as a separate, cacheable asset.
 */
function inlineCriticalAssetsPlugin(): Plugin {
  return {
    name: 'inline-critical-assets',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const assets = Object.values(bundle).filter(isAsset) as AssetLike[]
      const htmlAssets = assets.filter((asset) => asset.fileName.endsWith('.html'))
      const cssAssets = assets.filter((asset) => asset.fileName.endsWith('.css'))
      const inlined = new Set<string>()
      const archivoFont = assets.find((asset) =>
        /^assets\/archivo-latin-wght-normal-.*\.woff2$/.test(asset.fileName),
      )

      for (const htmlAsset of htmlAssets) {
        let html = sourceToString(htmlAsset.source)

        for (const cssAsset of cssAssets) {
          const css = sourceToString(cssAsset.source)
          const linkPattern = new RegExp(
            `<link[^>]*href="[^"]*${escapeRegExp(cssAsset.fileName)}"[^>]*>`,
            'i',
          )
          if (linkPattern.test(html)) {
            html = html.replace(
              linkPattern,
              `<style>${css.replace(/<\/style/gi, '<\\/style')}</style>`,
            )
            inlined.add(cssAsset.fileName)
          }
        }

        if (archivoFont) {
          html = html.replace(
            '</head>',
            `  <link rel="preload" href="/${archivoFont.fileName}" as="font" type="font/woff2" crossorigin />\n  </head>`,
          )
        }

        htmlAsset.source = html
      }

      for (const fileName of inlined) delete bundle[fileName]
    },
  }
}

export default defineConfig({
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, 'index.html'),
        ...Object.fromEntries(
          Object.keys(VARIANTS).map((name) => [name, path.resolve(__dirname, `estilos/${name}/index.html`)]),
        ),
      },
    },
  },
  plugins: [
    reorderLinksPlugin(),
    prerenderPlugin(),
    inlineCriticalAssetsPlugin(),
  ],
})
