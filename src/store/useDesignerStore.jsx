// The Room Designer's conversation: what was said, the room it led to, and
// the way back.
//
// It lives outside the page, so a visit to the Model Maker does not lose the
// room. It is not saved anywhere: "Open in the editor" makes a project of it.
//
// The planner (planner/talk.jsx) needs the furniture maker and with it
// Three.js, so it is only fetched with the first message.
//
// The editor has a conversation like this too, about the room that is open
// there (useArrangeStore.jsx). So the store is made by a function, and the
// parts of the conversation ask with useDesigner for the one they belong to.

import { createContext, useContext } from 'react'
import { create, useStore } from 'zustand'
import catalogue from '../data/furniture.jsx'
import { ask, payload, roomContext } from '../lib/assistant.jsx'
import useMyModelsStore from './useMyModelsStore.jsx'

const items = catalogue.flatMap((group) => group.items)
const WAIT = 38000 // ms the online assistant may take
const nothing = { messages: [], session: null, design: null, options: [], words: {}, title: null, past: [], busy: null }

const plain = (title) => ({ title, points: [], notes: [], problems: [], chips: [] })

// What the page shows of a session: the chosen layout as a design, all
// layouts for the little plans, and what each piece is called in a message
export const shown = (planner, session) => ({
  session,
  design: session.plan ? planner.toDesign(session) : null,
  options: session.options.filter(({ asDrawn }) => !asDrawn).map((layout) => ({ design: planner.toDesign(session, layout), score: layout.score })),
  words: Object.fromEntries(session.items.map((item) => [item.key, planner.wordFor(item)])),
  title: session.plan ? planner.titleOf(session) : null,
})

export const createDesigner = () => create((set, get) => {
  let waiting = null // the request to the online assistant that is under way
  const add = (message) => {
    const id = crypto.randomUUID()
    set((state) => ({ messages: [...state.messages, { id, ...message }] }))
    return id
  }
  const change = (id, more) => set((state) => ({ messages: state.messages.map((message) => (message.id === id ? { ...message, ...more } : message)) }))

  return {
    ...nothing,
    // Google Gemini is only asked after the user has agreed to it once
    online: false,
    add,

    // One message. Returns 'open' when it asks to open the room in the editor.
    send: async (text) => {
      const words = text.trim()
      const before = get()
      if (!words || before.busy) return null
      add({ who: 'me', text: words })
      set({ busy: 'plan' })
      let planner
      let result
      try {
        planner = await import('../planner/talk.jsx')
        result = await planner.default(before.session || planner.newSession(), words, { own: useMyModelsStore.getState().models, catalogue: items })
      } catch (error) {
        console.error(error)
        add({ who: 'planner', reply: plain('Something went wrong while I arranged this. Please say it another way.') })
        set({ busy: null })
        return null
      }

      if (result.session) set({ ...shown(planner, result.session), past: [...before.past, { session: before.session, messages: before.messages }].slice(-30) })
      set({ busy: null })
      if (result.open) {
        add({ who: 'planner', reply: plain('I open it in the editor.') })
        return 'open'
      }
      const id = add({ who: 'planner', reply: result.reply, question: result.question })
      if (result.question && get().online) get().askOnline(id)
      return null
    },

    // Another one of the layouts, with its own reasons. Clicking through them
    // leaves one message behind and not ten.
    pick: async (n) => {
      const { session, messages, busy } = get()
      if (busy || !session?.options[n] || session.picked === n) return
      const planner = await import('../planner/talk.jsx')
      const { session: next, reply } = await planner.default(session, `option ${n + 1}`)
      const kept = messages.at(-1).option ? messages.slice(0, -1) : messages
      set({ ...shown(planner, next), messages: [...kept, { id: crypto.randomUUID(), who: 'planner', option: true, reply }] })
    },

    // Takes the last change back and returns the words that led to it, so
    // they can be said differently
    undo: async () => {
      const { past, messages, busy } = get()
      if (!past.length || busy) return ''
      const before = past.at(-1)
      const said = messages[before.messages.length]?.text || ''
      const planner = await import('../planner/talk.jsx')
      set({ ...(before.session ? shown(planner, before.session) : { session: null, design: null, options: [], words: {}, title: null }), messages: before.messages, past: past.slice(0, -1) })
      return said
    },

    // The question of a message goes to Google Gemini, together with the
    // room's measurements (see lib/assistant.jsx)
    askOnline: async (id) => {
      const { messages, design, busy } = get()
      const message = messages.find((one) => one.id === id)
      if (!message?.question || busy) return
      const controller = new AbortController()
      waiting = controller
      const timer = setTimeout(() => controller.abort('late'), WAIT)
      set({ busy: 'ask', online: true })
      change(id, { failed: null })
      try {
        const context = roomContext(design || { walls: [], openings: [], furniture: [] })
        const before = messages.filter((one) => one.answer).map(({ question, answer }) => ({ question, answer }))
        change(id, { answer: await ask(payload(context, message.question, before), controller.signal, () => {}) })
      } catch (error) {
        const why = controller.signal.aborted ? (controller.signal.reason === 'late' ? 'It took too long.' : null) : error instanceof TypeError ? 'There is no connection to it.' : error.message
        change(id, { failed: why || 'You stopped it.' })
      } finally {
        clearTimeout(timer)
        waiting = null
        set({ busy: null })
      }
    },
    stop: () => waiting?.abort('stopped'),

    // A new room from words that come from another page. The room that was
    // there is not lost: Undo goes back to it.
    begin: async (text) => {
      waiting?.abort('stopped')
      const { session, messages, past } = get()
      set(nothing)
      const next = await get().send(text)
      if (session && get().session) set({ past: [...past, { session, messages }] })
      return next
    },

    clear: () => {
      waiting?.abort('stopped')
      set(nothing)
    },
  }
})

const useDesignerStore = createDesigner()

// Which conversation a component belongs to: the one of the Room Designer,
// or what a provider around it says
export const DesignerContext = createContext(useDesignerStore)
export const useDesigner = (selector) => useStore(useContext(DesignerContext), selector)

export default useDesignerStore
