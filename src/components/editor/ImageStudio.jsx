import { useEffect, useRef, useState } from 'react'
import supabase from '../../lib/supabase.jsx'

import { requestImage, fit } from './imageRequest.mjs'

const examples = {
  furniture: 'An emerald green velvet lounge chair with curved walnut armrests and tapered wooden legs',
  room: 'A sunlit reading nook with warm oak shelving, linen curtains and a deep green lounge chair',
}

async function referenceForm(image, prompt) {
  const source = await createImageBitmap(image.blob)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 480
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = 'white'
  ctx.fillRect(0,0,480,480)
  ctx.drawImage(source,...fit(source.width,source.height))
  source.close()
  const reference = await new Promise(resolve => canvas.toBlob(resolve,'image/jpeg',0.9))
  if (!reference) throw Error('Could not prepare the reference.')
  const form = new FormData()
  form.set('mode',image.mode)
  form.set('prompt',prompt.trim())
  form.set('reference',reference,'reference.jpg')
  return form
}

export default function ImageStudio({ visible }) {
  const [mode, setMode] = useState('furniture')
  const [drafts, setDrafts] = useState({ furniture: '', room: '' })
  const [history,setHistory] = useState([])
  const [chosen,choose] = useState(0)
  const [editing,edit] = useState(false)
  const [change,setChange] = useState('')
  const image = history[chosen]
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const active = useRef(null)
  const prompt = editing ? change : drafts[mode]
  const update = value => editing ? setChange(value) : setDrafts(old => ({ ...old, [mode]: value }))

  useEffect(() => () => active.current?.abort(), [])


  const [reading,setReading] = useState(false)
  const [retry,setRetry] = useState(false)

  async function importPhoto(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file || busy) return
    setError('')
    if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 8*1024*1024)
      return setError('Choose a JPG, PNG or WebP up to 8 MB.')
    setReading(true)
    try {
      const bitmap = await createImageBitmap(file)
      const {width,height} = bitmap
      bitmap.close()
      if (width*height > 25000000) throw Error()
      const url = await new Promise((resolve,reject)=>{
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = reject
        reader.readAsDataURL(file)
      })
      const photo = {url,blob:file,mode,prompt:'Imported photo',filename:file.name,dimensions:width+' × '+height}
      setHistory(old=>[photo,...old].slice(0,6))
      choose(0)
      edit(true)
      setChange('')
    } catch {
      setError('Use a readable photo up to 25 megapixels.')
    } finally {
      setReading(false)
    }
  }

  async function generate(event) {
    event.preventDefault()
    if (reading || active.current || !prompt.trim()) return
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 60000)
    active.current = controller
    setRetry(false)
    setBusy(true)
    setError('')
    try {
      const session = (await supabase?.auth.getSession())?.data.session
      if (!session) throw new Error('Please sign in again.')
      const data = await requestImage({
        method: 'POST', redirect: 'error', signal: controller.signal,
        headers: { ...(editing ? {} : {'Content-Type':'application/json'}), Authorization: 'Bearer ' + session.access_token },
        body: editing ? await referenceForm(image,prompt) : JSON.stringify({ mode, prompt: prompt.trim() }),
      },()=>setRetry(true))
      const type = data.startsWith('/9j/') ? 'image/jpeg' : data.startsWith('iVBOR') ? 'image/png' : null
      if (!type) throw Error('Unexpected image format. Refresh the editor and try again.')
      const url = 'data:' + type + ';base64,' + data
      const blob = await (await fetch(url)).blob()
      if (!['image/jpeg', 'image/png'].includes(blob.type)) throw new Error('Unexpected image format.')
      const bitmap = await createImageBitmap(blob)
      const dimensions = bitmap.width + ' × ' + bitmap.height
      bitmap.close()
      if (!controller.signal.aborted) {
        const result = {url,blob,prompt,dimensions,mode,filename:'roomcraft-' + mode + (type === 'image/png' ? '.png' : '.jpg')}
        setHistory(old => [result,...old].slice(0,6))
        choose(0)
        edit(true)
        setChange('')
      }
    } catch (err) {
      if (active.current === controller) setError(controller.signal.aborted ? 'Generation timed out.' :
        err instanceof TypeError ? 'No image response received. Try again shortly.' : err.message)
    } finally {
      clearTimeout(timer)
      if (active.current === controller) {
        active.current = null
        setBusy(false)
      }
    }
  }

  return <form hidden={!visible} onSubmit={generate} className="thin-scroll min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
    <div className="flex gap-2">
      {Object.keys(examples).map(key => <button type="button" key={key} disabled={busy || reading}
        aria-pressed={mode === key} onClick={() => { if (key !== mode) {edit(false); setChange("")}; setMode(key); setError('') }}
        className="rounded-full border border-slate-600 px-3 py-1.5 text-xs aria-pressed:border-brand-400 aria-pressed:bg-brand-500/15 aria-pressed:text-brand-300">
        {key === 'furniture' ? 'Single item' : 'Room inspiration'}
      </button>)}
    </div>
    <label className="block text-xs text-brand-300">Import photo · JPG, PNG or WebP up to 8 MB
      <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy || reading}
        onChange={importPhoto} className="mt-1 block w-full file:mr-2 file:rounded file:bg-slate-700 file:px-3 file:py-2 file:text-white" />
    </label>
    {reading && <p role="status">Reading photo…</p>}
    {editing && <div className="flex items-center gap-3 rounded-lg bg-slate-800 p-2 text-xs">
      <img className="size-14 object-contain" src={image.url} alt="Active reference" />
      <span>Editing this image</span>
      <button type="button" disabled={busy || reading} className="ml-auto text-brand-300" onClick={()=>{edit(false);setChange('');setError('')}}>New from text</button>
    </div>}
    {editing && mode==='furniture' && <div className="flex gap-3 text-xs text-brand-300">
      {['Rear','Left','Right'].map(side=><button type="button" disabled={busy || reading} key={side}
        onClick={()=>setChange(side === 'Rear'
          ? 'Show this same item directly from behind. Rotate the object 180 degrees so its back faces us. Only the exterior back is visible, with the front hidden. Keep its colors, shape and materials. One centered object on white.'
          : 'Show a strict '+side.toLowerCase()+' side profile of this object at eye level. Preserve its colors, shape and materials. One centered object on white.')}>{side} view</button>)}
    </div>}
    <div className="flex justify-between">
      <label htmlFor="image-prompt">{editing ? 'Describe the change' : mode === 'furniture' ? 'Describe one piece of furniture' : 'Describe your room'}</label>
      <button type="button" disabled={busy || reading} className="text-xs text-brand-300" onClick={() => update(editing ? 'Show the same item from the rear, preserving its materials and shape.' : examples[mode])}>Use example</button>
    </div>
    <textarea id="image-prompt" rows={3} maxLength={400} disabled={busy || reading} value={prompt}
      onChange={event => update(event.target.value)} placeholder={editing ? 'Change the upholstery to violet' : examples[mode]}
      className="block w-full resize-none rounded-lg border border-slate-600 bg-slate-950 p-3 focus:border-brand-400" />
    <p className="text-xs text-slate-400">{editing ? 'FLUX.2 Klein · Apply change sends a resized copy and your prompt to Cloudflare. Avoid private photos. Unseen details are estimated.' : 'FLUX.1 Schnell · New image from text. Download to keep it.'}</p>
    {busy ? <button type="button" className="w-full rounded-lg bg-slate-700 p-2" onClick={() => {
      active.current?.abort()
      active.current = null
      setBusy(false)
    }}>{retry ? 'Retrying once (uses another request)…' : 'Generating…'} Cancel</button> :
      <button disabled={reading || !prompt.trim()} className="w-full rounded-lg bg-brand-500 p-2 font-medium text-ink hover:bg-brand-400 disabled:opacity-40">
        {editing ? 'Apply change' : image?.prompt === prompt && image.mode === mode ? 'Regenerate' : 'Generate image'}
      </button>}
    {error && <p role="alert" className="text-amber-300">{error}</p>}
    {image && <div className="flex flex-wrap items-center gap-2">
      {history.map((entry,i)=><button type="button" key={i} disabled={busy || reading} onClick={()=>{choose(i);edit(true);setChange("");setMode(entry.mode);setError('')}}
        className={i===chosen?'ring-2 ring-brand-400 rounded':'rounded'} aria-label={'Select image '+(i+1)}>
        <img className="size-10 rounded object-cover" alt="" src={entry.url} /></button>)}
      {!editing && <button type="button" disabled={busy || reading} className="text-brand-300 text-xs" onClick={()=>{setMode(image.mode);edit(true);setError('')}}>Edit selected image</button>}
    </div>}
    {image && <figure className="space-y-2">
      <figcaption className="flex justify-between text-xs">
        <span>{image.mode === 'room' ? 'Room' : 'Furniture'} · {image.dimensions}</span>
        <a className="text-brand-300 underline" href={image.url} download={image.filename}>Download image</a>
      </figcaption>
      <img className="mx-auto max-h-[35dvh] rounded-lg object-contain" src={image.url} alt={image.prompt} />
    </figure>}
  </form>
}
