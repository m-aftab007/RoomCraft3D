// Saving and sharing a room.
//
// A design is the part of the room store that describes the room: names,
// colours, walls, openings and furniture (not the undo history). It is used
// two ways:
//   - Save puts it in the user's projects table in Supabase, with a small
//     3D picture of the room for the My Projects page.
//   - Share puts it, as JSON text, inside a link. Whoever opens the link gets
//     the complete room rebuilt from the text.

import useRoomStore from './useRoomStore.jsx'
import { createProject, saveProject } from '../lib/projects.jsx'

const LINK_PREFIX = '#design='

// also used by the export (export/exportZip)
export const getDesign = () => {
  const { projectName, roomName, wallColor, floorColor, floorStyle, walls, openings, furniture } =
    useRoomStore.getState()
  return { projectName, roomName, wallColor, floorColor, floorStyle, walls, openings, furniture }
}

// Saves the room to the cloud and returns its project id. A room that has
// no project yet (it came from a share link) becomes a new project.
// Throws if the database refuses, so the caller can say so.
export const saveToCloud = async () => {
  const { projectId, setProjectId } = useRoomStore.getState()
  // the names have their own columns, the rest goes in the design column
  const { projectName, roomName, ...design } = getDesign()

  // The picture is made with Three.js. It is imported only here, when
  // saving, so Three.js is not part of the code every page downloads first.
  const { default: makeThumbnail } = await import('../three/makeThumbnail.jsx')

  const fields = {
    name: projectName.trim() || 'Untitled Project',
    roomName,
    design,
    thumbnail: await makeThumbnail(design),
  }

  if (projectId) {
    await saveProject(projectId, fields)
    return projectId
  }
  const row = await createProject(fields)
  setProjectId(row.id)
  return row.id
}

// The design goes after the # of the address. That part of a link is never
// sent to the server, the browser keeps it for the page. encodeURIComponent
// makes the JSON safe to put in a link.
export const makeShareLink = () =>
  window.location.origin + '/editor' + LINK_PREFIX + encodeURIComponent(JSON.stringify(getDesign()))

// The design carried by the current address, or null if there is none.
export const readShareLink = () => {
  const hash = window.location.hash
  if (!hash.startsWith(LINK_PREFIX)) return null
  try {
    return JSON.parse(decodeURIComponent(hash.slice(LINK_PREFIX.length)))
  } catch {
    return null
  }
}
