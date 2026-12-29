// Runs code of the app in a browser that nobody sees, for the scripts that
// need one to draw: the catalogue's pictures (saveThumbnails.js) and models
// from the command line (makeModel.js).
//
// A Vite server hands out the files of the app as they are, and the browser
// is told what to do through its DevTools protocol, so no extra package is
// needed. Set CHROME to the browser's path if it is in none of these places.

import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const places = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', // every Windows has it
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
]
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// Returns { run, close }. run(name, ...details) calls one of the functions
// that page.html offers and returns its answer. Both have to be plain data.
// What the page writes with console.log is shown in the terminal.
const openBrowser = async () => {
  const path = places.find((place) => place && existsSync(place))
  if (!path) throw new Error('Chrome was not found. Set CHROME to the path of Chrome or Edge.')

  // both take any port that is free, so nothing that is running is in the way
  const root = fileURLToPath(new URL('..', import.meta.url))
  // and a cache of its own: sharing it breaks the 3D view of a running `npm run dev`
  const server = await createServer({ root, cacheDir: 'node_modules/.vite-tools', server: { port: 5198 }, logLevel: 'error' })
  await server.listen()
  const profile = mkdtempSync(join(tmpdir(), 'roomcraft-tools-'))
  const browser = spawn(path, [
    '--headless=new',
    '--ignore-gpu-blocklist', // use the graphics card if there is one...
    '--enable-unsafe-swiftshader', // ...and draw in software if there is none
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    'about:blank',
  ])

  // the browser says where it can be reached as soon as it is ready
  const address = await new Promise((resolve, reject) => {
    let said = ''
    browser.stderr.on('data', (text) => {
      said += text
      const [, found] = said.match(/listening on ws:\/\/([^/\s]+)\//) || []
      if (found) resolve(found)
    })
    browser.on('error', reject)
    browser.on('exit', () => reject(new Error('The browser did not start. ' + said)))
  })
  let tab
  while (!tab) {
    await sleep(100)
    const tabs = await (await fetch(`http://${address}/json`)).json()
    tab = tabs.find(({ type }) => type === 'page')
  }

  const socket = new WebSocket(tab.webSocketDebuggerUrl)
  await once(socket, 'open')
  let last = 0
  const waiting = new Map()
  socket.addEventListener('message', ({ data }) => {
    const { id, result, error, method, params } = JSON.parse(data)
    if (method === 'Runtime.consoleAPICalled' && params.type === 'log') console.log(params.args[0].value)
    if (method === 'Runtime.exceptionThrown') console.error(params.exceptionDetails.exception?.description)
    if (!waiting.has(id)) return
    const { resolve, reject } = waiting.get(id)
    waiting.delete(id)
    if (error) reject(new Error(error.message))
    else resolve(result)
  })
  socket.addEventListener('close', () => waiting.forEach(({ reject }) => reject(new Error('The browser was closed.'))))
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      waiting.set(++last, { resolve, reject })
      socket.send(JSON.stringify({ id: last, method, params }))
    })
  const evaluate = async (expression) => {
    const { result, exceptionDetails: wrong } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (wrong) throw new Error(wrong.exception?.description || wrong.text)
    return result.value
  }

  await send('Runtime.enable')
  await send('Page.navigate', { url: server.resolvedUrls.local[0] + 'tools/page.html' })

  const run = async (name, ...details) => {
    for (let i = 0; !(await evaluate(`typeof window.${name} === 'function'`)); i++) {
      if (i > 300) throw new Error('The page did not load.')
      await sleep(200)
    }
    return evaluate(`window.${name}(...${JSON.stringify(details)})`)
  }

  const close = async () => {
    const gone = once(browser, 'exit')
    await send('Browser.close').catch(() => {})
    await gone
    await server.close()
    // Windows lets go of the files a moment after the browser is gone
    rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
  }
  return { run, close }
}

export default openBrowser
