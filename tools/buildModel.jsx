// Builds one model for makeModel.js, with the same code as the Model Maker in
// the app. It runs in a hidden browser.

import { formatLength } from '../src/lib/units.jsx'
import readWords from '../src/maker/readWords.jsx'
import toItem from '../src/maker/toItem.jsx'
import types from '../src/maker/types.jsx'
import useMakerStore from '../src/store/useMakerStore.jsx'
import usePhotoStore from '../src/store/usePhotoStore.jsx'
import exportGlb from '../src/three/exportGlb.jsx'
import pictureOf from '../src/three/pictureOf.jsx'

const PICTURE = 1000 // pixels

// files travel out of the browser as text
const asDataUrl = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })

// The photo takes the same way as in the app, through its two stores
const steps = {
  send: 'sending the photo to the free 3D service',
  line: 'waiting for a free graphics card',
  build: 'building the shape',
  fetch: 'fetching it',
  paint: 'giving it colours and materials',
}
usePhotoStore.subscribe(({ step }, before) => {
  if (step && step !== before.step) console.log(`  ${steps[step]} ...`)
})
const fromPhoto = async ({ name, url }, text, exact) => {
  const file = new File([await (await fetch(url)).blob()], name, { type: url.match(/^data:([^;]+)/)[1] })
  await usePhotoStore.getState().open(file, text)
  const { plain } = usePhotoStore.getState().cut
  await usePhotoStore.getState().build(exact ? 'shape' : 'copy')
  const { problem } = usePhotoStore.getState()
  if (problem) throw new Error(problem)
  const { piece, messages } = useMakerStore.getState()
  return { piece, understood: messages.at(-1).words.map((word) => word.text), plain }
}

// job: { text, photo, exact }. text says what it is, photo is { name, url }.
// Returns { name, size, understood, unknown, others, plain, model, picture },
// or { kinds } when the text names no furniture.
const buildModel = async ({ text, photo, exact }) => {
  const read = readWords(text)
  if (!read.recipe) return { kinds: Object.values(types).map((type) => type.label) }
  const { unknown, others } = read
  const made = photo ? await fromPhoto(photo, text, exact) : { piece: toItem(read.recipe, read.size), understood: read.understood.slice(1) }
  const { piece } = made
  return {
    name: piece.name,
    size: [piece.width, piece.depth, piece.height].map(formatLength).join(' x ') + ' high',
    understood: made.understood,
    unknown,
    others,
    plain: made.plain ?? true,
    model: await asDataUrl(await exportGlb(piece)),
    picture: await pictureOf(piece, PICTURE),
  }
}

export default buildModel
