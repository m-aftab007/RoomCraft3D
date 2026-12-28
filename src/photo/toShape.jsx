// Sends the picture of a piece of furniture to a free public 3D service and
// gets its shape back as a .glb file, without colours.
//
// The service is the "Image-to-3D" page by frogleo on Hugging Face. It runs
// Tencent's open model Hunyuan3D-2mini on graphics cards that Hugging Face
// lends out for free, so there is no key and no account, but only a few
// models a day for each internet connection. It is not ours: it may be busy,
// asleep or gone one day. Then the "clean copy" (cleanCopy.jsx) still works.
//
// It speaks the protocol of Gradio 4: upload the picture, join the queue,
// then listen to what happens until the file is ready.

const BASE = 'https://frogleo-image-to-3d.hf.space'
const SIZE = 768 // pixels of the square picture that is sent
const FACES = 40000 // enough for turned legs and buttons, and still quick to draw
const PATIENCE = 180000 // ms

// Only the furniture is sent, on white, not the room around it. Drawing it
// anew also drops what cameras hide in a file, like the place it was taken.
export const pictureFor = (image, cut) => {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, SIZE, SIZE)
  const { left, top, right, bottom } = cut.box
  const real = image.width / cut.width // the cut was made on a smaller copy
  const [w, h] = [(right - left + 1) * real, (bottom - top + 1) * real]
  const scale = (SIZE * 0.88) / Math.max(w, h)
  ctx.imageSmoothingQuality = 'high'
  const place = [left * real, top * real, w, h, (SIZE - w * scale) / 2, (SIZE - h * scale) / 2, w * scale, h * scale]
  ctx.drawImage(image, ...place)

  // the background is wiped away with a soft edge
  const mask = document.createElement('canvas')
  mask.width = cut.width
  mask.height = cut.height
  const paint = mask.getContext('2d')
  const pixels = paint.createImageData(cut.width, cut.height)
  for (let p = 0; p < cut.inside.length; p++) pixels.data[p * 4 + 3] = cut.inside[p] ? 255 : 0
  paint.putImageData(pixels, 0, 0)
  const layer = document.createElement('canvas')
  layer.width = layer.height = SIZE
  const soft = layer.getContext('2d')
  soft.imageSmoothingQuality = 'high'
  soft.drawImage(mask, left, top, right - left + 1, bottom - top + 1, ...place.slice(4))
  soft.globalCompositeOperation = 'source-in'
  soft.drawImage(canvas, 0, 0)
  ctx.fillRect(0, 0, SIZE, SIZE)
  ctx.drawImage(layer, 0, 0)
  return new Promise((done) => canvas.toBlob(done, 'image/png'))
}

// What went wrong, in words that help
const explain = (text = '') => {
  if (/quota|exceeded/i.test(text)) return 'The free 3D service makes only a few models a day for one internet connection, and today’s are used up. Try again tomorrow, or take the clean copy.'
  if (/no gpu|busy|too many|capacity|queue/i.test(text)) return 'All free graphics cards are busy right now. Try again in a few minutes, or take the clean copy.'
  if (/nsfw|inappropriate|unsafe/i.test(text)) return 'The 3D service did not accept this picture.'
  return 'The free 3D service did not answer as expected. Try again later, or take the clean copy.'
}

const json = { 'Content-Type': 'application/json' }

// onStep is told what is happening: 'send', 'line' with the place in the
// queue, 'build'. Returns the bytes of the .glb file.
const toShape = async (picture, { signal, onStep }) => {
  const limit = AbortSignal.any([signal, AbortSignal.timeout(PATIENCE)])
  const get = async (path, options = {}) => {
    const answer = await fetch(BASE + path, { ...options, signal: limit, credentials: 'omit' })
    if (!answer.ok) throw new Error(explain(answer.status === 429 ? 'too many' : ''))
    return answer
  }
  try {
    onStep('send')
    const form = new FormData()
    form.append('files', picture, 'furniture.png')
    const [config, [path]] = await Promise.all([get('/config').then((r) => r.json()), get('/upload', { method: 'POST', body: form }).then((r) => r.json())])
    const task = config.dependencies.find(({ api_name: name }) => name === 'gen_shape')
    if (!task) throw new Error(explain())
    const image = { path, meta: { _type: 'gradio.FileData' }, orig_name: 'furniture.png', url: `${BASE}/file=${path}` }
    const session = crypto.randomUUID().slice(0, 12)
    // steps, how closely to follow the picture, seed, detail, chunks, faces
    const data = [image, 5, 5.5, 1234, 256, 8000, FACES, false]
    await get('/queue/join', { method: 'POST', headers: json, body: JSON.stringify({ data, event_data: null, fn_index: task.id, trigger_id: null, session_hash: session }) })

    onStep('line')
    const news = (await get(`/queue/data?session_hash=${session}`)).body.pipeThrough(new TextDecoderStream()).getReader()
    let text = ''
    for (;;) {
      const { value, done } = await news.read()
      if (done) throw new Error(explain())
      text += value
      const parts = text.split('\n\n')
      text = parts.pop() // the last one may still be incomplete
      for (const part of parts) {
        if (!part.startsWith('data:')) continue
        const message = JSON.parse(part.slice(5))
        if (message.msg === 'estimation') onStep('line', message.rank)
        if (message.msg === 'process_starts') onStep('build')
        if (message.msg !== 'process_completed') continue
        news.cancel()
        const file = message.success && message.output.data?.find((item) => typeof item === 'string' && item.endsWith('.glb'))
        if (!file) throw new Error(explain(message.output?.error || ''))
        return await (await get(file.startsWith('/') ? file : `/file=${file}`)).arrayBuffer()
      }
    }
  } catch (error) {
    if (signal.aborted) throw error
    if (limit.aborted) throw new Error('The free 3D service took too long. Try again later, or take the clean copy.', { cause: error })
    if (error instanceof TypeError) throw new Error('The free 3D service cannot be reached. Check the internet connection, or take the clean copy, which works without it.', { cause: error })
    throw error
  }
}

export default toShape
