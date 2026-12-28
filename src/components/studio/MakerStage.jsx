// The stage of the Model Maker: the piece that is being made, or a small demo
// while there is none. It needs Three.js, so the page fetches it last.

import MakerDemo from '../maker/MakerDemo.jsx'
import ModelStage from '../maker/ModelStage.jsx'
import useModel from '../maker/useModel.jsx'
import types from '../../maker/types.jsx'
import useMakerStore from '../../store/useMakerStore.jsx'
import useMyModelsStore from '../../store/useMyModelsStore.jsx'

const sentences = [
  'Emerald velvet chesterfield sofa with golden legs',
  'Round marble dining table with a golden base',
  'Rust velvet wingback chair with walnut legs',
  'White dressing table with round mirror and stool',
  'Sheesham bed with carved headboard and green bedding',
  'Walnut bookcase with doors, 7 feet tall',
]

const MakerStage = ({ onSay }) => {
  const piece = useMakerStore((state) => state.piece)
  const built = useMakerStore((state) => state.built)
  const choosePart = useMakerStore((state) => state.choosePart)
  // the buttons lie over the lower edge, and on a large screen My Models too
  const shelf = useMyModelsStore((state) => state.models.length > 0)
  const wide = window.matchMedia('(min-width: 1024px)').matches
  const { object, of, failed } = useModel(piece)

  if (!piece) return <MakerDemo sentences={sentences} onSay={onSay} className="absolute inset-0" />
  const nameOf = (part) => (piece.recipe ? types[piece.recipe.type].parts[part]?.label : 'Change colour')
  return (
    <>
      {object && <ModelStage object={object} size={of} onPick={choosePart} nameOf={nameOf} arriving={built} clear={wide && shelf ? 140 : 60} label={piece.name} className="absolute inset-0" />}
      {failed && <p className="absolute inset-x-6 top-1/2 -translate-y-1/2 text-center text-sm text-slate-300">The file of this model is not in this browser any more. Open the .glb file again.</p>}
    </>
  )
}

export default MakerStage
