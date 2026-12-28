// The Model Maker (/studio/models): a piece of furniture is built from words,
// from a photo or from one in the catalogue, and every part of it can be
// changed, by words on the left or by hand on the right.
//
// The piece and the conversation are in store/useMakerStore.jsx. What needs
// Three.js is fetched after the page itself, so writing can start at once.

import { lazy, Suspense, useState } from 'react'
import { useNavigate } from 'react-router'
import Icon from '../components/Icon.jsx'
import MakerChat from '../components/studio/MakerChat.jsx'
import MyModels from '../components/studio/MyModels.jsx'
import StartGallery from '../components/studio/StartGallery.jsx'
import StudioShell from '../components/studio/StudioShell.jsx'
import useSaidInLink from '../components/studio/useSaidInLink.jsx'
import Segmented from '../components/ui/Segmented.jsx'
import download, { fileName } from '../export/download.jsx'
import toast from '../lib/toast.jsx'
import { formatLength } from '../lib/units.jsx'
import kindOf, { homeOf } from '../planner/kinds.jsx'
import useDesignerStore from '../store/useDesignerStore.jsx'
import useMakerStore from '../store/useMakerStore.jsx'
import useMyModelsStore from '../store/useMyModelsStore.jsx'
import usePhotoStore from '../store/usePhotoStore.jsx'

const MakerStage = lazy(() => import('../components/studio/MakerStage.jsx'))
const MakerPanel = lazy(() => import('../components/studio/MakerPanel.jsx'))

const ways = [
  { id: 'say', label: 'Say it', icon: 'chat' },
  { id: 'hand', label: 'By hand', icon: 'wand' },
]
const small = 'studio-float flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-200 transition-colors hover:text-brand-300 disabled:opacity-40'

