// The panel that changes the selected piece of furniture: say it in words
// ("longer, dark blue velvet, no pillows") or use the controls.
//
// A made piece can be changed completely, because it is built again from its
// recipe. A model an artist made can get another size and other colours.
//
// It is loaded when it is opened for the first time (see CanvasArea), because
// it needs Three.js and the 2D editor does not.

import { useMemo, useState } from 'react'
import Icon from '../Icon.jsx'
import ModelStage from '../maker/ModelStage.jsx'
import PieceControls from '../maker/PieceControls.jsx'
import useModel from '../maker/useModel.jsx'
import useParts from '../maker/useParts.jsx'
import changeByWords from '../../maker/change.jsx'
import { shortRecipe } from '../../maker/recipe.jsx'
import types from '../../maker/types.jsx'
import usePanelSpace from '../../hooks/usePanelSpace.jsx'
import { recipeOf } from '../../three/buildFurniture.jsx'
import pictureOf from '../../three/pictureOf.jsx'
import useEditorStore from '../../store/useEditorStore.jsx'
import useMyModelsStore from '../../store/useMyModelsStore.jsx'
import useRoomStore from '../../store/useRoomStore.jsx'
import toast from '../../lib/toast.jsx'

const Panel = ({ piece }) => {
  const changeFurniture = useRoomStore((state) => state.changeFurniture)
  const setCustomising = useEditorStore((state) => state.setCustomising)
  const view = useEditorStore((state) => state.view)
  const addModel = useMyModelsStore((state) => state.addModel)

  const { width, depth, height } = piece
  const size = useMemo(() => ({ width, depth, height }), [width, depth, height])
  // a catalogue piece without a model file has its recipe in the catalogue
  const recipe = recipeOf(piece)
  const now = recipe ? { ...piece, recipe } : piece

  const [part, setPart] = useState(null)
  const [words, setWords] = useState('')
  const space = usePanelSpace()
  const [answer, setAnswer] = useState(null) // { good, text } about the last words
  const parts = useParts(recipe ? null : piece.model)
  const { object, of } = useModel(view === '2d' ? piece : null)

  const say = (event) => {
    event.preventDefault()
    if (!words.trim()) return
    const { changes, understood, unknown, problem } = changeByWords(now, words, part || parts[0]?.key)
    if (problem) return setAnswer({ good: false, text: problem })
    changeFurniture(piece.id, changes)
    setAnswer({ good: true, text: 'Changed: ' + understood.join(', ') + (unknown.length ? `. I did not know "${unknown.join(', ')}".` : '') })
    setWords('')
  }

  const keep = async () => {
    const { itemId, name, model, turn, lift, colors } = piece
    const item = { id: recipe ? 'made-' + recipe.type : itemId, name, ...size, lift, ...(recipe ? { recipe: shortRecipe(recipe) } : { model, turn, colors }) }
    addModel(item, await pictureOf(item))
    toast.add({ type: 'success', title: 'Saved to My Models', description: 'Find it in the sidebar, in every project.' })
  }

  const nameOf = (name) => (recipe ? types[recipe.type].parts[name]?.label : 'Change colour')

  return (
    <aside
      ref={space}
      aria-label={`Change ${piece.name}`}
      className="customise absolute z-10 flex flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900/95 shadow-2xl backdrop-blur"
    >
      <header className="flex items-center gap-2 border-b border-slate-800 py-2.5 pr-2.5 pl-4">
        <input
          key={piece.name}
          defaultValue={piece.name}
          aria-label="Name"
          maxLength={60}
          onBlur={(e) => e.target.value.trim() && e.target.value !== piece.name && changeFurniture(piece.id, { name: e.target.value.trim() })}
          onKeyDown={(e) => e.key === 'Enter' && e.target.blur()}
          className="min-w-0 flex-1 rounded-md bg-transparent py-1 font-display text-base font-semibold text-slate-100 outline-none focus:bg-slate-950/50 focus:px-2"
        />
        <button type="button" aria-label="Close" title="Close" onClick={() => setCustomising(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100">
          <Icon name="close" className="h-4 w-4" />
        </button>
      </header>

      <div className="thin-scroll flex-1 overflow-y-auto">
        {/* in 3D the room itself shows the change */}
        {view === '2d' && object && <ModelStage object={object} size={of} onPick={setPart} nameOf={nameOf} label={piece.name} className="model-stage h-52" />}

        <form onSubmit={say} className="px-4 pt-3.5 pb-3">
          <label className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950/50 pr-1.5 pl-3 focus-within:border-brand-500">
            <Icon name="wand" className="h-4 w-4 shrink-0 text-brand-400" />
            <input
              value={words}
              onChange={(e) => setWords(e.target.value)}
              placeholder={recipe ? 'longer, navy velvet, no pillows' : 'dark green, longer'}
              aria-label="Say what to change"
              maxLength={200}
              className="w-full bg-transparent py-2.5 text-sm text-slate-100 outline-none placeholder:text-slate-500"
            />
            <button disabled={!words.trim()} className="rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-semibold text-ink disabled:opacity-40">
              Change
            </button>
          </label>
          {answer && (
            <p role="status" className={'mt-2 text-xs leading-5 ' + (answer.good ? 'text-emerald-300' : 'text-amber-300')}>
              {answer.text}
            </p>
          )}
        </form>

        <PieceControls piece={now} parts={parts} onChange={(changes) => changeFurniture(piece.id, changes)} part={part} onPart={setPart} />
      </div>

      <footer className="border-t border-slate-800 p-3">
        <button type="button" onClick={keep} className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 py-2 text-sm font-medium text-slate-200 transition-colors hover:border-slate-500 hover:bg-slate-800">
          <Icon name="bookmark" className="h-4 w-4" />
          Save to My Models
        </button>
      </footer>
    </aside>
  )
}

const CustomisePanel = () => {
  const selectedId = useEditorStore((state) => state.selectedId)
  const piece = useRoomStore((state) => state.furniture.find((p) => p.id === selectedId))
  // keyed by the piece, so another one starts with a fresh panel
  return piece ? <Panel key={piece.id} piece={piece} /> : null
}

export default CustomisePanel
