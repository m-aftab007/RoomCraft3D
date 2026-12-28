// The start page of the Studio (/studio): one box for everything. While
// somebody writes, the words are read and the tool they belong to is chosen:
// a whole room goes to the Room Designer, one piece to the Model Maker and
// a picture to the Image Studio. Sending them opens that tool, and it begins.
//
// Until then an example types itself. Under the box are the three tools and
// what was made with them before.

import { lazy, Suspense, useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import useTyping from '../components/maker/useTyping.jsx'
import SayBox from '../components/studio/SayBox.jsx'
import StudioShell from '../components/studio/StudioShell.jsx'
import ToolCards from '../components/studio/ToolCards.jsx'
import Segmented from '../components/ui/Segmented.jsx'
import studioTools from '../data/studioTools.jsx'
import useDesignerStore from '../store/useDesignerStore.jsx'
import useImageStore from '../store/useImageStore.jsx'
import useMakerStore from '../store/useMakerStore.jsx'
import useMyModelsStore from '../store/useMyModelsStore.jsx'
import '../components/maker/maker.css'

const SaidPiece = lazy(() => import('../components/maker/SaidPiece.jsx'))
const readTool = () => import('../components/studio/toolFor.jsx')

const examples = [
  { tool: 'designer', text: 'Bedroom 12 by 14 feet with a king bed and a desk' },
  { tool: 'models', text: 'Emerald velvet sofa with golden legs' },
  { tool: 'images', text: 'Draw a cane armchair with a mustard cushion' },
]
const sentences = examples.map(({ text }) => text)
const tools = [
  { id: 'designer', label: 'Room', icon: 'home' },
  { id: 'models', label: 'Model', icon: 'cube' },
  { id: 'images', label: 'Picture', icon: 'image' },
]
const does = {
  designer: 'The Room Designer arranges it and shows you up to three layouts.',
  models: 'The Model Maker builds it in 3D, and you can change every part.',
  images: 'The Image Studio draws it. Your words are sent to Cloudflare, or to Hugging Face when that is busy.',
}
const cardOf = (tool) => studioTools.find(({ to }) => to.endsWith(tool))

// Something that was made before
const Made = ({ picture, name, onClick }) => (
  <button type="button" onClick={onClick} title={name} className="group w-32 shrink-0 text-left sm:w-36">
    <span className="piece-photo block aspect-square overflow-hidden rounded-2xl border border-slate-700 transition duration-300 group-hover:-translate-y-1 group-hover:border-brand-500/70">
      <img src={picture} alt="" loading="lazy" className="h-full w-full object-cover" />
    </span>
    <span className="mt-2 block truncate text-sm font-medium text-slate-200">{name}</span>
  </button>
)
const Shelf = ({ title, children }) => (
  <section aria-label={title} className="mt-14">
    <h2 className="text-xl font-bold text-slate-50">{title}</h2>
    <div className="thin-scroll -mx-6 mt-4 flex gap-4 overflow-x-auto px-6 pt-1 pb-3">{children}</div>
  </section>
)

const StudioPage = () => {
  const navigate = useNavigate()
  const models = useMyModelsStore((state) => state.models)
  const pictures = useImageStore((state) => state.pictures)
  const [words, setWords] = useState('')
  const [read, setRead] = useState(null) // what toolFor says about the words
  const [chosen, setChosen] = useState(null) // the tool that was clicked instead
  const [settled, setSettled] = useState('') // the words, once nothing was typed for a moment

  useEffect(() => {
    useImageStore.getState().load()
  }, [])
  useEffect(() => {
    let old = false
    const timer = setTimeout(async () => {
      const text = words.trim()
      const { default: toolFor } = text ? await readTool() : {}
      if (old) return
      setSettled(text)
      setRead(text ? toolFor(text) : null)
      if (!text) setChosen(null)
    }, 260)
    return () => {
      old = true
      clearTimeout(timer)
    }
  }, [words])

  const demo = useTyping(sentences, !words)
  const example = examples.find(({ text }) => text === demo.sentence)
  const tool = chosen || (words ? read?.tool : example.tool) || 'models'
  const card = cardOf(tool)

  const send = async (text) => {
    const { default: toolFor } = await readTool()
    const { tool: meant, about } = toolFor(text)
    const goal = chosen || meant
    if (goal === 'designer') useDesignerStore.getState().begin(text)
    if (goal === 'models') useMakerStore.getState().begin(text)
    if (goal === 'images') useImageStore.getState().begin(text, about)
    navigate(`/studio/${goal}`)
  }

  return (
    <StudioShell fill={false}>
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 pt-10 pb-20 lg:pt-14">
        <div className="grid items-center gap-8 lg:grid-cols-[1fr_1.05fr] lg:gap-14">
          <div>
            <h1 className="text-3xl leading-tight font-bold text-balance text-slate-50 md:text-5xl">What would you like to make?</h1>
            <p className="mt-4 max-w-md text-slate-300">Write it in your own words, in English or in Roman Urdu. The right tool opens and begins.</p>
            <div className="mt-8" onFocus={readTool}>
              <SayBox value={words} onChange={setWords} onSend={send} placeholder={demo.text} rows={2} className="" />
            </div>
            <div className="mt-4">
              <Segmented options={tools} value={tool} onChange={setChosen} label="What to make" />
            </div>
            <p className="mt-3 min-h-10 max-w-md text-sm leading-5 text-slate-400">{does[tool]}</p>
          </div>

          <div className="model-stage relative h-[clamp(18rem,60vw,30rem)] overflow-hidden rounded-3xl border border-slate-700/60">
            {tool === 'models' ? (
              <Suspense fallback={null}>
                <SaidPiece words={words ? settled : sentences[1]} className="absolute inset-0" />
              </Suspense>
            ) : (
              <div key={tool} className="studio-rise absolute inset-0 flex flex-col items-center justify-center p-4">
                <img src={card.picture} width="1100" height="760" alt="" className="min-h-0 w-full flex-1 object-contain" />
                <p className="studio-float px-4 py-2.5 font-display text-sm font-semibold text-slate-50 sm:text-base">{card.title}</p>
              </div>
            )}
          </div>
        </div>

        {models.length > 0 && (
          <Shelf title="Your models">
            {models.map((model) => (
              <Made
                key={model.id}
                picture={model.picture}
                name={model.name}
                onClick={() => {
                  useMakerStore.getState().start(model)
                  navigate('/studio/models')
                }}
              />
            ))}
          </Shelf>
        )}
        {pictures.length > 0 && (
          <Shelf title="Your pictures">
            {pictures.toReversed().map(({ id, url, said }) => (
              <Made
                key={id}
                picture={url}
                name={said || 'Your own picture'}
                onClick={() => {
                  useImageStore.getState().choose(id)
                  navigate('/studio/images')
                }}
              />
            ))}
          </Shelf>
        )}

        <section aria-label="The tools" className="mt-16">
          <h2 className="text-xl font-bold text-slate-50">Or open one of the tools</h2>
          <p className="mt-2 mb-6 max-w-xl text-sm text-slate-400">What you draw becomes a model, the model goes into a layout, and the layout opens in the editor.</p>
          <ToolCards />
        </section>
      </main>
    </StudioShell>
  )
}

export default StudioPage
