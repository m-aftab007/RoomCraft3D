// The panel that arranges the room that is open: up to three layouts beside
// the room as it was, the reasons for the one that is shown, and a box to say
// what should be different. The room behind it changes at once. In an empty
// plan it asks for the room, and draws it.
//
// What happens is in store/useArrangeStore.jsx. The panel is loaded when it
// is opened for the first time (see CanvasArea), because the planner needs
// Three.js and the 2D editor does not.

import { useEffect, useRef, useState } from 'react'
import Icon from '../Icon.jsx'
import Chat from '../studio/Chat.jsx'
import PlanView from '../studio/PlanView.jsx'
import usePanelSpace from '../../hooks/usePanelSpace.jsx'
import useArrangeStore, { arrangeRoom, backToBefore, isEmptyPlan, openArrange, pickLayout, sayToRoom, whatStands } from '../../store/useArrangeStore.jsx'
import { DesignerContext } from '../../store/useDesignerStore.jsx'
import useEditorStore from '../../store/useEditorStore.jsx'
import useRoomStore from '../../store/useRoomStore.jsx'
import '../maker/maker.css'
import '../studio/studio.css'

const Card = ({ design, label, title, chosen, onClick }) => (
  <button
    type="button"
    aria-pressed={chosen}
    title={title}
    onClick={onClick}
    className="min-w-0 flex-1 rounded-xl border border-slate-700 p-1 text-center text-xs font-medium text-slate-400 transition-colors hover:border-slate-500 aria-pressed:border-brand-500 aria-pressed:bg-brand-500/12 aria-pressed:text-brand-300"
  >
    <span className="block h-16">
      <PlanView design={design} names={false} />
    </span>
    <span className="mt-0.5 block truncate tabular-nums">{label}</span>
  </button>
)

const ArrangePanel = () => {
  const arrange = useArrangeStore()
  const { title, before, options, session, busy } = arrange
  const stands = useRoomStore((room) => whatStands(arrange, room))
  const isNew = useRoomStore(isEmptyPlan)
  const setArranging = useEditorStore((state) => state.setArranging)
  const [draft, setDraft] = useState('')
  const started = useRef(false)
  const space = usePanelSpace({ fit: true })

  useEffect(() => {
    if (started.current) return
    started.current = true
    openArrange()
  }, [])

  return (
    <aside ref={space} aria-label="Arrange the room" className="customise absolute z-10 flex flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900/95 shadow-2xl backdrop-blur max-md:h-full">
      <header className="flex items-center gap-1 border-b border-slate-800 py-2.5 pr-2.5 pl-4">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-base font-semibold text-slate-100">{isNew ? 'Describe your room' : 'Arrange'}</h2>
          {title && !isNew && <p className="truncate text-xs text-slate-400 tabular-nums">{`${title.name}, ${title.size}`}</p>}
        </div>
        <button type="button" hidden={isNew} disabled={Boolean(busy)} onClick={arrangeRoom} aria-label="Look for the best places again" title="Look for the best places again" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 disabled:opacity-40">
          <Icon name="sync" className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => setArranging(false)} aria-label="Close" title="Close" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100">
          <Icon name="close" className="h-4 w-4" />
        </button>
      </header>

      {stands && options.length > 0 && (
        <div className="flex gap-1.5 border-b border-slate-800 p-2.5" role="group" aria-label="Layouts">
          {before.design && <Card design={before.design} label="Before" title="The room as it was" chosen={stands === 'before'} onClick={backToBefore} />}
          {options.map(({ design, score }, i) => (
            <Card key={i} design={design} label={`${score} of 100`} title={`Layout ${i + 1}. The points say how good it is: walkways, doors and light.`} chosen={stands === 'mine' && i === session.picked} onClick={() => pickLayout(i)} />
          ))}
        </div>
      )}
      {/* the layouts were made for another room than the one that is there now */}
      {before && !stands && !busy && !isNew && (
        <p className="flex items-center gap-3 border-b border-slate-800 py-2 pr-2.5 pl-4 text-xs leading-4 text-slate-400">
          <span className="flex-1">The room has changed since then.</span>
          <button type="button" onClick={arrangeRoom} className="shrink-0 rounded-lg border border-brand-500/50 px-2.5 py-1 font-semibold text-brand-300 hover:bg-brand-500/12">
            Arrange it again
          </button>
        </p>
      )}

      <DesignerContext value={useArrangeStore}>
        <Chat draft={draft} onDraft={setDraft} onSay={sayToRoom} onPoint={() => {}} {...(!isNew && { hello: null, placeholder: 'Say what to change' })} />
      </DesignerContext>
    </aside>
  )
}

export default ArrangePanel
