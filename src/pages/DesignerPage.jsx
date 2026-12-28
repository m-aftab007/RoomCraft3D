// The Room Designer (/studio/designer): say what the room is like, and it is
// arranged and shown at once. The conversation is on the left, the room on
// the right, in 3D or as a plan.
//
// What was said and what came out of it is in store/useDesignerStore.jsx. The
// 3D picture is fetched after the page itself, so writing can start at once.

import { lazy, Suspense, useState } from 'react'
import { useNavigate } from 'react-router'
import Icon from '../components/Icon.jsx'
import Chat from '../components/studio/Chat.jsx'
import OptionCards from '../components/studio/OptionCards.jsx'
import PieceCard from '../components/studio/PieceCard.jsx'
import PlanView from '../components/studio/PlanView.jsx'
import QuickStart from '../components/studio/QuickStart.jsx'
import StudioShell from '../components/studio/StudioShell.jsx'
import useSaidInLink from '../components/studio/useSaidInLink.jsx'
import Segmented from '../components/ui/Segmented.jsx'
import showRoom from '../data/showRoom.jsx'
import openAsProject from '../lib/openAsProject.jsx'
import useDesignerStore from '../store/useDesignerStore.jsx'

const RoomStage = lazy(() => import('../components/studio/RoomStage.jsx'))

const views = [
  { id: '3d', label: '3D', icon: 'cube' },
  { id: 'plan', label: 'Plan', icon: 'grid' },
]
const small = 'studio-float flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-200 transition-colors hover:text-brand-300 disabled:opacity-40'

const DesignerPage = () => {
  const navigate = useNavigate()
  const { design, options, session, words, title, busy, past, send, begin, pick, undo, clear } = useDesignerStore()
  const [view, setView] = useState('3d')
  const [draft, setDraft] = useState('')
  const [chosen, setChosen] = useState(null) // the piece that was clicked
  const [pointed, setPointed] = useState(null) // the piece an answer talks about
  const [opening, setOpening] = useState(false)
  const [wide] = useState(() => window.matchMedia('(min-width: 640px)').matches)
  useSaidInLink(begin)

  const piece = design?.furniture.find(({ id }) => id === chosen)
  const layout = session?.options[session.picked]

  const open = async () => {
    setOpening(true)
    await openAsProject(design, navigate)
    setOpening(false)
  }
  const say = async (text) => {
    setChosen(null)
    if ((await send(text)) === 'open') open()
  }

  return (
    <StudioShell>
      <main className="grid min-h-0 flex-1 grid-rows-[minmax(0,46%)_minmax(0,1fr)] lg:grid-cols-[25rem_1fr] lg:grid-rows-1">
        <section aria-label="Conversation" className="order-2 flex min-h-0 flex-col border-slate-800 bg-slate-900/60 lg:order-1 lg:border-r">
          <Chat draft={draft} onDraft={setDraft} onSay={say} onPoint={setPointed} />
        </section>

        <section aria-label="Your room" className="relative order-1 min-h-0 lg:order-2">
          <Suspense fallback={<div className="skeleton absolute inset-0" />}>
            <RoomStage design={design || showRoom} selected={pointed || chosen} onPick={design ? setChosen : undefined} className="absolute inset-0" />
          </Suspense>
          {design && view === 'plan' && (
            <div className="app-backdrop absolute inset-0">
              <PlanView design={design} selected={pointed || chosen} clear={wide ? [56, 124] : [56, 56]} />
            </div>
          )}

          {!design && (
            <div className="absolute inset-3 hidden items-center lg:flex lg:inset-6">
              <QuickStart onStart={say} busy={Boolean(busy)} />
              <p className="studio-float absolute right-0 bottom-0 px-3 py-1.5 text-xs font-medium text-slate-300">An example, made here from one sentence</p>
            </div>
          )}

          {design && (
            <>
              <div className="absolute top-3 right-3 left-3 flex items-start justify-between gap-3 sm:top-4 sm:right-4 sm:left-4">
                <div className="studio-float flex items-center gap-3 py-1.5 pr-4 pl-1.5">
                  {layout && (
                    <span className="studio-score text-sm font-bold text-slate-50 tabular-nums" style={{ '--score': layout.score }} title="How good the layout is: walkways, doors and light. 100 is the best.">
                      {layout.score}
                    </span>
                  )}
                  <span className={layout ? '' : 'pl-3'}>
                    <span className="block text-sm font-semibold text-slate-50">{title.name}</span>
                    <span className="block text-xs text-slate-400 tabular-nums">{title.size}</span>
                  </span>
                </div>
                <Segmented options={views} value={view} onChange={setView} label="How the room is shown" />
              </div>

              <div className="pointer-events-none absolute right-3 bottom-3 left-3 flex flex-wrap items-end justify-between gap-3 sm:right-4 sm:bottom-4 sm:left-4 [&>*]:pointer-events-auto">
                {piece ? (
                  <PieceCard piece={piece} word={words[piece.id]} busy={Boolean(busy)} onSay={say} onClose={() => setChosen(null)} />
                ) : options.length > 1 ? (
                  <OptionCards options={options} picked={session.picked} onPick={pick} />
                ) : (
                  <span />
                )}
                <div className="flex gap-2">
                  <button type="button" disabled={!past.length || Boolean(busy)} onClick={async () => setDraft(await undo())} className={small} title="Take the last message back">
                    <Icon name="undo" className="h-4 w-4" />
                    Undo
                  </button>
                  <button type="button" disabled={Boolean(busy)} onClick={clear} className={small + ' max-sm:hidden'}>
                    <Icon name="plus" className="h-4 w-4" />
                    New room
                  </button>
                  <button type="button" disabled={opening || !design.furniture.length} onClick={open} className="flex items-center gap-1.5 rounded-2xl bg-(image:--brass) px-4 py-2 text-sm font-semibold text-ink shadow-lg transition hover:bg-(image:--brass-lit) disabled:opacity-50">
                    {opening ? 'Saving' : 'Open in the editor'}
                    <Icon name="arrow" className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </main>
    </StudioShell>
  )
}

export default DesignerPage
