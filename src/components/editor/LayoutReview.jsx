import Assistant from './Assistant.jsx'
import { useRef, useState } from 'react'
import useRoomStore from '../../store/useRoomStore.jsx'
import { analyze } from '../../canvas/review.jsx'

function Report({ result }) {
  const {score, occupied, reachable, issues, move, note} = result
  return (
    <>
      <div className="my-4 grid grid-cols-3 gap-2">
        {[['Layout score', score == null ? '—' : score + '/100'],
          ['Floor used', occupied == null ? '—' : occupied + '%'],
          ['Reachable', reachable == null ? '—' : reachable + '%']].map(([name,value]) =>
          <div key={name} className="rounded-lg bg-slate-800 p-3">
            <p className="text-xs text-slate-400">{name}</p>
            <strong className="text-xl">{value}</strong>
          </div>)}
      </div>
      {note && <p className="mb-3 text-slate-300">{note}</p>}
      {move && <div className="mb-3 rounded-lg border border-brand-500/40 bg-brand-500/10 p-3">
        <h3 className="font-semibold text-brand-300">Suggested move</h3>
        <p>{move} Recheck walking space after moving.</p>
      </div>}
      {issues.length ? <ul className="space-y-2">{issues.map(({title, advice, penalty},i) =>
        <li key={i} className="rounded-lg bg-slate-800 p-3">
          <div className="flex justify-between text-xs font-semibold">
            {penalty >= 15 ? <span className="text-rose-300">High priority</span> :
              penalty >= 10 ? <span className="text-amber-300">Review</span> : <span className="text-brand-300">Tip</span>}
            {score != null && <span>−{penalty} pts</span>}
          </div>
          <p className="mt-1 font-medium">{title}</p>
          <p className="text-slate-300">{advice}</p>
        </li>)}</ul> : !note && <p className="text-emerald-300">No issues found in the checks performed.</p>}
      <details className="mt-4 text-xs leading-5 text-slate-400">
        <summary className="cursor-pointer text-slate-200">How this review works</summary>
        <p>Local rules start at 100 and subtract the points shown, down to zero. These are design estimates, not safety ratings. Numbers follow placement order.</p>
        <p>Floor use counts occupied grid cells once. Rugs and hanging items are excluded. Reachable shows the share of clear walking space connected to any door using a 30-inch-wide path sampled every 4 inches. Access to any side counts.</p>
        <p>Suggested moves test one item at a time in 6-inch steps against walls, doors and other items. Nothing moves automatically.</p>
      </details>
    </>
  )
}

export default function LayoutReview() {
  const dialog = useRef(null)
  const [result, setResult] = useState(null)
  function check() {
    setResult(analyze(useRoomStore.getState()))
    dialog.current.showModal()
    dialog.current.scrollTop = 0
  }
  return (
    <>
      <Assistant review={check} />
      <button type="button" onClick={check} className="rounded px-2 py-1 text-brand-300 hover:bg-slate-800">
        Check layout
      </button>
      <dialog ref={dialog} aria-labelledby="review-title" onKeyDown={event => event.stopPropagation()}
        className="m-auto max-h-[80vh] w-[min(94vw,32rem)] overflow-auto rounded-xl border border-slate-700 bg-slate-900 p-4 text-sm whitespace-normal text-slate-100 shadow-xl backdrop:bg-black/60">
        <div className="flex items-center justify-between">
          <h2 id="review-title" className="text-lg font-semibold">Layout review</h2>
          <button type="button" className="rounded bg-slate-700 px-3 py-1 hover:bg-slate-600" onClick={() => dialog.current.close()}>Close</button>
        </div>
        {result && <Report result={result} />}
      </dialog>
    </>
  )
}
