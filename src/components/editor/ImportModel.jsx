import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { fitModel, importModel } from '../../three/loadModel.jsx'
import loadModel from '../../three/loadModel.jsx'
import useEditorStore from '../../store/useEditorStore.jsx'
import { FOOT, formatLength } from '../../lib/units.jsx'

function Preview({ item }) {
  const canvas = useRef(null)
  const [error,setError] = useState(false)
  useEffect(() => {
    let stopped = false, renderer, controls
    loadModel(item.model).then(template => {
      if (stopped) return
      const scene = new THREE.Scene()
      const camera = new THREE.PerspectiveCamera(35,2,0.01,200)
      renderer = new THREE.WebGLRenderer({canvas:canvas.current,antialias:true})
      renderer.setSize(800,400,false)
      renderer.setClearColor(0xe7edf5)
      const model = fitModel(template,item)
      const size = Math.max(item.width,item.height,item.depth)
      model.scale.multiplyScalar(1/size)
      model.position.y = -item.height/(2*size)
      const sun = new THREE.DirectionalLight(0xffffff,2)
      sun.position.set(3,5,4)
      scene.add(model,sun,new THREE.HemisphereLight(0xffffff,0xcccccc,2))
      camera.position.set(1.4,0.9,2.1)
      controls = new OrbitControls(camera,canvas.current)
      controls.enablePan = false
      const draw = () => renderer.render(scene,camera)
      controls.addEventListener('change',draw)
      draw()
    }).catch(()=>{ if (!stopped) setError(true) })
    return () => { stopped = true; controls?.dispose(); renderer?.dispose() }
  },[item])
  if (error) return <p>Preview unavailable. Check WebGL support.</p>
  return <canvas aria-label="Drag to rotate model" ref={canvas} className="aspect-[2/1] w-full cursor-grab rounded-xl" />
}

export default function ImportModel({ close }) {
  const [item,setItem] = useState(null)
  const [width,setWidth] = useState('')
  const [status,setStatus] = useState('')
  const [busy,setBusy] = useState(false)
  const factor = item ? Number(width)*FOOT/item.width : 0
  const depth = factor*(item?.depth || 0)
  const height = factor*(item?.height || 0)
  const valid = item && [Number(width)*FOOT,depth,height].every(n=>n>=0.005 && n<=12)
  async function pick(event) {
    const file = event.target.files[0]
    if (!file) return
    event.target.value = ''
    setBusy(true)
    setItem(null)
    setStatus('Reading model…')
    try {
      const model = await importModel(file)
      setItem(model)
      setWidth((model.width/FOOT).toFixed(2))
      setStatus('')
    } catch (err) {
      setStatus(err.message || 'Could not open this model.')
    } finally { setBusy(false) }
  }
  function place() {
    const editor = useEditorStore.getState()
    editor.setView('2d')
    editor.startPlacing({...item,width:Number(width)*FOOT,depth,height})
    close()
  }
  return <div className="thin-scroll min-h-0 flex-1 space-y-3 overflow-auto p-4">
    <p className="text-xs text-slate-400">Self-contained GLB up to 12 MB. Files stay in this browser. Shared designs need the same file reimported on the other device.</p>
    <input type="file" disabled={busy} accept=".glb" aria-label="Choose GLB" onChange={pick}
      className="w-full text-xs file:mr-3 file:rounded-lg file:bg-brand-500 file:px-4 file:py-2 file:text-sm file:text-ink" />
    {status && <p role="status" className="text-amber-300">{status}</p>}
    {item && <>
      <Preview key={item.model} item={item} />
      <p className="flex justify-between"><strong className="truncate">{item.name}</strong><span className="shrink-0 text-xs text-slate-400">Drag to rotate</span></p>
      <label>Width (ft) <input type="number" step="0.01" min="0.02" value={width} onChange={e=>setWidth(e.target.value)}
        className="ml-2 w-24 rounded border border-slate-600 bg-slate-950 p-2" /></label>
      <p className="text-xs">{valid ? 'Depth ' + formatLength(depth) + ' · Height ' + formatLength(height) : 'Adjust width to keep all dimensions between 0.5 cm and 12 m.'}</p>
      <button disabled={!valid} onClick={place} className="w-full rounded-lg bg-brand-500 p-2 font-medium text-ink disabled:opacity-40">Place on 2D plan</button>
    </>}
  </div>
}
