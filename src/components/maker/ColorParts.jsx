// New colours for a model an artist made, or an imported one. Such a model
// has no recipe, only materials, so the biggest ones are listed and each can
// get another colour (three/recolour.jsx).
//
//   parts     [{ key, color }] from partsOf, the biggest first
//   colors    the changes so far: { [key]: '#rrggbb' }
//   onChange  called with the new changes

import Section from './Section.jsx'
import Swatches from './Swatches.jsx'
import palettes from '../../maker/palettes.jsx'

// Names in a file are written by the artist: "Mat.001", "Fabric_Sofa". What
// says something is shown, the rest is only numbered.
const wordsOf = (key, i) => {
  const words = key.replace(/[_\-.]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/\b(mat|material|default|lambert|phong|blinn|standard|surface|shader|sg|\d+)\w*/gi, '').trim()
  return /[a-z]{3}/i.test(words) ? words[0].toUpperCase() + words.slice(1, 22).toLowerCase() : `Part ${i + 1}`
}

const ColorParts = ({ parts, colors = {}, onChange, part, onPart }) => {
  const open = parts.some(({ key }) => key === part) ? part : parts[0]?.key
  return (
    <Section title="Colours">
      <div className="space-y-1.5">
        {parts.map(({ key, color }, i) => {
          const now = colors[key] || color
          const isOpen = key === open
          return (
            <div key={key} className={'rounded-xl border ' + (isOpen ? 'border-slate-600 bg-slate-800/60' : 'border-slate-700/70')}>
              <button type="button" aria-expanded={isOpen} onClick={() => onPart(key)} className="flex w-full items-center gap-2.5 px-2.5 py-2 text-left text-sm">
                <span style={{ backgroundColor: now }} className="h-5 w-5 shrink-0 rounded-md border border-black/20 shadow-inner" />
                <span className="truncate text-slate-100">{wordsOf(key, i)}</span>
                {colors[key] && <span className="ml-auto text-xs text-brand-300">Changed</span>}
              </button>
              {isOpen && (
                <div className="space-y-2.5 px-2.5 pb-3">
                  <Swatches label={wordsOf(key, i)} choices={palettes.linen} value={now} onChange={(c) => onChange({ ...colors, [key]: c })} />
                  {colors[key] && (
                    <button
                      type="button"
                      onClick={() => onChange(Object.fromEntries(Object.entries(colors).filter(([k]) => k !== key)))}
                      className="text-xs text-brand-300 hover:text-brand-200"
                    >
                      Back to the original colour
                    </button>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </Section>
  )
}

export default ColorParts
