// What the layout check found. It is one of the tabs of the AI panel
// (Assistant.jsx), but nothing is sent anywhere for it.
export default function LayoutReview({ result }) {
  const {score, occupied, reachable, issues, move, note} = result
  return (
    <>
      <div className="mb-3 grid grid-cols-3 gap-2">
        {[['Layout score', score == null ? '—' : score + '/100'],
          ['Floor used', occupied == null ? '—' : occupied + '%'],
          ['Reachable', reachable == null ? '—' : reachable + '%']].map(([name,value]) =>
          <div key={name} className="rounded-lg bg-slate-800 p-2.5">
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
