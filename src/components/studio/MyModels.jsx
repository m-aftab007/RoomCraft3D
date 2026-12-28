// My Models as a row of small pictures at the bottom of the Model Maker. A
// click opens one again.

import Icon from '../Icon.jsx'
import useMyModelsStore from '../../store/useMyModelsStore.jsx'

const MyModels = ({ onPick }) => {
  const models = useMyModelsStore((state) => state.models)
  const removeModel = useMyModelsStore((state) => state.removeModel)
  if (!models.length) return null

  return (
    <div className="studio-float flex max-w-full min-w-0 items-center gap-2 p-1.5">
      <p className="pl-1.5 text-xs leading-4 font-semibold text-slate-300">
        My
        <br />
        Models
      </p>
      <div className="thin-scroll flex min-w-0 gap-1.5 overflow-x-auto">
        {models.map((model) => (
          <div key={model.id} className="group relative shrink-0">
            <button type="button" onClick={() => onPick(model)} title={model.name} className="piece-photo block h-14 w-14 overflow-hidden rounded-lg ring-brand-500 transition hover:ring-2">
              <img src={model.picture} alt={model.name} className="h-full w-full object-contain" />
            </button>
            <button
              type="button"
              aria-label={`Remove ${model.name}`}
              title="Remove"
              onClick={() => removeModel(model.id)}
              className="absolute top-0.5 right-0.5 rounded-md bg-slate-900/85 p-0.5 text-slate-300 opacity-0 transition-opacity group-hover:opacity-100 hover:text-red-300 focus-visible:opacity-100"
            >
              <Icon name="close" className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

export default MyModels
