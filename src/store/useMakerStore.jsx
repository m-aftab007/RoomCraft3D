// The Model Maker's work: the piece on the stage, what was said about it, and
// the way back.
//
// It lives outside the page, so the Image Studio can hand over a picture and
// a visit to the Room Designer does not lose the piece. The maker itself
// needs Three.js, so it is only fetched when something is made.

import { create } from 'zustand'

// built counts the new pieces: the stage lets the parts of each fly together
const nothing = { piece: null, messages: [], past: [], part: null, built: 0 }
const SAME = 900 // ms: a slider that is dragged is one change and not fifty

const tools = async () => {
  const [change, readWords, toItem, ideas, kinds, build, load, recolour] = await Promise.all([
    import('../maker/change.jsx'),
    import('../maker/readWords.jsx'),
    import('../maker/toItem.jsx'),
    import('../maker/ideas.jsx'),
    import('../planner/kinds.jsx'),
    import('../three/buildFurniture.jsx'),
    import('../three/loadModel.jsx'),
    import('../three/recolour.jsx'),
  ])
  return {
    changeByWords: change.default,
    readWords: readWords.default,
    toItem: toItem.default,
    ideasFor: ideas.default,
    kindOf: kinds.default,
    recipeOf: build.recipeOf,
    // the part of a model file that covers the most, usually its cloth or wood
    mainPart: async ({ model }) => recolour.partsOf(await load.default(model))[0]?.key,
  }
}

const useMakerStore = create((set, get) => {
  let last = { key: null, at: 0 } // the last change by hand
  const id = () => crypto.randomUUID()
  // Puts a new state in, with the old one to go back to
  const next = (more, said) => {
    const { piece, messages, past } = get()
    last = { key: null, at: 0 }
    set({ ...more, messages: [...messages, ...said.map((message) => ({ id: id(), ...message }))], past: [...past, { piece, messages }].slice(-40) })
  }

  return {
    ...nothing,

    // Words: a new piece, or a change of the one on the stage
    say: async (text) => {
      const words = text.trim()
      if (!words) return
      const { changeByWords, readWords, toItem, ideasFor, kindOf, mainPart } = await tools()
      const { piece, part, messages, built } = get()
      const me = { who: 'me', text: words }
      const fresh = readWords(words)

      if (piece) {
        const named = fresh.recipe?.type
        const same = !named || named === (piece.recipe?.type || kindOf(piece))
        const painted = piece.recipe ? null : part || (await mainPart(piece).catch(() => null))
        const done = same ? changeByWords(piece, words, painted) : { other: true }
        if (!done.other) {
          if (done.problem) return next({}, [me, { who: 'maker', title: done.problem, problem: true }])
          const changed = { ...piece, ...done.changes }
          return next({ piece: changed }, [me, { who: 'maker', title: 'Done.', words: done.understood, unknown: done.unknown, ideas: ideasFor(changed, messages.length) }])
        }
      }
      if (!fresh.recipe) return next({}, [me, { who: 'maker', title: 'Tell me which piece of furniture it is, like "blue velvet sofa" or "round marble table with golden legs".', problem: true }])
      const made = toItem(fresh.recipe, fresh.size)
      next({ piece: made, part: null, built: built + 1 }, [me, { who: 'maker', title: made.name, piece: made, words: fresh.understood.slice(1), unknown: fresh.unknown, others: fresh.others, ideas: ideasFor(made, messages.length) }])
    },

    // A new piece from words that come from another page. The one that was
    // on the stage is not lost: Undo goes back to it.
    begin: async (text) => {
      const { piece, messages, past } = get()
      set(nothing)
      await get().say(text)
      if (piece && get().piece) set({ past: [...past, { piece, messages }] })
    },

    // Begins with a piece of the catalogue or one of My Models
    start: async (item) => {
      const { toItem, ideasFor, recipeOf } = await tools()
      const { kind, id: own, name, width, depth, height, lift, model, turn, colors } = item
      const recipe = recipeOf({ ...item, itemId: kind || own })
      const piece = recipe ? toItem(recipe, item, name) : { id: kind || own, name, width, depth, height, lift, model, turn, colors }
      const { messages, built } = get()
      next({ piece, part: null, built: built + 1 }, [{ who: 'maker', title: name, piece, ideas: ideasFor(piece, messages.length), note: recipe ? null : 'An artist made this model, so its shape stays. Its size and colours are yours to change.' }])
    },

    // Shows a piece that was built from a photo (usePhotoStore.jsx). said is
    // the user's message, more what the answer says about it.
    put: async (piece, said, more) => {
      const { ideasFor } = await tools()
      const { messages, built } = get()
      next({ piece, part: null, built: built + 1 }, [said, { who: 'maker', title: piece.name, piece, ideas: ideasFor(piece, messages.length), ...more }])
    },

    // A change by hand. key says what was changed.
    change: (changes, key = Object.keys(changes).join()) => {
      const { piece, messages, past } = get()
      const now = Date.now()
      const goesOn = last.key === key && now - last.at < SAME
      last = { key, at: now }
      set({ piece: { ...piece, ...changes }, past: goesOn ? past : [...past, { piece, messages }].slice(-40) })
    },
    choosePart: (part) => set({ part }),

    undo: () => {
      const { past } = get()
      if (!past.length) return
      last = { key: null, at: 0 }
      set({ ...past.at(-1), past: past.slice(0, -1) })
    },
    clear: () => set(nothing),
  }
})

export default useMakerStore
