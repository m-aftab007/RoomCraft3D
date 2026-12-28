// Everything about a made model that can be changed by hand: its size, the
// choices of its design, and what each part is made of. The buttons come
// from the table in maker/types.jsx, so a new kind of furniture gets its
// controls without any work here.
//
//   recipe, size   the model now (a complete recipe, see maker/recipe.jsx)
//   onChange       called with { recipe, size } after a change
//   part, onPart   which part is open; the 3D view sets it on a click

import Icon from '../Icon.jsx'
import types from '../../maker/types.jsx'
import materials from '../../maker/materials.jsx'
import palettes from '../../maker/palettes.jsx'
import { completeRecipe, fitSize, optionSize } from '../../maker/recipe.jsx'
import Section from './Section.jsx'
import SizeRows from './SizeRows.jsx'
import Swatches from './Swatches.jsx'

const chip = (on) =>
  'rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ' +
  (on ? 'border-brand-500/60 bg-brand-500/15 text-brand-300' : 'border-slate-700 text-slate-300 hover:border-slate-500 hover:text-slate-100')

const optionNames = {
  arms: 'Arms', back: 'Back', legs: 'Legs', chaise: 'Chaise', base: 'Base', head: 'Headboard', front: 'Doors', handles: 'Handles', shape: 'Shape', style: 'Style', pattern: 'Pattern',
  mirror: 'Mirror', cornice: 'Top', shelf: 'Shelf', drawers: 'Drawers', monitor: 'Computer', corner: 'Corner', standing: 'Place', open: 'Curtains', fringe: 'Fringe', filled: 'Shelves',
  seat: 'Seat', throw: 'Throw', sink: 'Sink', stand: 'Stand', pot: 'Pot', art: 'Picture', tufted: 'Buttons', skirt: 'Skirt', stool: 'Stool', lights: 'Lights',
}
const countNames = { pillows: 'Pillows', doors: 'Doors', drawers: 'Drawers', shelves: 'Shelves', seats: 'Seats' }
const capital = (word) => word[0].toUpperCase() + word.slice(1)

