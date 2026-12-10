// Opens the sprite page in a headless Chrome, waits for the pictures and
// writes them to public/landing/furniture, with their sizes and anchors in
// src/components/landing/roomDrawingSprites.jsx. See README.md.
//
// Needs Chrome started with --remote-debugging-port=9335 and the Vite dev
// server on port 5199 (README.md has the commands).

import { mkdirSync, writeFileSync } from 'node:fs'

const root = new URL('../../', import.meta.url)
const target = await (
  await fetch('http://127.0.0.1:9335/json/new?http://localhost:5199/tools/furniture-sprites/index.html', { method: 'PUT' })
).json()
const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((resolve) => ws.addEventListener('open', resolve))

let id = 0
const pending = new Map()
ws.addEventListener('message', (event) => {
  const message = JSON.parse(event.data)
  if (pending.has(message.id)) {
    pending.get(message.id)(message)
    pending.delete(message.id)
  }
})
const evaluate = (expression) =>
  new Promise((resolve) => {
    const n = ++id
    pending.set(n, (message) => resolve(message.result.result.value))
    ws.send(JSON.stringify({ id: n, method: 'Runtime.evaluate', params: { expression, returnByValue: true } }))
  })

// wait up to two minutes for the page to finish
let sprites = null
for (let i = 0; i < 240 && !sprites; i++) {
  await new Promise((resolve) => setTimeout(resolve, 500))
  const error = await evaluate('window.spritesError || null')
  if (error) throw new Error(error)
  sprites = await evaluate('window.sprites || null')
}
if (!sprites) throw new Error('The page did not finish')

const folder = new URL('public/landing/furniture/', root)
mkdirSync(folder, { recursive: true })
const sizes = {}
for (const sprite of sprites) {
  const bytes = Buffer.from(sprite.dataUrl.split(',')[1], 'base64')
  writeFileSync(new URL(sprite.name + '.webp', folder), bytes)
  const round = (n) => Math.round(n * 10) / 10
  sizes[sprite.name] = {
    width: round(sprite.width),
    height: round(sprite.height),
    anchorX: round(sprite.anchorX),
    anchorY: round(sprite.anchorY),
  }
  console.log(sprite.name, (bytes.length / 1024).toFixed(1) + ' KB')
}

writeFileSync(
  new URL('src/components/landing/roomDrawingSprites.jsx', root),
  `// Made by tools/furniture-sprites (do not edit by hand, run the tool again).
//
// The size of every furniture picture in public/landing/furniture, in the
// animation's units, and its anchor: the point in the picture where the
// middle of the piece's footprint, on the floor, is.

const sprites = ${JSON.stringify(sizes, null, 2)}

export default sprites
`,
)
ws.close()
process.exit(0)
