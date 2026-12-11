// Puts a design inside an exported SVG, and reads it back out again.
//
// The design (names, colours, walls, openings, furniture) is stored as JSON
// text in the SVG's <metadata> element, which drawing programs ignore. It
// sits in a CDATA section, where XML leaves the text exactly as it is, so
// the JSON needs no escaping. The only thing CDATA cannot hold is its own
// end marker "]]>", which is split in two if a name ever contains it.
//
// The JSON carries a small header, { app, version, design }, so a file from
// somewhere else is recognised and a later version of the format can still
// read older files.

export const DESIGN_TAG = 'roomcraft3d-design'
const APP = 'RoomCraft3D'
const VERSION = 1

export const wrapDesign = (design) => {
  const { projectName, roomName, wallColor, floorColor, walls, openings, furniture } = design
  const json = JSON.stringify({
    app: APP,
    version: VERSION,
    design: { projectName, roomName, wallColor, floorColor, walls, openings, furniture },
  })
  return `<![CDATA[${json.replaceAll(']]>', ']]]]><![CDATA[>')}]]>`
}

// Reads a design out of an SVG file the user picked. Returns the design, or
// throws an Error with a message that can be shown to the user as it is.
export const readDesignFile = async (file) => {
  const text = await file.text()
  const svg = new DOMParser().parseFromString(text, 'image/svg+xml')
  if (svg.querySelector('parsererror')) throw new Error('This file is not a valid SVG.')

  const tag = svg.querySelector(`metadata[id="${DESIGN_TAG}"]`)
  if (!tag) throw new Error('This SVG was not exported from RoomCraft3D, so it has no design inside.')

  let data
  try {
    data = JSON.parse(tag.textContent)
  } catch {
    throw new Error('The design inside this file is damaged.')
  }
  const design = data?.design
  if (data?.app !== APP || !design || !Array.isArray(design.walls)) {
    throw new Error('The design inside this file could not be read.')
  }

  // every list present, even in a file from a design without furniture
  return {
    ...design,
    walls: design.walls,
    openings: Array.isArray(design.openings) ? design.openings : [],
    furniture: Array.isArray(design.furniture) ? design.furniture : [],
  }
}
