// The Export button: one zip file with four things in it
//   floor-plan-2d.png   the 2D plan as a picture (canvas/planPng)
//   room-3d.png         a large 3D picture from the "perfect angle"
//                       (three/photoCamera), with models, colours, shadows
//   floor-plan.svg      the plan as a vector drawing that also carries the
//                       whole design, so it can be imported again
//   design.json         the whole design as plain data, also for Import
//
// This file is loaded only when Export is clicked (see TopBar), because it
// brings Three.js and the zip library with it.
//
// The zip is made with fflate, a small zip library. PNG pictures are
// already compressed, so they are stored as they are (level 0); only the
// SVG and the JSON, which are text, are compressed.

import { zipSync, strToU8 } from 'fflate'
import planPng from '../canvas/planPng.jsx'
import planSvg from './planSvg.jsx'
import { designJson } from './designFile.jsx'
import download, { fileName } from './download.jsx'
import renderRoom from '../three/renderRoom.jsx'
import aimPhotoCamera from '../three/photoCamera.jsx'

const PHOTO = { width: 1920, height: 1200 }

// the 3D picture, or null for a room with nothing in it
const roomPhoto = (design) => {
  if (design.walls.length === 0 && design.furniture.length === 0) return null
  return renderRoom(design, {
    ...PHOTO,
    background: '#eef2ec',
    aim: aimPhotoCamera,
    // no ground around the room, and no walls hiding what is inside it
    tightFloor: true,
    cutaway: true,
    capture: (canvas) => new Promise((resolve) => canvas.toBlob(resolve, 'image/png')),
  })
}

const bytesOf = async (blob) => new Uint8Array(await blob.arrayBuffer())

// design: the whole design, as the room store holds it.
// Resolves when the download has started.
const exportZip = async (design) => {
  const [plan, photo] = await Promise.all([planPng(design), roomPhoto(design)])

  const files = {
    'floor-plan-2d.png': [await bytesOf(plan), { level: 0 }],
    'floor-plan.svg': strToU8(planSvg(design)),
    'design.json': strToU8(designJson(design)),
  }
  if (photo) files['room-3d.png'] = [await bytesOf(photo), { level: 0 }]

  const zip = zipSync(files, { level: 6 })
  download(new Blob([zip], { type: 'application/zip' }), `${fileName(design.projectName)}.zip`)
}

export default exportZip
