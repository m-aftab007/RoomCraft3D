// Makes a still picture look like a photo.
//
// While the camera moves, the 3D view is drawn the quick way: one hard sun
// shadow and an even light from everywhere. Real light is softer. The sun is
// not a point, so shadows get blurry further away from what casts them, and
// the light of the sky comes from all directions, so corners and the floor
// under a sofa are darker.
//
// Working that out properly is slow, so it is done like a long exposure:
// once the camera rests, the room is drawn dozens of times. Each time the
// sun has moved a hair, the sky light comes from another direction, and the
// camera is shifted by part of a pixel. The average of all those pictures
// has soft shadows, dark corners and smooth edges. After about a second it
// is finished, and as soon as anything moves the quick way takes over again.

import * as THREE from 'three'

// Meshes on this layer are the quick stand-ins for soft light (the dark rims
// along the walls and under the furniture, see softEdges.jsx). They are left
// out here, because this draws the real thing.
export const QUICK_ONLY = 1

// Points that fill a square evenly, one after another. Random points leave
// clumps and holes, these (the "R2 sequence") do not, so fewer are needed.
const spread = (i) => [(0.5 + i * 0.7548776662) % 1, (0.5 + i * 0.5698402909) % 1]

const fullScreen = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`

// adds one more picture to the average
const blend = `
uniform sampler2D before;
uniform sampler2D picture;
uniform float share;
varying vec2 vUv;
void main() { gl_FragColor = mix(texture2D(before, vUv), texture2D(picture, vUv), share); }`

// Shows the average on the screen. The quick picture fades over into it, so
// it seems to develop instead of jumping.
//
// The room is drawn without the sky, on nothing. Light has to be squeezed
// into what a screen can show (tone mapping), but the sky is a finished
// picture that is shown as it is. So the sky is drawn first and this is laid
// over it, see-through where the room is.
const show = `
uniform sampler2D quick;
uniform sampler2D average;
uniform float progress;
varying vec2 vUv;
void main() {
  vec4 color = texture2D(average, vUv);
  float alpha = clamp(color.a, 0.0, 1.0);
  gl_FragColor = vec4(color.rgb / max(alpha, 0.001), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = mix(texture2D(quick, vUv), vec4(gl_FragColor.rgb * alpha, alpha), progress);
}`

// lights comes from addLighting (stage.jsx). steps is how many pictures go
// into the average. Screens with very many pixels get a slightly smaller
// picture (maxPixels), so the graphics memory of a laptop is enough.
const createFine = ({ renderer, scene, camera, lights, steps = 48, maxPixels = 3.2e6 }) => {
  // whole numbers of light are too coarse for an average of dozens of
  // pictures, so it is kept as decimal numbers where the graphics card can
  const exact = renderer.extensions.has('EXT_color_buffer_float') ? THREE.FloatType : THREE.HalfFloatType
  const smooth = exact === THREE.HalfFloatType || renderer.extensions.has('OES_texture_float_linear') ? THREE.LinearFilter : THREE.NearestFilter
  const target = (type, depthBuffer) =>
    new THREE.WebGLRenderTarget(1, 1, { type, depthBuffer, minFilter: smooth, magFilter: smooth })
  const picture = target(THREE.HalfFloatType, true)
  let average = target(exact, false)
  let next = target(exact, false)
  let quick = null // a copy of the quick picture on the screen

  const material = (fragmentShader, uniforms) =>
    new THREE.ShaderMaterial({ vertexShader: fullScreen, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending })
  const mixer = material(blend, { before: { value: null }, picture: { value: null }, share: { value: 1 } })
  const screen = material(show, { quick: { value: null }, average: { value: null }, progress: { value: 0 } })
  // laid over the sky: its own colours already are multiplied by their alpha
  Object.assign(screen, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, transparent: true })
  const behind = new THREE.Scene() // nothing but the sky or the background colour
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), screen)
  sheet.frustumCulled = false
  const flat = new THREE.OrthographicCamera()
  const drawSheet = (use, where) => {
    sheet.material = use
    renderer.setRenderTarget(where)
    renderer.render(sheet, flat)
    renderer.setRenderTarget(null)
  }

  const size = new THREE.Vector2()
  const home = new THREE.Vector3()
  const clear = new THREE.Color()
  const [aside, above, towards] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
  let done = 0
  let frame = 0
  let gone = false

  // Draws the room once more and adds it to the average
  const step = () => {
    const { sun, sky, ambient } = lights
    const { width, height } = picture
    const [a, b] = spread(done)
    const [c, d] = spread(done + 97)

    // the sun wanders over a small disc around its place
    home.copy(sun.position)
    towards.subVectors(sun.position, sun.target.position)
    const far = towards.length()
    aside.crossVectors(towards, THREE.Object3D.DEFAULT_UP).normalize()
    above.crossVectors(aside, towards).normalize()
    const reach = Math.sqrt(a) * far * 0.035
    sun.position.addScaledVector(aside, Math.cos(b * Math.PI * 2) * reach).addScaledVector(above, Math.sin(b * Math.PI * 2) * reach)

    // the sky light comes from somewhere in the dome above, most often from
    // high up, where it is strongest
    const wide = Math.sqrt(c * 0.94)
    sky.position.set(Math.cos(d * Math.PI * 2) * wide, Math.sqrt(1 - wide * wide), Math.sin(d * Math.PI * 2) * wide)
    sky.position.multiplyScalar(far).add(sun.target.position)

    // part of the even light is swapped for the light of the sky
    const [oldAmbient, oldGlow] = [ambient.intensity, scene.environmentIntensity]
    ambient.intensity = oldAmbient * 0.62
    scene.environmentIntensity = oldGlow * 0.8
    sky.visible = true
    camera.layers.disable(QUICK_ONLY)
    // a camera may already show only a cut-out of its picture (storyRoom.jsx)
    const view = camera.view?.enabled ? { ...camera.view } : null
    if (view) camera.setViewOffset(view.fullWidth, view.fullHeight, view.offsetX + ((a - 0.5) * view.width) / width, view.offsetY + ((b - 0.5) * view.height) / height, view.width, view.height)
    else camera.setViewOffset(width, height, a - 0.5, b - 0.5, width, height)
    // and the sky picture and the background are left out, see `show`
    const { background, fog } = scene
    scene.background = null
    if (fog?.fade) fog.fade.value = 1 // the lawn fades into nothing, see outdoors.jsx
    renderer.getClearColor(clear)
    const alpha = renderer.getClearAlpha()
    renderer.setClearColor('#000000', 0)

    renderer.setRenderTarget(picture)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)

    // everything back as it was
    renderer.setClearColor(clear, alpha)
    if (fog?.fade) fog.fade.value = 0
    scene.background = background
    if (view) camera.setViewOffset(view.fullWidth, view.fullHeight, view.offsetX, view.offsetY, view.width, view.height)
    else camera.clearViewOffset()
    camera.layers.enable(QUICK_ONLY)
    sky.visible = false
    ambient.intensity = oldAmbient
    scene.environmentIntensity = oldGlow
    sun.position.copy(home)

    mixer.uniforms.before.value = average.texture
    mixer.uniforms.picture.value = picture.texture
    mixer.uniforms.share.value = 1 / (done + 1)
    drawSheet(mixer, next)
    ;[average, next] = [next, average]
    done++
  }

  const present = (progress) => {
    behind.background = scene.background
    renderer.render(behind, camera)
    screen.uniforms.quick.value = quick
    screen.uniforms.average.value = average.texture
    screen.uniforms.progress.value = progress
    renderer.autoClear = false // keep the sky
    drawSheet(screen, null)
    renderer.autoClear = true
  }

  const prepare = () => {
    renderer.getDrawingBufferSize(size)
    const scale = Math.min(1, Math.sqrt(maxPixels / (size.x * size.y)))
    for (const each of [picture, average, next]) each.setSize(Math.round(size.x * scale), Math.round(size.y * scale))
    done = 0
  }

  // Draws the quick picture, keeps a copy of it, and then works on the fine
  // one, a few steps per frame. How many is found out on the way: more while
  // the frames come quickly, fewer when the graphics card cannot keep up.
  const start = () => {
    stop()
    prepare()
    renderer.render(scene, camera)
    if (!quick || quick.image.width !== size.x || quick.image.height !== size.y) {
      quick?.dispose()
      quick = new THREE.FramebufferTexture(size.x, size.y)
    }
    renderer.copyFramebufferToTexture(quick)

    let atOnce = 1
    let last = 0
    const go = (now) => {
      if (last) atOnce = now - last < 24 ? Math.min(atOnce + 1, 8) : now - last > 40 ? Math.max(1, atOnce >> 1) : atOnce
      last = now
      for (let i = 0; i < atOnce && done < steps; i++) step()
      const t = done / steps
      present(t * t * (3 - 2 * t))
      frame = done < steps ? requestAnimationFrame(go) : 0
    }
    frame = requestAnimationFrame(go)
  }

  const stop = () => {
    cancelAnimationFrame(frame)
    frame = 0
  }

  // For every kind of surface the graphics card needs a small program, and
  // building one takes a moment. Normally the page stands still for each of
  // them, when the surface is drawn for the first time. This has them all
  // built at the same time and lets the page go on: first the ones for the
  // quick picture, then the ones for the soft light, which has one lamp more
  // and is drawn into a texture. what: only this object, if the rest of the
  // scene has been drawn before.
  const getReady = async (what = scene) => {
    await renderer.compileAsync(what, camera, scene)
    if (gone) return
    lights.sky.visible = true
    renderer.setRenderTarget(picture)
    const soft = renderer.compileAsync(what, camera, scene)
    renderer.setRenderTarget(null)
    lights.sky.visible = false
    await soft
  }

  // All steps at once, for a picture that is saved. A large one needs more of
  // them, or the single shadows can be told apart.
  const finish = (count = steps) => {
    prepare()
    while (done < count) step()
    present(1)
  }

  const dispose = () => {
    gone = true
    stop()
    quick?.dispose()
    for (const each of [picture, average, next, mixer, screen, sheet.geometry]) each.dispose()
  }
  return { getReady, start, stop, finish, dispose }
}

export default createFine
