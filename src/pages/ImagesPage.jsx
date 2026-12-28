// The Image Studio (/studio/images): a picture is drawn from words, changed
// with more words, and hangs on a gallery wall. A change takes the place of
// the picture, so there is one of each thing. A picture of furniture can be
// turned into a 3D model, and a picture of a room into a room.
//
// The pictures are in store/useImageStore.jsx and stay in this browser. How
// they are drawn is in pictures/draw.jsx.

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import Icon from '../components/Icon.jsx'
import PictureChat from '../components/studio/PictureChat.jsx'
import PictureWall from '../components/studio/PictureWall.jsx'
import StudioShell from '../components/studio/StudioShell.jsx'
import download, { fileName } from '../export/download.jsx'
import toast from '../lib/toast.jsx'
import useDesignerStore from '../store/useDesignerStore.jsx'
import useImageStore from '../store/useImageStore.jsx'
import usePhotoStore from '../store/usePhotoStore.jsx'

const small = 'studio-float flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-200 transition-colors hover:text-brand-300 disabled:opacity-40'

const ImagesPage = () => {
  const navigate = useNavigate()
  const { pictures, chosen, busy, load, choose, remove, undo, add } = useImageStore()
  const [opening, setOpening] = useState(false)
  const picture = pictures.find(({ id }) => id === chosen) || null

  useEffect(() => {
    load()
  }, [load])

  const openFile = async (file) => {
    try {
      await add(file)
    } catch (error) {
      toast.add({ type: 'error', title: 'This picture cannot be used', description: error.message })
    }
  }
  const save = async () => {
    const blob = await (await fetch(picture.url)).blob()
    download(blob, `${fileName(picture.said || 'picture')}.webp`)
  }
  // The Model Maker cuts the furniture out and shows it in its conversation
  const toModel = async () => {
    setOpening(true)
    try {
      await usePhotoStore.getState().open(picture.url, picture.text)
      navigate('/studio/models')
    } catch (error) {
      toast.add({ type: 'error', title: 'This picture cannot be used', description: error.message })
      setOpening(false)
    }
  }
  // A picture has no measurements, so the room is built from its words
  const toRoom = () => {
    useDesignerStore.getState().begin(picture.text)
    navigate('/studio/designer')
  }
  const drop = (event) => {
    const [file] = event.dataTransfer.files
    if (!file) return
    event.preventDefault()
    openFile(file)
  }

  return (
    <StudioShell>
      <main onDragOver={(e) => e.preventDefault()} onDrop={drop} className="grid min-h-0 flex-1 grid-rows-[minmax(0,46%)_minmax(0,1fr)] lg:grid-cols-[25rem_1fr] lg:grid-rows-1">
        <section aria-label="Conversation" className="order-2 flex min-h-0 flex-col border-slate-800 bg-slate-900/60 lg:order-1 lg:border-r">
          <PictureChat onFile={openFile} />
        </section>

        <section aria-label="Your pictures" className="relative order-1 min-h-0 lg:order-2">
          <PictureWall picture={picture} pictures={pictures} busy={busy} onChoose={choose} />
          {picture && !busy && (
            <div className="absolute top-3 right-3 flex gap-2 sm:top-4 sm:right-4">
              <button type="button" onClick={() => remove(picture.id)} className={small} title="Take it off the wall for good">
                <Icon name="trash" className="h-4 w-4" />
                <span className="sr-only">Remove</span>
              </button>
              {picture.before && (
                <button type="button" onClick={() => undo(picture.id)} className={small} title="Go back to the picture before the last change">
                  <Icon name="undo" className="h-4 w-4" />
                  <span className="max-sm:sr-only">Undo change</span>
                </button>
              )}
              <button type="button" onClick={save} className={small} title="Save the picture as a file">
                <Icon name="download" className="h-4 w-4" />
                <span className="max-sm:sr-only">Download</span>
              </button>
              {(picture.mode === 'furniture' || picture.text) && (
                <button
                  type="button"
                  disabled={opening}
                  onClick={picture.mode === 'furniture' ? toModel : toRoom}
                  title={picture.mode === 'furniture' ? 'Build a model of it for your rooms' : 'Arrange a room with what you described'}
                  className="flex items-center gap-1.5 rounded-2xl bg-(image:--brass) px-4 py-2 text-sm font-semibold text-ink shadow-lg transition hover:bg-(image:--brass-lit) disabled:opacity-50"
                >
                  <Icon name="cube" className="h-4 w-4" />
                  {picture.mode === 'furniture' ? 'Turn it into 3D' : 'Build this room'}
                </button>
              )}
            </div>
          )}
        </section>
      </main>
    </StudioShell>
  )
}

export default ImagesPage
