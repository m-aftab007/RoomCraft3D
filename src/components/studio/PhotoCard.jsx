// A picture on its way to becoming a model, at the end of the conversation of
// the Model Maker. It shows what was cut out of the picture, asks what it is
// and offers the two ways to build it. The work is done in
// store/usePhotoStore.jsx.

import { useRef, useState } from 'react'
import Icon from '../Icon.jsx'
import usePhotoStore from '../../store/usePhotoStore.jsx'

const kinds = ['Sofa', 'Armchair', 'Chair', 'Bed', 'Dining table', 'Coffee table', 'Wardrobe', 'Lamp']
const steps = [
  ['send', 'Sending the furniture, without its background'],
  ['line', 'Waiting for a free graphics card'],
  ['build', 'Building the shape'],
  ['fetch', 'Fetching it'],
  ['paint', 'Giving every part its colour and material'],
]
const limit = (value) => Math.min(1, Math.max(0, value))

const PhotoCard = () => {
  const { photo, cut, frame, step, count, problem, setText, setFrame, close, stop, build } = usePhotoStore()
  const [drag, setDrag] = useState(null) // the box that is being drawn, as shares of the picture
  const picture = useRef(null)
  if (!photo) return null

  const spot = (event) => {
    const { left, top, width, height } = picture.current.getBoundingClientRect()
    return [limit((event.clientX - left) / width), limit((event.clientY - top) / height)]
  }
  const begin = (event) => {
    if (step || event.button) return
    event.currentTarget.setPointerCapture(event.pointerId)
    const [x, y] = spot(event)
    setDrag({ x, y, left: x, top: y, right: x, bottom: y })
  }
  const boxTo = (event) => {
    const [x, y] = spot(event)
    return { left: Math.min(x, drag.x), right: Math.max(x, drag.x), top: Math.min(y, drag.y), bottom: Math.max(y, drag.y) }
  }
  const move = (event) => drag && setDrag({ ...drag, ...boxTo(event) })
  const end = (event) => {
    if (!drag) return
    const done = boxTo(event)
    // a mere click is no box
    if (done.right - done.left > 0.08 && done.bottom - done.top > 0.08) setFrame(done)
    setDrag(null)
  }
  const box = drag || frame
  const now = steps.findIndex(([name]) => name === step)
  const busy = !cut || Boolean(step)

  return (
    <div className="studio-rise overflow-hidden rounded-2xl border border-slate-700 bg-slate-900/70">
      <div className="piece-photo relative flex justify-center p-2">
        <div ref={picture} onPointerDown={begin} onPointerMove={move} onPointerUp={end} onPointerCancel={() => setDrag(null)} className="relative cursor-crosshair touch-none select-none">
          <img src={photo.url} alt="Your picture" draggable={false} className={'block max-h-56 rounded-lg transition-opacity duration-500 ' + (cut ? 'opacity-25' : '')} />
          {cut && <img src={cut.url} alt="" draggable={false} className="pointer-events-none absolute inset-0 h-full w-full" />}
          {box && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute rounded border-2 border-brand-500"
              style={{ left: `${box.left * 100}%`, top: `${box.top * 100}%`, width: `${(box.right - box.left) * 100}%`, height: `${(box.bottom - box.top) * 100}%` }}
            />
          )}
        </div>
        {!step && (
          <button type="button" onClick={close} aria-label="Put the picture away" className="absolute top-2 right-2 rounded-lg bg-slate-900/80 p-1.5 text-slate-200 hover:text-brand-300">
            <Icon name="close" className="h-4 w-4" />
          </button>
        )}
      </div>

      {step ? (
        <div className="space-y-3 p-4 text-sm">
          <ol className="space-y-2.5" aria-live="polite">
            {steps.map(([name, label], i) => (
              <li key={name} className={'flex items-center gap-2.5 ' + (i < now ? 'text-jade-300' : i === now ? 'font-medium text-slate-50' : 'text-slate-500')}>
                <span className="grid w-5 shrink-0 place-items-center">
                  {i < now ? <Icon name="check" className="h-4 w-4" /> : i === now ? <span className="studio-dots flex" aria-hidden="true"><span /><span /><span /></span> : <span className="h-1.5 w-1.5 rounded-full bg-slate-600" />}
                </span>
                {label}
                {i === now && count > 0 && (name === 'line' ? ` (${count} before you)` : ` (${count}%)`)}
              </li>
            ))}
          </ol>
          <button type="button" onClick={stop} className="text-xs font-medium text-slate-400 underline-offset-4 hover:text-slate-100 hover:underline">
            Stop
          </button>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!busy) build('shape')
          }}
          className="space-y-3 p-4 text-sm"
        >
          {cut && !cut.plain && !frame && (
            <p className="flex gap-2 leading-5 text-amber-300">
              <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
              There is more than furniture in this picture. Drag a box around the piece you want.
            </p>
          )}
          <label className="block">
            <span className="font-semibold text-slate-100">What is it?</span>
            <input
              value={photo.text}
              maxLength={400}
              onChange={(e) => setText(e.target.value)}
              placeholder="Wooden chair with a cream cushion"
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950/60 px-3 py-2 text-slate-100 outline-none placeholder:text-slate-500 focus:border-brand-500"
            />
          </label>
          {!photo.text.trim() && (
            <div className="flex flex-wrap gap-1.5">
              {kinds.map((kind) => (
                <button key={kind} type="button" onClick={() => setText(kind)} className="rounded-full border border-brand-500/40 px-2.5 py-1 text-xs font-medium text-brand-300 transition-colors hover:border-brand-400 hover:bg-brand-500/12">
                  {kind}
                </button>
              ))}
            </div>
          )}
          {problem && (
            <p role="alert" className="flex gap-2 leading-5 text-amber-300">
              <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
              {problem}
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button disabled={busy} className="rounded-xl bg-(image:--brass) px-3 py-2 text-left leading-5 text-ink transition hover:bg-(image:--brass-lit) disabled:opacity-40">
              <span className="block font-semibold">Exact shape</span>
              <span className="block text-xs">In about half a minute</span>
            </button>
            <button type="button" disabled={busy} onClick={() => build('copy')} className="rounded-xl border border-slate-600 px-3 py-2 text-left leading-5 text-slate-100 transition-colors hover:border-brand-500/70 disabled:opacity-40">
              <span className="block font-semibold">Clean copy</span>
              <span className="block text-xs text-slate-400">At once, every part adjustable</span>
            </button>
          </div>
          <p className="text-xs leading-4.5 text-slate-400">For the exact shape, the furniture without its background is sent to a free public 3D service on Hugging Face, which makes only a few models a day. The service uses Hunyuan3D, an open model by Tencent, who has no part in this site. The licence of that model does not cover the EU, the UK and South Korea. A clean copy never leaves this computer.</p>
        </form>
      )}
    </div>
  )
}

export default PhotoCard
