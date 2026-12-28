// The picture that is being turned into a model. The Image Studio puts one
// in here and opens the Model Maker, which shows it in its conversation.
//
//   photo    { url, text }: the picture, and what the user says it shows
//   cut      the furniture cut out of it: { url, small, plain }. url is as large
//            as the picture, for the preview; small is only the furniture
//   step     what is being done: 'send', 'line', 'build', 'fetch' or 'paint'
//   count    how many are before us in the line, or how many percent of the
//            shape have been fetched
//   problem  why it did not work, in words

import { create } from 'zustand'
import useMakerStore from './useMakerStore.jsx'

const LARGEST = 1280 // pixels; more shows nothing more on a piece of furniture

const load = async (url) => {
  const image = new Image()
  image.src = url
  await image.decode()
  return image
}

// Any picture file as a data URL of a sensible size
const shrink = async (file) => {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 15 * 1024 * 1024) throw new Error('Choose a JPG, PNG or WebP picture of up to 15 MB.')
  const address = URL.createObjectURL(file)
  try {
    const image = await load(address).catch(() => {
      throw new Error('This picture cannot be opened.')
    })
    const scale = Math.min(1, LARGEST / Math.max(image.width, image.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(image.width * scale)
    canvas.height = Math.round(image.height * scale)
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
    // PNG and WebP may be see-through where there is no furniture
    return canvas.toDataURL(file.type === 'image/jpeg' ? 'image/jpeg' : 'image/webp', 0.92)
  } finally {
    URL.revokeObjectURL(address)
  }
}

const nothing = { photo: null, cut: null, frame: null, step: null, count: 0, problem: null }

const usePhotoStore = create((set, get) => {
  let running = null // stops the call to the 3D service
  let ready = null // { image, cut }, the result of the last cut

  const cutIt = async () => {
    const { photo, frame } = get()
    const image = await load(photo.url)
    const { default: cutOut } = await import('../photo/cutOut.jsx')
    const cut = cutOut(image, frame)
    if (get().photo !== photo || get().frame !== frame) return
    ready = { image, cut }
    // the preview: the furniture without its background
    const { width, height, inside } = cut
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    ctx.drawImage(image, 0, 0, width, height)
    const pixels = ctx.getImageData(0, 0, width, height)
    for (let p = 0; p < inside.length; p++) if (!inside[p]) pixels.data[p * 4 + 3] = 0
    ctx.putImageData(pixels, 0, 0)
    const { left, top, right, bottom } = cut.box
    const small = document.createElement('canvas')
    small.width = Math.max(1, right - left + 1)
    small.height = Math.max(1, bottom - top + 1)
    small.getContext('2d').drawImage(canvas, -left, -top)
    set({ cut: { url: canvas.toDataURL('image/webp', 0.9), small: small.toDataURL('image/webp', 0.9), plain: cut.plain } })
  }

  return {
    ...nothing,

    // picture: a File, or a data URL from the Image Studio
    open: async (picture, text = '') => {
      get().close()
      const url = typeof picture === 'string' ? picture : await shrink(picture)
      set({ photo: { url, text } })
      await cutIt()
    },
    setText: (text) => set(({ photo }) => ({ photo: { ...photo, text }, problem: null })),
    // the box the user drew around the furniture, as shares of the picture
    setFrame: (frame) => {
      set({ frame, cut: null, problem: null })
      return cutIt()
    },
    close: () => {
      running?.abort()
      running = ready = null
      set(nothing)
    },
    stop: () => {
      running?.abort()
      set({ step: null })
    },

    // way: 'shape' for the exact shape from the 3D service, or 'copy'
    build: async (way) => {
      const { photo, cut } = get()
      const [{ default: readWords }, { default: cleanCopy }] = await Promise.all([import('../maker/readWords.jsx'), import('../photo/cleanCopy.jsx')])
      const read = readWords(photo.text)
      if (!read.recipe) return set({ problem: 'Say what it is first, like “chair” or “wooden bed”. I need it for the size and the materials.' })
      const copy = cleanCopy(ready.cut, photo.text)
      const said = { who: 'me', text: photo.text, picture: cut.small }
      const { put } = useMakerStore.getState()

      if (way === 'copy') {
        await put(copy.item, said, {
          words: copy.colors.map(({ part, color }) => ({ text: part, color })),
          note: 'My own model in the colours of your picture. The design is mine, so change what is different: say it here, or use the panel for the parts.',
        })
        return get().close()
      }

      const controller = (running = new AbortController())
      const mine = () => running === controller && !controller.signal.aborted
      set({ step: 'send', count: 0, problem: null })
      try {
        const { default: toShape, pictureFor } = await import('../photo/toShape.jsx')
        const bytes = await toShape(await pictureFor(ready.image, ready.cut), {
          signal: controller.signal,
          onStep: (step, count = 0) => mine() && set({ step, count }),
        })
        if (!mine()) return
        set({ step: 'paint' })
        const { default: photoToModel } = await import('../photo/photoToModel.jsx')
        const { item, looks } = await photoToModel({ bytes, cut: ready.cut, read, name: copy.item.name })
        if (!mine()) return
        const { default: materials } = await import('../maker/materials.jsx')
        await put(item, said, {
          words: looks.map(({ name, material, color }) => ({ text: `${name}: ${materials[material].label.toLowerCase()}`, color })),
          note: 'Built after your picture. What it does not show, like the back, is a guess. Size and colours are yours to change. The file is kept in this browser, so download the GLB if you want it on other computers.',
        })
        get().close()
      } catch (error) {
        if (mine()) set({ step: null, problem: error.message })
      }
    },
  }
})

export default usePhotoStore
