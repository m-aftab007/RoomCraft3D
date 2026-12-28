// The furniture catalogue on the Model Maker page: every piece can be the
// beginning of an own one.
//
//   onPick   called with the catalogue item
//   onFile   called with a .glb file somebody opens

import { useState } from 'react'
import Icon from '../Icon.jsx'
import catalogue from '../../data/furniture.jsx'

const StartGallery = ({ onPick, onFile }) => {
  const [group, setGroup] = useState(null) // the name of a group, or null for all
  const [search, setSearch] = useState('')
  const wanted = search.trim().toLowerCase()
  const items = catalogue
    .filter(({ name }) => wanted || !group || name === group)
    .flatMap(({ items: list }) => list)
    .filter(({ name }) => !wanted || wanted.split(/\s+/).every((word) => name.toLowerCase().includes(word)))

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="space-y-3 border-b border-slate-800 p-4">
        <h2 className="text-lg font-bold text-slate-50">Or change one of these</h2>
        <label className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950/50 px-3 focus-within:border-brand-500">
          <Icon name="search" className="h-4 w-4 text-slate-500" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search" aria-label="Search the furniture" className="w-full bg-transparent py-2 text-sm text-slate-100 outline-none placeholder:text-slate-500" />
        </label>
        {!wanted && (
          <div className="flex flex-wrap gap-1.5">
            {[null, ...catalogue.map(({ name }) => name)].map((name) => (
              <button
                key={name || 'all'}
                type="button"
                aria-pressed={name === group}
                onClick={() => setGroup(name)}
                className="rounded-lg border border-slate-700 px-2 py-1 text-xs font-medium text-slate-300 transition-colors hover:border-slate-500 aria-pressed:border-brand-500/60 aria-pressed:bg-brand-500/15 aria-pressed:text-brand-300"
              >
                {name || 'All'}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="thin-scroll min-h-0 flex-1 overflow-y-auto p-3">
        {items.length === 0 && <p className="p-2 text-sm text-slate-400">Nothing here is called that. Say it on the left and I build it.</p>}
        <div className="grid grid-cols-3 gap-1.5">
          {items.map((item) => (
            <button key={item.id} type="button" onClick={() => onPick(item)} title={item.name} className="group rounded-xl border border-slate-700/70 p-1 text-left transition-colors hover:border-brand-500/70">
              <span className="piece-photo flex aspect-square items-center justify-center overflow-hidden rounded-lg">
                <img src={`/thumbnails/${item.id}.webp`} alt="" loading="lazy" className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-110 motion-reduce:transition-none" />
              </span>
              <span className="mt-1 block truncate px-0.5 text-[0.68rem] leading-4 text-slate-300">{item.name}</span>
            </button>
          ))}
        </div>
      </div>

      <label className="flex cursor-pointer items-center justify-center gap-2 border-t border-slate-800 p-3.5 text-sm font-medium text-slate-300 transition-colors focus-within:text-brand-300 hover:text-brand-300">
        <Icon name="cube" className="h-4 w-4" />
        Open a .glb file of your own
        <input
          type="file"
          accept=".glb"
          className="sr-only"
          onChange={(e) => {
            if (e.target.files[0]) onFile(e.target.files[0])
            e.target.value = ''
          }}
        />
      </label>
    </div>
  )
}

export default StartGallery
