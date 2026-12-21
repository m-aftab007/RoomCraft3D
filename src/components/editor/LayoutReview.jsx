import { useRef, useState } from 'react'
import useRoomStore from '../../store/useRoomStore.jsx'
import { review } from '../../canvas/review.jsx'

export default function LayoutReview() {
  const dialog = useRef(null)
  const [results, setResults] = useState([])
  function check() {
    const room = useRoomStore.getState()
    setResults(room.furniture.length ? review(room) : ['Add furniture to check its placement.'])
    dialog.current.showModal()
  }
  return (
    <>
      <button type="button" onClick={check} className="rounded px-2 py-1 text-blue-300 hover:bg-slate-800">
        Check layout
      </button>
      <dialog ref={dialog} aria-labelledby="review-title" onKeyDown={event => event.stopPropagation()}
        className="m-auto max-h-[75vh] w-[min(92vw,28rem)] overflow-auto rounded-xl border border-slate-700 bg-slate-900 p-5 text-sm whitespace-normal text-slate-100 shadow-xl backdrop:bg-black/60">
        <div className="flex items-center justify-between">
          <h2 id="review-title" className="text-lg font-semibold">Layout review</h2>
          <button type="button" className="rounded bg-slate-700 px-3 py-1 hover:bg-slate-600" onClick={() => dialog.current.close()}>Close</button>
        </div>
        <p className="my-3 text-slate-400">Checks floor footprints against walls, door swings and other items. Stacked objects can overlap intentionally. Numbers follow placement order.</p>
        {results.length ? <ul className="space-y-2">{results.map(message =>
          <li key={message} className="rounded-lg bg-slate-800 p-3">{message}</li>
        )}</ul> : <p className="text-emerald-300">No footprint conflicts detected.</p>}
      </dialog>
    </>
  )
}
