// The side of the Model Maker with every choice for the piece on the stage:
// size, shape, material and colour. Needs Three.js for the colours of model
// files, so it is fetched when there is a piece.

import PieceControls from '../maker/PieceControls.jsx'
import useParts from '../maker/useParts.jsx'
import useMakerStore from '../../store/useMakerStore.jsx'

const MakerPanel = () => {
  const { piece, part, change, choosePart } = useMakerStore()
  const parts = useParts(piece.recipe ? null : piece.model)
  return (
    <div className="thin-scroll min-h-0 flex-1 overflow-y-auto">
      <PieceControls piece={piece} parts={parts} onChange={change} part={part} onPart={choosePart} />
    </div>
  )
}

export default MakerPanel
