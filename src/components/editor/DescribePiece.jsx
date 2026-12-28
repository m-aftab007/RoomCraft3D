// "Make any piece": type what you want ("blue velvet sofa, 7 feet") and the
// furniture maker builds it on the spot, ready to be placed.
//
// The maker needs Three.js, which the 2D editor does not load. So it is
// only fetched when the first piece is asked for.

import { useState } from 'react'
import { Link } from 'react-router'
import Icon from '../Icon.jsx'
import FurnitureItem from './FurnitureItem.jsx'
import useEditorStore from '../../store/useEditorStore.jsx'
import useMyModelsStore from '../../store/useMyModelsStore.jsx'

const DescribePiece = () => {
  const [words, setWords] = useState('')
  const [busy, setBusy] = useState(false)
  // what came out of it: { item, note } or { problem }
  const [result, setResult] = useState(null)
  const startPlacing = useEditorStore((state) => state.startPlacing)
  const addModel = useMyModelsStore((state) => state.addModel)
  const saved = useMyModelsStore((state) => state.models.some((model) => model.picture === result?.item?.picture))

  const make = async (e) => {
    e.preventDefault()
    if (!words.trim() || busy) return
    setBusy(true)
    try {
      const [{ default: readWords }, { default: toItem }, { default: pictureOf }] = await Promise.all([
        import('../../maker/readWords.jsx'),
        import('../../maker/toItem.jsx'),
        import('../../three/pictureOf.jsx'),
      ])
      const { recipe, size, unknown } = readWords(words)
      if (!recipe) setResult({ problem: 'Say which piece it is, like "blue velvet sofa" or "round marble table".' })
      else {
        const made = toItem(recipe, size)
        const item = { ...made, id: 'new-' + crypto.randomUUID(), kind: made.id, picture: await pictureOf(made) }
        setResult({ item, note: unknown.length ? `I did not know "${unknown.join(', ')}".` : null })
        startPlacing(item)
        setWords('')
      }
    } catch {
      setResult({ problem: 'The piece could not be made. Check your internet connection and try again.' })
    }
    setBusy(false)
  }

  return (
    <div className="mb-3 rounded-lg border border-brand-500/30 bg-brand-500/8 p-2">
      <form onSubmit={make}>
        <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-brand-300" htmlFor="describe-piece">
          <Icon name="wand" className="h-3.5 w-3.5" />
          Make any piece
        </label>
        <div className="flex gap-1.5">
          <input
            id="describe-piece"
            value={words}
            onChange={(e) => setWords(e.target.value)}
            placeholder="blue velvet sofa, 7 ft"
            maxLength={200}
            autoComplete="off"
            className="min-w-0 flex-1 rounded-md border border-slate-700 bg-slate-950/50 px-2 py-1.5 text-xs text-slate-100 outline-none placeholder:text-slate-500 focus:border-brand-500"
          />
          <button disabled={busy || !words.trim()} className="rounded-md bg-brand-500 px-2.5 text-xs font-semibold text-ink transition-colors hover:bg-brand-400 disabled:opacity-40">
            {busy ? '…' : 'Make'}
          </button>
        </div>
      </form>

      {result?.problem && (
        <p role="status" className="mt-2 text-xs leading-4 text-amber-300">
          {result.problem}
        </p>
      )}
      {result?.item && (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <FurnitureItem item={result.item} />
          <div className="flex flex-col justify-between gap-2 text-xs leading-4 text-slate-300" role="status">
            <p>{result.note || 'Click on the plan to place it.'}</p>
            <div className="space-y-1.5">
              <button
                type="button"
                disabled={saved}
                onClick={() => addModel({ ...result.item, id: result.item.kind }, result.item.picture)}
                className="flex items-center gap-1.5 text-brand-300 hover:text-brand-200 disabled:text-emerald-300"
              >
                <Icon name="bookmark" className="h-3.5 w-3.5" />
                {saved ? 'In My Models' : 'Save it'}
              </button>
              <Link to="/studio/models" target="_blank" className="flex items-center gap-1.5 text-slate-400 hover:text-slate-200">
                <Icon name="cube" className="h-3.5 w-3.5" />
                Model Maker
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default DescribePiece
