import { useEffect, useRef, useState } from 'react'
import supabase from '../../lib/supabase.jsx'

const examples = {
  furniture: 'An emerald green velvet lounge chair with curved walnut armrests and tapered wooden legs',
  room: 'A sunlit reading nook with warm oak shelving, linen curtains and a deep green lounge chair',
}

export default function ImageStudio({ visible }) {
  const [mode, setMode] = useState('furniture')
  const [drafts, setDrafts] = useState({ furniture: '', room: '' })
  const [image, setImage] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const active = useRef(null)
  const prompt = drafts[mode]
  const update = value => setDrafts(old => ({ ...old, [mode]: value }))

  useEffect(() => () => active.current?.abort(), [])
  useEffect(() => () => {
    if (image) URL.revokeObjectURL(image.url)
  }, [image])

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
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
        body: JSON.stringify({ mode, prompt: prompt.trim() }),
      })
      if (!response.ok) {
        const data = await response.json().catch(() => null)
        throw new Error(data?.error || 'Generation failed. Try again later.')
      }
      const blob = await response.blob()
      if (!['image/jpeg', 'image/png'].includes(blob.type)) throw new Error('Unexpected image format.')
      const bitmap = await createImageBitmap(blob)
      const dimensions = bitmap.width + ' × ' + bitmap.height
      bitmap.close()
      if (!controller.signal.aborted) setImage({
        url: URL.createObjectURL(blob), prompt, dimensions, mode,
        filename: 'roomcraft-' + mode + (blob.type === 'image/png' ? '.png' : '.jpg'),
      })
    } catch (err) {
      if (active.current === controller) setError(controller.signal.aborted ? 'Generation timed out.' :
        err instanceof TypeError ? 'Connection unavailable. Check your network.' : err.message)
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
        aria-pressed={mode === key} onClick={() => { setMode(key); setError('') }}
        className="rounded-full border border-slate-600 px-3 py-1.5 text-xs aria-pressed:border-blue-400 aria-pressed:bg-blue-500/15 aria-pressed:text-blue-300">
        {key === 'furniture' ? 'Single item' : 'Room inspiration'}
      </button>)}
    </div>
    <div className="flex justify-between">
      <label htmlFor="image-prompt">{mode === 'furniture' ? 'Describe one piece of furniture' : 'Describe your room'}</label>
      <button type="button" disabled={busy} className="text-xs text-blue-300" onClick={() => update(examples[mode])}>Use example</button>
    </div>
    <textarea id="image-prompt" rows={3} maxLength={400} disabled={busy} value={prompt}
      onChange={event => update(event.target.value)} placeholder={examples[mode]}
      className="block w-full resize-none rounded-lg border border-slate-600 bg-slate-950 p-3 focus:border-blue-400" />
    <p className="text-xs text-slate-400">FLUX.1 Schnell · Only your description and mode are sent for generation. Download the image to keep it.</p>
    {busy ? <button type="button" className="w-full rounded-lg bg-slate-700 p-2" onClick={() => {
      active.current?.abort()
      active.current = null
      setBusy(false)
    }}>Generating… Cancel</button> :
      <button disabled={!prompt.trim()} className="w-full rounded-lg bg-blue-600 p-2 font-medium text-white hover:bg-blue-500 disabled:opacity-40">
        {image?.prompt === prompt && image.mode === mode ? 'Regenerate' : 'Generate image'}
      </button>}
    {error && <p role="alert" className="text-amber-300">{error}</p>}
    {image && <figure className="space-y-2">
      <figcaption className="flex justify-between text-xs">
        <span>{image.mode === 'room' ? 'Room' : 'Furniture'} · {image.dimensions}</span>
        <a className="text-blue-300 underline" href={image.url} download={image.filename}>Download image</a>
      </figcaption>
      <img className="mx-auto max-h-[35dvh] rounded-lg object-contain" src={image.url} alt={image.prompt} />
    </figure>}
  </form>
}
