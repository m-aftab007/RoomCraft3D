import { useEffect, useRef, useState } from 'react'
import supabase from '../../lib/supabase.jsx'

const examples = {
  furniture: 'An emerald green velvet lounge chair with curved walnut armrests and tapered wooden legs',
  room: 'A sunlit reading nook with warm oak shelving, linen curtains and a deep green lounge chair',
}

async function referenceForm(image, prompt) {
  const source = await createImageBitmap(image.blob)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 480
  canvas.getContext('2d').drawImage(source,0,0,480,480)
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


  async function generate(event) {
    event.preventDefault()
    if (active.current || !prompt.trim()) return
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 60000)
    active.current = controller
    setBusy(true)
    setError('')
    try {
      const session = (await supabase?.auth.getSession())?.data.session
      if (!session) throw new Error('Please sign in again.')
      const response = await fetch('https://roomcraft3d-assistant.haadi42234.workers.dev/generate-image', {
        method: 'POST', redirect: 'error', signal: controller.signal,
        headers: { ...(editing ? {} : {'Content-Type':'application/json'}), Authorization: 'Bearer ' + session.access_token },
        body: editing ? await referenceForm(image,prompt) : JSON.stringify({ mode, prompt: prompt.trim() }),
      })
      if (!response.ok) {
        const data = await response.json().catch(() => null)
        throw new Error(data?.error || 'Generation failed. Try again later.')
      }
      const data = await response.text()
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
        edit(false)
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

  return <form hidden={!visible} onSubmit={generate} className="space-y-3 overflow-y-auto p-4">
    <div className="flex gap-2">
      {Object.keys(examples).map(key => <button type="button" key={key} disabled={busy}
        aria-pressed={mode === key} onClick={() => { edit(false); setMode(key); setError('') }}
        className="rounded-full border border-slate-600 px-3 py-1.5 text-xs aria-pressed:border-blue-400 aria-pressed:bg-blue-500/15 aria-pressed:text-blue-300">
        {key === 'furniture' ? 'Single item' : 'Room inspiration'}
      </button>)}
    </div>
    <div className="flex justify-between">
      <label htmlFor="image-prompt">{editing ? 'Describe the change' : mode === 'furniture' ? 'Describe one piece of furniture' : 'Describe your room'}</label>
      <button type="button" disabled={busy} className="text-xs text-blue-300" onClick={() => update(editing ? 'Show the same item from the rear, preserving its materials and shape.' : examples[mode])}>Use example</button>
    </div>
    <textarea id="image-prompt" rows={3} maxLength={400} disabled={busy} value={prompt}
      onChange={event => update(event.target.value)} placeholder={examples[mode]}
      className="block w-full resize-none rounded-lg border border-slate-600 bg-slate-950 p-3 focus:border-blue-400" />
    <p className="text-xs text-slate-400">{editing ? 'FLUX.2 Klein · Sends the selected image with your instruction. Unseen details are estimated.' : 'FLUX.1 Schnell · New image from text. Download to keep it.'}</p>
    {busy ? <button type="button" className="w-full rounded-lg bg-slate-700 p-2" onClick={() => {
      active.current?.abort()
      active.current = null
      setBusy(false)
    }}>Generating… Cancel</button> :
      <button disabled={!prompt.trim()} className="w-full rounded-lg bg-blue-600 p-2 font-medium text-white hover:bg-blue-500 disabled:opacity-40">
        {editing ? 'Apply change' : image?.prompt === prompt && image.mode === mode ? 'Regenerate' : 'Generate image'}
      </button>}
    {error && <p role="alert" className="text-amber-300">{error}</p>}
    {image && <div className="flex flex-wrap items-center gap-2">
      {history.map((entry,i)=><button type="button" key={i} disabled={busy} onClick={()=>{choose(i);setMode(entry.mode);setError('')}}
        className={i===chosen?'ring-2 ring-blue-400 rounded':'rounded'} aria-label={'Select image '+(i+1)}>
        <img className="size-10 rounded object-cover" alt="" src={entry.url} /></button>)}
      <button type="button" disabled={busy} className="text-blue-300 text-xs" onClick={()=>{setMode(image.mode);edit(!editing);setError('')}}>
        {editing ? 'New from text' : 'Edit selected image'}
      </button>
    </div>}
    {image && <figure className="space-y-2">
      <figcaption className="flex justify-between text-xs">
        <span>{image.mode === 'room' ? 'Room' : 'Furniture'} · {image.dimensions}</span>
        <a className="text-blue-300 underline" href={image.url} download={image.filename}>Download image</a>
      </figcaption>
      <img className="mx-auto max-h-[35dvh] rounded-lg object-contain" src={image.url} alt={image.prompt} />
    </figure>}
  </form>
}
