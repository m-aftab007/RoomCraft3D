// "My Models": furniture the user made or brought in, ready to be placed in
// any project.
//
// A made model is only its recipe, a few hundred letters, and a model file is
// kept by the browser's database (three/localGlb.mjs). So the list itself is
// small and lives in localStorage, on this computer. Pieces that are already
// in a room do not depend on it: they carry their recipe with them.

import { create } from 'zustand'

const KEY = 'my-models'
const MOST = 60 // the oldest are dropped, the browser gives us about 5 MB

const read = () => {
  try {
    const list = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(list) ? list.filter((item) => item?.id && item.name && item.width > 0) : []
  } catch {
    return [] // nothing saved yet, or storage is switched off
  }
}
const write = (models) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(models))
  } catch {
    // storage is full or switched off: the list still works until the page closes
  }
  return { models }
}

const useMyModelsStore = create((set) => ({
  models: read(),
  // item is like a catalogue item, see maker/toItem.jsx. picture is a data URL.
  addModel: (item, picture) => {
    const model = { ...item, id: 'mine-' + crypto.randomUUID(), kind: item.id, picture }
    set((state) => write([model, ...state.models].slice(0, MOST)))
    return model
  },
  removeModel: (id) => set((state) => write(state.models.filter((model) => model.id !== id))),
}))

export default useMyModelsStore
