// The Image Studio: the pictures, which one hangs on the wall, and the
// request that is under way.
//
//   pictures   oldest first, [{ id, time, url, width, height, mode, said, text, from }]
//              said is what the user wrote for it; text describes all that
//              is in it, with everything that was changed since
//   chosen     the id of the one on the wall
//   mode       what a new picture shows: 'furniture' or 'room'
//   change     true when the next words are about the picture on the wall
//   busy       { said, step, count } while one is being drawn. count is how
//              many are before us in the line, or how many percent have arrived

import { create } from 'zustand'
import { changeShelf, readPictures } from '../pictures/shelf.jsx'

const MOST = 30 // the oldest are dropped

const toUrl = (file) =>
  new Promise((done, fail) => {
    const reader = new FileReader()
    reader.onload = () => done(reader.result)
    reader.onerror = () => fail(new Error('This picture cannot be read.'))
    reader.readAsDataURL(file)
  })

const useImageStore = create((set, get) => {
  let running = null // stops the request
  let loaded = false

  const hang = (picture) => {
    const one = { id: crypto.randomUUID(), time: Date.now(), ...picture }
    const all = [...get().pictures, one]
    const drop = all.slice(0, -MOST).map(({ id }) => id)
    changeShelf({ put: one, drop })
    set({ pictures: all.slice(-MOST), chosen: one.id, change: true, mode: one.mode, problem: null })
    return one
  }

  return {
    pictures: [],
    chosen: null,
    mode: 'furniture',
    change: false,
    busy: null,
    problem: null,

    // the pictures of earlier visits
    load: async () => {
      if (loaded) return
      loaded = true
      const old = await readPictures()
      const known = new Set(get().pictures.map(({ id }) => id))
      set(({ pictures, chosen }) => ({ pictures: [...old.filter(({ id }) => !known.has(id)), ...pictures], chosen: chosen || old.at(-1)?.id || null, change: Boolean(chosen || old.length) }))
    },

    setMode: (mode) => set({ mode, problem: null }),
    setChange: (change) => set({ change, problem: null }),
    choose: (id) => set((state) => ({ chosen: id, change: true, mode: state.pictures.find((one) => one.id === id).mode, problem: null })),
    remove: (id) => {
      changeShelf({ drop: [id] })
      set((state) => {
        const at = state.pictures.findIndex((one) => one.id === id)
        const pictures = state.pictures.filter((one) => one.id !== id)
        const chosen = state.chosen === id ? (pictures[at] || pictures.at(-1))?.id || null : state.chosen
        return { pictures, chosen, change: state.change && Boolean(chosen) }
      })
    },

    // a picture of one's own, as a File
    add: async (file) => {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 15 * 1024 * 1024) throw new Error('Choose a JPG, PNG or WebP picture of up to 15 MB.')
      const { tidyPicture } = await import('../pictures/draw.jsx')
      const picture = await tidyPicture(await toUrl(file)).catch(() => {
        throw new Error('This picture cannot be opened.')
      })
      hang({ ...picture, mode: get().mode, said: '', text: '', from: 'own' })
    },

    // draws what was said, or changes the picture on the wall
    say: async (words) => {
      const said = words.trim()
      const { pictures, chosen, change, mode, busy } = get()
      if (!said || busy) return
      const picture = change ? pictures.find(({ id }) => id === chosen) : null
      const controller = (running = new AbortController())
      set({ busy: { said, step: 'draw', count: 0 }, problem: null })
      try {
        const [{ default: draw }, { inEnglish, afterChange }] = await Promise.all([import('../pictures/draw.jsx'), import('../pictures/words.jsx')])
        const text = (await inEnglish(said)).slice(0, 400)
        const drawn = await draw({
          text,
          mode,
          picture,
          signal: controller.signal,
          onStep: (step, count = 0) => running === controller && set({ busy: { said, step, count } }),
        })
        if (running === controller) hang({ ...drawn, mode, said, text: picture ? await afterChange(picture.text, text) : text })
      } catch (error) {
        if (running === controller) set({ problem: { said, text: error.message } })
      }
      if (running === controller) set({ busy: null })
    },
    // draws something new, whatever hangs on the wall: for words that come
    // from another page
    begin: (words, mode) => {
      get().stop()
      set({ mode, change: false, problem: null })
      return get().say(words)
    },
    stop: () => {
      running?.abort()
      running = null
      set({ busy: null })
    },
  }
})

export default useImageStore
