import { createServer } from 'node:http'
import { extname } from 'node:path'
import { readAsset } from './files.mjs'
import { pathToFileURL } from 'node:url'

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.md': 'text/plain', '.txt': 'text/plain' }

export function serve(root = '.', port = 4311) {
  const server = createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
      const file = path === '/' ? 'index.html' : path.slice(1)
      const mime = types[extname(file)]
      const data = await readAsset(root, file, root !== '.')
      res.writeHead(200, { 'Content-Type': (mime || 'text/plain') + '; charset=utf-8', 'Cache-Control': 'no-store' })
      res.end(data)
    } catch {
      res.writeHead(404).end('Not found')
    }
  })
  return new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, '127.0.0.1', () => resolve(server))
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = await serve(process.argv.includes('--dist') ? 'dist' : '.', Number(process.env.PORT || 4311))
  console.log(`BounceQuill  http://127.0.0.1:${server.address().port}/`)
}
