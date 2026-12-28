// The Image Studio: the pictures, which one hangs on the wall, and the
// request that is under way.
//
//   pictures   oldest first, [{ id, time, url, width, height, mode, said, asked, text, from, before }]
//              said is what the user wrote last for it and asked all of it;
//              text describes all that is in it, with everything that was
//              changed since. There is one picture of each thing: a change
//              takes the place of the picture, which is kept in before for
//              one step back.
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

  // old: the picture whose place it takes, if there is one
  const hang = (picture, old) => {
    const one = { ...picture, id: crypto.randomUUID(), time: Date.now() }
    const all = [...get().pictures.filter(({ id }) => id !== old?.id), one]
    const drop = all.slice(0, -MOST).map(({ id }) => id)
    if (old) drop.push(old.id)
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

    // the picture as it was before the last change
    undo: (id) => {
      const now = get().pictures.find((one) => one.id === id)
      if (now?.before) hang(now.before, now)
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
        const shows = picture ? await afterChange(picture.text, text) : text
        if (running === controller) {
          // the same words again are another try at the same picture
          const same = (one) => one.mode === mode && one.said.toLowerCase() === said.toLowerCase()
          const old = picture || get().pictures.findLast(same)
          const asked = picture ? [...(picture.asked || [picture.said]), said].filter(Boolean) : [said]
          hang({ ...drawn, mode, said, asked, text: shows, before: old && { ...old, before: undefined } }, old)
        }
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
