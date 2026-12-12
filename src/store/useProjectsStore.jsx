// The user's list of projects, for the My Projects page.
//
// The list is a copy of what is in the database. After a rename, copy or
// delete the copy is changed by hand, so the page does not have to download
// the whole list again.

import { create } from 'zustand'
import {
  listProjects,
  createProject,
  renameProject,
  duplicateProject,
  copyName,
  deleteProject,
} from '../lib/projects.jsx'

const useProjectsStore = create((set, get) => {
  // Runs a database action. A failure becomes a message for the page, so
  // every action does not need its own try and catch.
  const run = async (action) => {
    set({ error: '' })
    try {
      return await action()
    } catch (error) {
      set({ error: error.message || 'Something went wrong' })
      return null
    }
  }

  return {
    projects: [],
    loading: false,
    error: '', // the last failure, shown at the top of the page

    load: async () => {
      set({ loading: true })
      const projects = await run(listProjects)
      set({ loading: false, ...(projects && { projects }) })
    },

    // Returns the new project's id, so the page can open it in the editor.
    // design and thumbnail are there for a project started from a room
    // shape (see NameDialog); a blank one leaves them out.
    create: async (name, roomName, design, thumbnail) => {
      const row = await run(() => createProject({ name, roomName, design, thumbnail }))
      return row?.id ?? null
    },

    // Import: a design read from an exported SVG becomes a new project.
    // Returns its id, or null if the database refused (the error is set).
    importDesign: async (design, thumbnail) => {
      const { projectName, roomName, ...rest } = design
      const row = await run(() =>
        createProject({
          name: (projectName || 'Imported Project').trim(),
          roomName: roomName || 'Room 1',
          design: rest,
          thumbnail,
        }),
      )
      if (row) set((state) => ({ projects: [row, ...state.projects] }))
      return row?.id ?? null
    },

    rename: (id, name) =>
      run(async () => {
        await renameProject(id, name)
        set((state) => ({
          projects: state.projects.map((p) => (p.id === id ? { ...p, name } : p)),
        }))
      }),

    // Returns the copy's id, or null if it failed (the error is set).
    duplicate: (id) =>
      run(async () => {
        const { projects } = get()
        const original = projects.find((p) => p.id === id)
        const names = projects.map((p) => p.name)
        const copy = await duplicateProject(id, copyName(original.name, names))
        set((state) => ({ projects: [copy, ...state.projects] }))
        return copy.id
      }),

    // The project leaves the list at once, so deleting feels instant, and
    // the database is told after. If the database refuses, the project is
    // put back in its place (newest first) and the error is set.
    // Returns true when it is gone for good.
    remove: async (id) => {
      const project = get().projects.find((p) => p.id === id)
      set((state) => ({ projects: state.projects.filter((p) => p.id !== id) }))
      const done = await run(async () => {
        await deleteProject(id)
        return true
      })
      if (!done && project) {
        set((state) => ({
          projects: [...state.projects, project].sort((a, b) => b.updated_at.localeCompare(a.updated_at)),
        }))
      }
      return Boolean(done)
    },
  }
})

export default useProjectsStore
