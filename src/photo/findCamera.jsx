// From where was this photo taken? A shape that comes back from the 3D
// service stands straight and faces forward, but nobody says how the camera
// stood in the photo. To colour the shape from the photo that has to be known.
//
// So the shape is drawn in black and white from many directions, and each
// outline is laid over the one of the photo. The direction that covers it
// best wins, and is then improved in smaller and smaller steps.

import * as THREE from 'three'

const TILE = 64 // pixels of one little drawing
const GRID = 56 // outlines are compared on a grid of this many cells

// The outline in a picture, stretched evenly until it fills the grid, so its
// place and size in the picture do not matter. at(x, y) says 0 or 1.
const outlineOf = (at, { left, top, right, bottom }) => {
  const [w, h] = [right - left + 1, bottom - top + 1]
  const side = Math.max(w, h)
  const out = new Uint8Array(GRID * GRID)
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      const px = Math.floor(left + w / 2 + ((x + 0.5) / GRID - 0.5) * side)
      const py = Math.floor(top + h / 2 + ((y + 0.5) / GRID - 0.5) * side)
      if (px >= left && px <= right && py >= top && py <= bottom) out[y * GRID + x] = at(px, py)
    }
  }
  return out
}

// How well two outlines cover each other: 1 is perfect
const match = (a, b) => {
  let both = 0
  let any = 0
  for (let i = 0; i < a.length; i++) {
    both += a[i] & b[i]
    any += a[i] | b[i]
  }
  return any ? both / any : 0
}

const boxOf = (at, size) => {
  const box = { left: size, top: size, right: -1, bottom: -1 }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!at(x, y)) continue
      if (x < box.left) box.left = x
      if (x > box.right) box.right = x
      if (y < box.top) box.top = y
      if (y > box.bottom) box.bottom = y
    }
  }
  return box.right < 0 ? null : box
}

// view: { turn, rise } in degrees and how far away the camera is, in lengths
// of the furniture. The shape is 1 long and stands in the middle of 0, 0, 0.
export const aim = (camera, { turn, rise, away }) => {
  const [a, b] = [THREE.MathUtils.degToRad(turn), THREE.MathUtils.degToRad(rise)]
  camera.position.set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)).multiplyScalar(away)
  camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(0.92 / away))
  camera.near = away - 1
  camera.far = away + 1
  camera.lookAt(0, 0, 0)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  return camera
}

// renderer is shared with the painting. Returns { view, score }.
const findCamera = (renderer, geometry, cut) => {
  const wanted = outlineOf((x, y) => cut.inside[y * cut.width + x], cut.box)
  const scene = new THREE.Scene()
  const material = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide })
  scene.add(new THREE.Mesh(geometry, material))
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 10)
  const across = 16
  const target = new THREE.WebGLRenderTarget(TILE * across, TILE * across)
  const pixels = new Uint8Array(TILE * TILE * across * across * 4)

  // Draws up to 256 views side by side and gives each its score
  const judge = (views) => {
    renderer.setRenderTarget(target)
    renderer.setClearColor('#000000', 1)
    renderer.clear()
    target.scissorTest = true
    views.forEach((view, i) => {
      const [x, y] = [(i % across) * TILE, Math.floor(i / across) * TILE]
      target.viewport.set(x, y, TILE, TILE)
      target.scissor.set(x, y, TILE, TILE)
      renderer.setRenderTarget(target)
      renderer.render(scene, aim(camera, view))
    })
    renderer.readRenderTargetPixels(target, 0, 0, TILE * across, TILE * across, pixels)
    renderer.setRenderTarget(null)
    return views.map((view, i) => {
      const [x0, y0] = [(i % across) * TILE, Math.floor(i / across) * TILE]
      // the graphics chip counts rows from below
      const at = (x, y) => (pixels[((y0 + TILE - 1 - y) * TILE * across + x0 + x) * 4] > 100 ? 1 : 0)
      const box = boxOf(at, TILE)
      if (!box) return { view, score: 0 }
      // a chair looks nearly the same from the front and from behind, and
      // photos show the front, so far away directions need a better match
      const unlikely = Math.max(0, Math.abs(view.turn) - 60) * 0.004 + Math.max(0, view.rise - 45) * 0.003 + Math.max(0, -view.rise) * 0.004
      return { view, score: match(wanted, outlineOf(at, box)) - unlikely }
    })
  }

  const first = []
  for (let rise = -5; rise <= 65; rise += 7) for (let turn = -100; turn <= 100; turn += 9) first.push({ turn, rise, away: 2.6 })
  let best = judge(first).sort((a, b) => b.score - a.score).slice(0, 6)
  for (const step of [5, 2.5, 1.2, 0.6]) {
    const next = best.flatMap(({ view }) => {
      const around = [view]
      for (const [dt, dr, da] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1], [-1, 1, 1], [1, -1, 1], [-1, -1, 1], [0, 0, 1.25], [0, 0, 0.8], [1, 0, 1.25], [-1, 0, 1.25], [1, 0, 0.8], [-1, 0, 0.8]]) {
        around.push({ turn: view.turn + dt * step, rise: view.rise + dr * step, away: Math.min(8, Math.max(1.35, view.away * da ** (step / 5))) })
      }
      return around
    })
    best = judge(next).sort((a, b) => b.score - a.score).slice(0, 6)
  }
  target.dispose()
  material.dispose()
  return best[0]
}

export default findCamera