const ModelsPage = () => {
  const navigate = useNavigate()
  const { piece, past, say, begin, start, change, undo, clear } = useMakerStore()
  const addModel = useMyModelsStore((state) => state.addModel)
  const [way, setWay] = useState('say') // on a phone there is room for one of them
  const [busy, setBusy] = useState(null) // 'save', 'file' or 'room' while that is being done
  useSaidInLink(begin)

  // Runs one of the buttons below, and says so when it did not work
  const run = (name, work) => async () => {
    setBusy(name)
    try {
      await work()
    } catch (error) {
      toast.add({ type: 'error', title: 'That did not work', description: error.message })
    }
    setBusy(null)
  }
  // The same piece is not put into My Models twice
  const keep = async () => {
    const look = ({ name, width, depth, height, recipe, model, colors }) => JSON.stringify([name, width, depth, height, recipe, model, colors])
    const saved = useMyModelsStore.getState().models.find((model) => look(model) === look(piece))
    if (saved) return saved
    const { default: pictureOf } = await import('../three/pictureOf.jsx')
    return addModel(piece, await pictureOf(piece))
  }
  const save = run('save', async () => {
    await keep()
    toast.add({ type: 'success', title: 'Saved to My Models', description: 'Find it in the sidebar of the editor, in every project.' })
  })
  const saveFile = run('file', async () => {
    const { default: exportGlb } = await import('../three/exportGlb.jsx')
    download(await exportGlb(piece), `${fileName(piece.name)}.glb`)
  })
  // The Room Designer knows My Models by their names. It is asked right away,
  // and shows the answer when its page opens.
  const putInRoom = run('room', async () => {
    const { name } = await keep()
    const { design, send } = useDesignerStore.getState()
    // nobody wants to see one chair at a dining table
    const some = /chair$/i.test(name) && kindOf(piece) === 'chair' ? `4 ${name}s` : `my ${name}`
    send(design ? `Add ${some}` : `Furnished ${homeOf(kindOf(piece))}, 14 by 12 feet, with ${some}`)
    navigate('/studio/designer')
  })
  const openFile = async (file) => {
    try {
      const { importModel } = await import('../three/loadModel.jsx')
      await start(await importModel(file))
    } catch (error) {
      toast.add({ type: 'error', title: 'This file cannot be used', description: error.message })
    }
  }
  const openPhoto = async (file) => {
    try {
      setWay('say')
      await usePhotoStore.getState().open(file)
    } catch (error) {
      toast.add({ type: 'error', title: 'This picture cannot be used', description: error.message })
    }
  }
  // Files can also be dropped anywhere on the page
  const drop = (event) => {
    const [file] = event.dataTransfer.files
    if (!file) return
    event.preventDefault()
    if (/\.glb$/i.test(file.name)) openFile(file)
    else openPhoto(file)
  }

  return (
    <StudioShell>
      <main onDragOver={(e) => e.preventDefault()} onDrop={drop} className="grid min-h-0 flex-1 grid-rows-[minmax(0,44%)_auto_minmax(0,1fr)] lg:grid-cols-[20rem_1fr_18rem] lg:grid-rows-1 xl:grid-cols-[24rem_1fr_20rem]">
        <section aria-label="Your piece" className="model-stage relative min-h-0 overflow-hidden lg:order-2">
          <Suspense fallback={null}>
            <MakerStage onSay={say} />
          </Suspense>

          {piece && (
            <div className="pointer-events-none absolute top-3 right-3 left-3 flex items-start justify-between gap-3 sm:top-4 sm:right-4 sm:left-4 [&>*]:pointer-events-auto">
              <div className="studio-float min-w-0 px-3 py-2">
                <input
                  key={piece.name}
                  defaultValue={piece.name}
                  aria-label="Name"
                  title="Click to give it another name"
                  maxLength={60}
                  size={Math.min(34, Math.max(12, piece.name.length))}
                  onBlur={(e) => e.target.value.trim() && e.target.value !== piece.name && change({ name: e.target.value.trim() })}
                  onKeyDown={(e) => e.key === 'Enter' && e.target.blur()}
                  className="block max-w-full truncate rounded-md bg-transparent px-1 font-display text-sm font-semibold text-slate-50 outline-none focus:bg-slate-950/50"
                />
                <p className="px-1 text-xs text-slate-400 tabular-nums">
                  {formatLength(piece.width)} × {formatLength(piece.depth)} × {formatLength(piece.height)} high
                </p>
              </div>
              <div className="flex gap-2">
                <button type="button" disabled={!past.length} onClick={undo} className={small} title="Take the last change back">
                  <Icon name="undo" className="h-4 w-4" />
                  <span className="max-sm:sr-only">Undo</span>
                </button>
                <button type="button" onClick={clear} className={small} title="Start with another piece">
                  <Icon name="plus" className="h-4 w-4" />
                  <span className="max-sm:sr-only">New</span>
                </button>
              </div>
            </div>
          )}

          <div className="pointer-events-none absolute right-3 bottom-3 left-3 flex flex-col items-center gap-3 sm:right-4 sm:bottom-4 sm:left-4 [&>*]:pointer-events-auto">
            {piece && (
              <div className="flex flex-wrap justify-center gap-2">
                <button type="button" disabled={Boolean(busy)} onClick={saveFile} className={small} title="A 3D file for Blender, the Windows 3D viewer and other programs">
                  <Icon name="download" className="h-4 w-4" />
                  <span className="max-sm:sr-only">Download GLB</span>
                </button>
                <button type="button" disabled={Boolean(busy)} onClick={putInRoom} className={small} title="Save it, and design a room around it">
                  <Icon name="home" className="h-4 w-4" />
                  <span className="max-sm:sr-only">Put it in a room</span>
                </button>
                <button type="button" disabled={Boolean(busy)} onClick={save} className="flex items-center gap-1.5 rounded-2xl bg-(image:--brass) px-4 py-2 text-sm font-semibold text-ink shadow-lg transition hover:bg-(image:--brass-lit) disabled:opacity-50">
                  <Icon name="bookmark" className="h-4 w-4" />
                  {busy === 'save' ? 'Saving' : 'Save to My Models'}
                </button>
              </div>
            )}
            <div className="max-w-full max-lg:hidden">{piece && <MyModels onPick={start} />}</div>
          </div>
        </section>

        <div className="flex justify-center border-y border-slate-800 bg-slate-900/60 p-2 lg:hidden">
          <Segmented options={ways} value={way} onChange={setWay} label="How to work on it" />
        </div>

        <section aria-label="Conversation" className={'min-h-0 flex-col border-slate-800 bg-slate-900/60 lg:order-1 lg:flex lg:border-r ' + (way === 'say' ? 'flex' : 'hidden')}>
          <MakerChat onSay={say} onPhoto={openPhoto} />
        </section>

        <section aria-label="By hand" className={'min-h-0 flex-col border-slate-800 bg-slate-900/60 lg:order-3 lg:flex lg:border-l ' + (way === 'hand' ? 'flex' : 'hidden')}>
          {piece ? (
            <Suspense fallback={null}>
              <MakerPanel />
            </Suspense>
          ) : (
            <StartGallery onPick={start} onFile={openFile} />
          )}
        </section>
      </main>
    </StudioShell>
  )
}

export default ModelsPage
