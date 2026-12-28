// Draws a picture from words, or changes one. Two services do it, both free
// and with open models:
//
//   ours   worker/index.mjs on Cloudflare: FLUX.1 schnell draws and FLUX.2
//          klein changes. It wants to know who asks, so it needs the log in.
//   space  free public pages on Hugging Face: Z-Image Turbo draws and FLUX.2
//          klein changes. They step in when ours cannot.

import { fit, requestImage } from '../components/editor/imageRequest.mjs'
import callSpace, { whenAgain } from '../lib/space.jsx'
import supabase from '../lib/supabase.jsx'
import { changing, drawing } from './words.jsx'

const DRAW = 'https://tongyi-mai-z-image-turbo.hf.space'
const CHANGE = 'https://black-forest-labs-flux-2-klein-4b.hf.space'
const PATIENCE = 45000 // ms for ours; it normally takes under ten seconds

const load = async (url) => {
  const image = new Image()
  image.src = url
  await image.decode()
  return image
}

// Any picture, drawn anew: smaller, and without what cameras hide in a file.
// place says where it goes: [x, y, width, height].
const redraw = async (url, width, height, place, type) => {
  const image = await load(url)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(image, ...place(image))
  return canvas.toDataURL(type, 0.9)
}
const toBlob = async (url) => (await fetch(url)).blob()

// The longest side becomes 1024 pixels and both can be divided by 16, as the
// models want it
const LONG = 1024
export const tidyPicture = async (url) => {
  const { width, height } = await load(url)
  const scale = Math.min(1, LONG / Math.max(width, height))
  const [w, h] = [width, height].map((side) => Math.max(256, Math.round((side * scale) / 16) * 16))
  return { url: await redraw(url, w, h, () => [0, 0, w, h], 'image/webp'), width: w, height: h }
}

// ---------- our own service ----------

const askOurs = async ({ text, mode, picture, signal }) => {
  const session = (await supabase?.auth.getSession())?.data.session
  if (!session) throw new Error('Not logged in.')
  const headers = { Authorization: `Bearer ${session.access_token}` }
  let body
  if (picture) {
    // it takes a small square, so other pictures get white bars
    const square = await redraw(picture.url, 480, 480, (image) => fit(image.width, image.height), 'image/jpeg')
    body = new FormData()
    body.set('mode', mode)
    body.set('prompt', text)
    body.set('reference', await toBlob(square), 'reference.jpg')
  } else {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify({ mode, prompt: text })
  }
  const data = await requestImage({ method: 'POST', redirect: 'error', signal: AbortSignal.any([signal, AbortSignal.timeout(PATIENCE)]), headers, body }, () => {})
  const type = data.startsWith('/9j/') ? 'image/jpeg' : data.startsWith('iVBOR') ? 'image/png' : null
  if (!type) throw new Error('This is not a picture.')
  const url = `data:${type};base64,${data}`
  if (!picture || Math.abs(picture.width / picture.height - 1) < 0.02) return url
  // and the bars are cut off again
  const [x, y, w, h] = fit(picture.width, picture.height).map((value) => value / 480)
  return redraw(url, picture.width, picture.height, () => [(-x / w) * picture.width, (-y / h) * picture.height, picture.width / w, picture.height / h], 'image/webp')
}

// ---------- the free pages ----------

const askSpace = async ({ text, mode, picture, signal, onStep }) => {
  const { output, get } = await callSpace(
    picture
      ? {
          base: CHANGE,
          name: 'infer',
          files: [{ blob: await toBlob(picture.url), name: 'picture.webp' }],
          // what to do, to which pictures, the quick model, seed, any seed, size, steps, guidance, no rewriting
          input: ([image]) => [changing(text, mode), [{ image, caption: null }], 'Distilled (4 steps)', 0, true, picture.width, picture.height, 4, 1, false],
          signal,
          onStep,
        }
      : {
          base: DRAW,
          name: 'generate',
          // what to draw, size, seed, steps, time shift, any seed, no earlier pictures
          input: () => [drawing(text, mode), mode === 'room' ? '1248x832 ( 3:2 )' : '1024x1024 ( 1:1 )', 42, 8, 3, true, []],
          signal,
          onStep,
        },
  )
  // one page answers with a picture, the other with a list of them
  const file = [output[0]].flat().at(-1)
  const blob = await (await get(`/file=${(file.image || file).path}`)).blob()
  return new Promise((done, fail) => {
    const reader = new FileReader()
    reader.onload = () => done(reader.result)
    reader.onerror = () => fail(reader.error)
    reader.readAsDataURL(blob)
  })
}

const words = {
  quota: 'The free pictures for this internet connection are used up for now.',
  busy: 'All free graphics cards are busy right now. Try again in a few minutes.',
  refused: 'The picture service did not accept these words.',
  slow: 'The picture service took too long. Try again later.',
  offline: 'The picture service cannot be reached. Check the internet connection.',
}

// text      what to draw, or what to change
// mode      'furniture' or 'room'
// picture   { url, width, height } to change, or nothing to draw a new one
// onStep    is told what is going on: 'draw', or 'send', 'line' and 'build' of
//           the free pages
// Returns { url, width, height, from }
const draw = async ({ text, mode, picture, signal, onStep }) => {
  let ours
  try {
    onStep('draw')
    return { ...(await tidyPicture(await askOurs({ text, mode, picture, signal }))), from: 'ours' }
  } catch (error) {
    if (signal.aborted) throw error
    ours = error
  }
  try {
    return { ...(await tidyPicture(await askSpace({ text, mode, picture, signal, onStep }))), from: 'space' }
  } catch (error) {
    if (signal.aborted) throw error
    // "Two images per minute" is the more useful of the two answers
    const why = /per minute/.test(ours.message) ? ours.message : words[error.reason] || 'The picture service did not answer as expected. Try again later.'
    throw new Error(error.reason === 'quota' && why === words.quota ? `${why} ${whenAgain(error.cause)}` : why, { cause: error })
  }
}

export default draw
