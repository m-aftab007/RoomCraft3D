// The Image Studio: are the words right that go to the picture services, and
// does the second service step in when the first one cannot? Both are played
// by small imitations, so the test needs no internet.
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' })
const load = (path) => server.ssrLoadModule(path)
try {
  const { drawing, inEnglish, afterChange } = await load('/src/pictures/words.jsx')
  const { default: readWords } = await load('/src/maker/readWords.jsx')

  // ---------- words ----------
  assert.match(drawing('a red sofa', 'furniture'), /one piece of furniture: a red sofa\. .*white seamless background/)
  assert.match(drawing('a red room', 'room'), /interior design photograph: a red room/)
  assert.equal(await inEnglish('Emerald velvet sofa with gold legs'), 'Emerald velvet sofa with gold legs')
  assert.match(await inEnglish('safed almari with 4 darwaze'), /^White wardrobe, safed almari/)
  assert.equal(await inEnglish('a vase like a swan'), 'a vase like a swan')

  // what the Model Maker reads after a few changes
  let text = 'Cream linen sofa with oak legs'
  for (const change of ['In dark green velvet', 'Seen from behind', 'With black steel legs']) text = await afterChange(text, change)
  const { recipe } = readWords(text)
  assert.deepEqual([recipe.type, recipe.parts.body.material, recipe.parts.legs.material], ['sofa', 'velvet', 'steel'])
  assert.equal(await afterChange('', 'make it blue'), 'make it blue')

  // ---------- the free pages ----------
  const { default: callSpace, whenAgain } = await load('/src/lib/space.jsx')
  const page = (prefix, end) => {
    const asked = []
    const steps = []
    globalThis.fetch = async (url, options = {}) => {
      asked.push(url.slice('https://page.hf.space'.length).replace(/session_hash=.*/, ''))
      if (url.endsWith('/config')) return Response.json({ ...(prefix && { api_prefix: prefix }), dependencies: [{ id: 3, api_name: 'draw' }] })
      if (url.endsWith('/upload')) return Response.json(['/tmp/a.webp'])
      if (url.endsWith('/queue/join')) return Response.json({ event_id: JSON.parse(options.body).fn_index })
      if (url.includes('/queue/data')) return new Response(`data: ${JSON.stringify({ msg: 'estimation', rank: 0 })}\n\ndata: ${JSON.stringify(end)}\n\n`)
      return new Response('picture', { headers: { 'content-length': 7 } })
    }
    const { signal } = new AbortController()
    const onStep = (step, count) => steps.push(count === undefined ? step : `${step} ${count}`)
    return { asked, steps, answer: callSpace({ base: 'https://page.hf.space', name: 'draw', files: [{ blob: new Blob(['x']), name: 'a.webp' }], input: ([file]) => [file.url], signal, onStep }) }
  }
  // Gradio 5 and later put everything below a prefix, Gradio 4 did not
  for (const prefix of ['/gradio_api', '']) {
    const { asked, steps, answer } = page(prefix, { msg: 'process_completed', success: true, output: { data: [{ path: '/tmp/r.png' }] } })
    const { output, fetchFile } = await answer
    assert.equal(await (await fetchFile(`/file=${output[0].path}`)).text(), 'picture')
    assert.deepEqual(asked, ['/config', `${prefix}/upload`, `${prefix}/queue/join`, `${prefix}/queue/data?`, `${prefix}/file=/tmp/r.png`])
    assert.deepEqual(steps, ['send', 'line', 'line 0', 'fetch 0', 'fetch 100'])
  }
  const full = 'You have exceeded your ZeroGPU quota (60s requested vs. 0s left). Try again in 3:12:05.'
  const error = await page('', { msg: 'process_completed', success: false, output: { error: full } }).answer.catch((why) => why)
  assert.equal(error.reason, 'quota')
  assert.equal(whenAgain(error.cause), 'Try again in about 3 hours.')
  assert.equal(whenAgain(new Error('Try again in 0:00:00.')), 'Try again later.')
  const refused = await page('', { msg: 'process_completed', success: false, output: { error: 'Content flagged' } }).answer.catch((why) => why)
  assert.equal(refused.reason, 'refused')
  console.log('pictures: ok')
} finally {
  await server.close()
}
