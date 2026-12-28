// The panel that changes the selected piece of furniture: say it in words
// ("longer, dark blue velvet, no pillows") or use the controls.
//
// A made piece can be changed completely, because it is built again from its
// recipe. A model an artist made can get another size and other colours.
//
// It is loaded when it is opened for the first time (see CanvasArea), because
// it needs Three.js and the 2D editor does not.

import { useEffect, useMemo, useState } from 'react'
import Icon from '../Icon.jsx'
import ColorParts from '../maker/ColorParts.jsx'
import ModelStage from '../maker/ModelStage.jsx'
import RecipeControls from '../maker/RecipeControls.jsx'
import Section from '../maker/Section.jsx'
import SizeRows from '../maker/SizeRows.jsx'
import useModel from '../maker/useModel.jsx'
import describe from '../../maker/describe.jsx'
import readLook from '../../maker/readLook.jsx'
import readWords from '../../maker/readWords.jsx'
import { completeRecipe, liftOf, shortRecipe } from '../../maker/recipe.jsx'
import types from '../../maker/types.jsx'
import { recipeOf } from '../../three/buildFurniture.jsx'
import loadModel from '../../three/loadModel.jsx'
import pictureOf from '../../three/pictureOf.jsx'
import { partsOf } from '../../three/recolour.jsx'
import useEditorStore from '../../store/useEditorStore.jsx'
import useMyModelsStore from '../../store/useMyModelsStore.jsx'
import useRoomStore from '../../store/useRoomStore.jsx'
import toast from '../../lib/toast.jsx'

const FILE_LIMITS = [[0.1, 0.05, 0.02], [5, 5, 3.05]] // a model file can be any size that fits a room

// Shrinks or grows all three sides together, as far as the limits allow
const inProportion = (size, change) => {
  const [side] = Object.keys(change)
  const names = ['width', 'depth', 'height']
  const wanted = change[side] / size[side]
  const times = Math.min(...names.map((n, i) => FILE_LIMITS[1][i] / size[n]), Math.max(...names.map((n, i) => FILE_LIMITS[0][i] / size[n]), wanted))
  return Object.fromEntries(names.map((n) => [n, size[n] * times]))
}

const Panel = ({ piece }) => {
  const changeFurniture = useRoomStore((state) => state.changeFurniture)
  const setCustomising = useEditorStore((state) => state.setCustomising)
  const view = useEditorStore((state) => state.view)
  const addModel = useMyModelsStore((state) => state.addModel)

  const { width, depth, height } = piece
  const size = useMemo(() => ({ width, depth, height }), [width, depth, height])
  const recipe = useMemo(() => {
    const found = recipeOf({ recipe: piece.recipe, model: piece.model, itemId: piece.itemId })
    return found && completeRecipe(found)
  }, [piece.recipe, piece.model, piece.itemId])

  const [part, setPart] = useState(null)
  const [words, setWords] = useState('')
  const [answer, setAnswer] = useState(null) // { good, text } about the last words
  const [together, setTogether] = useState(true)
  const [parts, setParts] = useState([]) // of a model file
  const { object } = useModel(view === '2d' ? piece : null)

  useEffect(() => {
    if (recipe || !piece.model) return
    let gone = false
    loadModel(piece.model)
      .then((template) => !gone && setParts(partsOf(template).slice(0, 6)))
      .catch(() => {})
    return () => {
      gone = true
    }
  }, [piece.model, recipe])

  // a made piece is built again from its new recipe
  const rebuild = ({ recipe: next, size: nextSize }) => {
    const changes = { ...nextSize, recipe: shortRecipe(next) }
    // its name follows, unless somebody gave it a name of their own
    if (piece.name === describe(recipe) || piece.name === types[recipe.type].label) changes.name = describe(next)
    // a hanging lamp keeps hanging from the ceiling, a clock moves to its wall
    const [before, after] = [liftOf(recipe, size), liftOf(next, nextSize)]
    if (before !== after) changes.lift = after
    changeFurniture(piece.id, changes)
  }

  const say = (event) => {
    event.preventDefault()
    if (!words.trim()) return
    if (recipe) {
      const { recipe: next, size: nextSize, understood, unknown } = readWords(words, { recipe, size })
      if (!understood.length) return setAnswer({ good: false, text: 'I did not get that. Try a colour, a material or a size, like "2 feet longer, navy velvet".' })
      if (next.type !== recipe.type) return setAnswer({ good: false, text: `That is another piece of furniture. This one stays a ${types[recipe.type].label.toLowerCase()}.` })
      rebuild({ recipe: next, size: nextSize })
      setAnswer({ good: true, text: 'Changed: ' + understood.join(', ') + (unknown.length ? `. I did not know "${unknown.join(', ')}".` : '') })
    } else {
      const { color, size: nextSize, understood, unknown } = readLook(words, size)
      if (!understood.length) return setAnswer({ good: false, text: 'This is a finished model: I can change its colour and size, like "dark green, longer".' })
      const target = part || parts[0]?.key
      changeFurniture(piece.id, { ...nextSize, ...(color && target ? { colors: { ...piece.colors, [target]: color } } : {}) })
      setAnswer({ good: true, text: 'Changed: ' + understood.join(', ') + (unknown.length ? `. I did not know "${unknown.join(', ')}".` : '') })
    }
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
        {view === '2d' && object && <ModelStage object={object} size={size} onPick={setPart} nameOf={nameOf} label={piece.name} className="model-stage h-52" />}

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

        {recipe ? (
          <RecipeControls recipe={recipe} size={size} onChange={rebuild} part={part} onPart={setPart} />
        ) : (
          <>
            <Section title="Size">
              <SizeRows size={size} limits={FILE_LIMITS} onChange={(change) => changeFurniture(piece.id, together ? inProportion(size, change) : change)} />
              <label className="mt-3 flex items-center gap-2 text-xs text-slate-400">
                <input type="checkbox" checked={together} onChange={(e) => setTogether(e.target.checked)} className="accent-brand-500" />
                Keep its proportions
              </label>
            </Section>
            {parts.length > 0 && (
              <ColorParts parts={parts} colors={piece.colors} part={part} onPart={setPart} onChange={(colors) => changeFurniture(piece.id, { colors: Object.keys(colors).length ? colors : undefined })} />
            )}
          </>
        )}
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