const RecipeControls = ({ recipe, size, onChange, part, onPart }) => {
  const type = types[recipe.type]
  const parts = Object.entries(type.parts).filter(([, rule]) => !rule.hidden)
  const open = parts.some(([name]) => name === part) ? part : parts[0]?.[0]

  const setOption = (option, value) => {
    const next = completeRecipe({ ...recipe, options: { ...recipe.options, [option]: value } })
    // some choices come with a size of their own: a corner desk is deeper
    const [before, after] = [optionSize(recipe.type, recipe.options), optionSize(recipe.type, next.options)]
    const own = Object.fromEntries(Object.entries(after).filter(([side, v]) => side !== 'lift' && before[side] !== v))
    onChange({ recipe: next, size: fitSize(recipe.type, { ...size, ...own }) })
  }
  const setPart = (name, change) => {
    const old = recipe.parts[name]
    const next = { ...recipe.parts, [name]: { ...old, ...change } }
    // doors that looked like their frame keep looking like it
    for (const [other, { follows }] of Object.entries(type.parts)) {
      if (follows === name && recipe.parts[other].material === old.material && recipe.parts[other].color === old.color) next[other] = { ...recipe.parts[other], ...change }
    }
    onChange({ recipe: completeRecipe({ ...recipe, parts: next }), size })
  }
  // another material starts in the first colour that suits it, unless the
  // colour now is one of its own colours too
  const setMaterial = (name, material) => {
    const { color } = recipe.parts[name]
    const suits = palettes[material]?.some(([, c]) => c === color) || palettes[material] === palettes[recipe.parts[name].material]
    setPart(name, { material, color: suits ? color : palettes[material]?.[0][1] || color })
  }

  // a choice between one thing is no choice
  const options = Object.entries(type.options).filter(([, choices]) => Object.keys(choices).length > 1)
  const counts = Object.entries(type.counts || {}).filter(([, [low, , high]]) => high > low)

  return (
    <>
      <Section title="Size">
        <SizeRows size={size} limits={type.limits} onChange={(side) => onChange({ recipe, size: fitSize(recipe.type, { ...size, ...side }) })} />
      </Section>

      {(options.length > 0 || counts.length > 0) && (
        <Section title="Design">
          <div className="space-y-3">
            {options.map(([option, choices]) => (
              <div key={option}>
                <p className="mb-1.5 text-xs text-slate-400">{optionNames[option] || capital(option)}</p>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(choices).map(([value, name]) => (
                    <button key={value} type="button" aria-pressed={recipe.options[option] === value} onClick={() => setOption(option, value)} className={chip(recipe.options[option] === value)}>
                      {name}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {counts.map(([name, [low, , high]]) => {
              const now = recipe.options[name]
              const step = 'rounded-md p-1 text-slate-300 hover:bg-slate-700 disabled:opacity-30 disabled:hover:bg-transparent'
              return (
                <div key={name} className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">{countNames[name] || capital(name)}</span>
                  <span className="flex items-center gap-1.5 rounded-lg border border-slate-700 px-1 py-0.5">
                    <button type="button" aria-label={`Fewer ${name}`} disabled={now <= low} onClick={() => setOption(name, now - 1)} className={step}>
                      <Icon name="minus" className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-5 text-center text-sm text-slate-100 tabular-nums">{now}</span>
                    <button type="button" aria-label={`More ${name}`} disabled={now >= high} onClick={() => setOption(name, now + 1)} className={step}>
                      <Icon name="plus" className="h-3.5 w-3.5" />
                    </button>
                  </span>
                </div>
              )
            })}
          </div>
        </Section>
      )}

      <Section title="Materials">
        <div className="space-y-1.5">
          {parts.map(([name, rule]) => {
            const { material, color, color2, color3 } = recipe.parts[name]
            const isOpen = name === open
            return (
              <div key={name} className={'rounded-xl border ' + (isOpen ? 'border-slate-600 bg-slate-800/60' : 'border-slate-700/70')}>
                <button type="button" aria-expanded={isOpen} onClick={() => onPart(name)} className="flex w-full items-center gap-2.5 px-2.5 py-2 text-left text-sm">
                  <span style={{ backgroundColor: color }} className="h-5 w-5 shrink-0 rounded-md border border-black/20 shadow-inner" />
                  <span className="text-slate-100">{rule.label}</span>
                  <span className="ml-auto text-xs text-slate-400">{materials[material]?.label}</span>
                </button>
                {isOpen && (
                  <div className="space-y-2.5 px-2.5 pb-3">
                    {rule.kinds?.length > 1 && (
                      <div className="flex flex-wrap gap-1.5">
                        {rule.kinds.map((kind) => (
                          <button key={kind} type="button" aria-pressed={kind === material} onClick={() => setMaterial(name, kind)} className={chip(kind === material)}>
                            {materials[kind].label}
                          </button>
                        ))}
                      </div>
                    )}
                    <Swatches label={rule.label} choices={palettes[material] || palettes.linen} value={color} onChange={(c) => setPart(name, { color: c })} />
                    {/* rugs and pictures have a second and third colour */}
                    {(color2 || color3) && (
                      <p className="flex items-center gap-2 text-xs text-slate-400">
                        With
                        {[['color2', color2], ['color3', color3]].map(
                          ([key, value]) =>
                            value && (
                              <input
                                key={key}
                                type="color"
                                aria-label={`${rule.label}: another colour`}
                                value={value}
                                onChange={(e) => setPart(name, { [key]: e.target.value })}
                                className="h-6 w-8 cursor-pointer rounded border border-slate-700 bg-transparent"
                              />
                            )
                        )}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </Section>
    </>
  )
}

export default RecipeControls
