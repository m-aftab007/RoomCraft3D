// Reading and writing the projects table in Supabase.
//
// Every function here asks the database for one thing. None of them sends
// the user's id: the table fills user_id in itself, and Row Level Security
// only ever shows a user their own rows (see supabase/schema.sql).
//
// On failure they throw, and the caller decides what to tell the user.

import supabase from './supabase.jsx'

// The My Projects page does not need the designs themselves, which can be
// large, so the list leaves the design column out.
const CARD_COLUMNS = 'id, name, room_name, thumbnail, updated_at'

// Supabase answers with { data, error } instead of throwing
const check = ({ data, error }) => {
  if (error) throw error
  return data
}

const now = () => new Date().toISOString()

export const listProjects = async () =>
  check(await supabase.from('projects').select(CARD_COLUMNS).order('updated_at', { ascending: false }))

export const getProject = async (id) => check(await supabase.from('projects').select('*').eq('id', id).single())

// .select().single() asks for the new row back, so its id is known
export const createProject = async ({ name, roomName, design = {}, thumbnail = null }) =>
  check(
    await supabase
      .from('projects')
      .insert({ name, room_name: roomName, design, thumbnail })
      .select(CARD_COLUMNS)
      .single(),
  )

export const saveProject = async (id, { name, roomName, design, thumbnail }) =>
  check(
    await supabase
      .from('projects')
      .update({ name, room_name: roomName, design, thumbnail, updated_at: now() })
      .eq('id', id)
      .select('id')
      .single(),
  )

export const renameProject = async (id, name) =>
  check(await supabase.from('projects').update({ name, updated_at: now() }).eq('id', id))

// The name for a copy: "Demo 1" becomes "Demo 1 copy (1)", the next copy
// "Demo 1 copy (2)", and so on, using the first number not taken yet.
// Copying a copy counts from the original name, so "Demo 1 copy (1)" gives
// "Demo 1 copy (2)" and never "Demo 1 copy (1) copy (1)". The old style,
// "Demo 1 (copy) (copy)", is cleaned up the same way.
//   takenNames  the names of the user's projects
export const copyName = (name, takenNames) => {
  const base = name.replace(/( copy \(\d+\)| \(copy\))+$/, '')
  let n = 1
  while (takenNames.includes(`${base} copy (${n})`)) n++
  return `${base} copy (${n})`
}

export const duplicateProject = async (id, name) => {
  const original = await getProject(id)
  return createProject({
    name,
    roomName: original.room_name,
    design: original.design,
    thumbnail: original.thumbnail,
  })
}

export const deleteProject = async (id) => check(await supabase.from('projects').delete().eq('id', id))

// A row from the table, in the shape the room store's loadDesign expects.
// The names live in their own columns, so the page can list them without
// downloading the designs.
export const toDesign = (row) => ({
  ...row.design,
  projectName: row.name,
  roomName: row.room_name,
})
