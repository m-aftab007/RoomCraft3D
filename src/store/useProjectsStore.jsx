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
  deleteProject,
} from '../lib/projects.jsx'

const useProjectsStore = create((set) => {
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

    duplicate: (id) =>
      run(async () => {
        const copy = await duplicateProject(id)
        set((state) => ({ projects: [copy, ...state.projects] }))
      }),

    remove: (id) =>
      run(async () => {
        await deleteProject(id)
        set((state) => ({ projects: state.projects.filter((p) => p.id !== id) }))
      }),
  }
})

export default useProjectsStore
