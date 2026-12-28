// Sends the picture of a piece of furniture to a free public 3D service and
// gets its shape back as a .glb file, without colours.
//
// The service is the "Image-to-3D" page by frogleo on Hugging Face. It runs
// Tencent's open model Hunyuan3D-2mini on graphics cards that Hugging Face
// lends out for free, so there is no key and no account, but only a few
// models a day for each internet connection. It is not ours: it may be busy,
// asleep or gone one day. Then the "clean copy" (cleanCopy.jsx) still works.

import callSpace, { whenAgain } from '../lib/space.jsx'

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
const words = {
  quota: 'The free 3D service makes only a few models a day for one internet connection, and these are used up.',
  busy: 'All free graphics cards are busy right now. Try again in a few minutes, or take the clean copy.',
  refused: 'The 3D service did not accept this picture.',
  slow: 'The free 3D service took too long. Try again later, or take the clean copy.',
  offline: 'The free 3D service cannot be reached. Check the internet connection, or take the clean copy, which works without it.',
  other: 'The free 3D service did not answer as expected. Try again later, or take the clean copy.',
}

// onStep is told what is happening: 'send', 'line' with the place in the
// queue, 'build'. Returns the bytes of the .glb file.
const toShape = async (picture, { signal, onStep }) => {
  try {
    const { output, get } = await callSpace({
      base: BASE,
      name: 'gen_shape',
      files: [{ blob: picture, name: 'furniture.png' }],
      // steps, how closely to follow the picture, seed, detail, chunks, faces
      input: ([image]) => [image, 5, 5.5, 1234, 256, 8000, FACES, false],
      patience: PATIENCE,
      signal,
      onStep,
    })
    const file = output.find((item) => typeof item === 'string' && item.endsWith('.glb'))
    return await (await get(file.startsWith('/') ? file : `/file=${file}`)).arrayBuffer()
  } catch (error) {
    if (signal.aborted) throw error
    const more = error.reason === 'quota' ? ` ${whenAgain(error.cause)} The clean copy always works.` : ''
    throw new Error((words[error.reason] || words.other) + more, { cause: error })
  }
}

export default toShape
