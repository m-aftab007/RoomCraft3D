// The scene for designers and retailers in the small editor window
// (EditorPreview.jsx): the room in 3D. The sofa gets one fabric after the
// other, and then the plan is shared as a link.
//
// The room is a picture for every fabric, made by the app itself
// (tools/makeLanding.jsx), so this scene does not need Three.js.

import { useCallback, useRef, useState } from 'react'
import { fabrics } from '../../data/previewRoom.jsx'
import Icon from '../Icon.jsx'
import { Pointer, SceneNote, ScenePanel } from './SceneParts.jsx'
import usePlay, { along, pointAt } from './usePlay.jsx'

const ROUND = 9 // seconds
// the seconds at which the next fabric and the share button are clicked
const CLICKS = [1.2, 2.7, 4.2]
const SHARED = 5.7

// The pointer's way, in parts of the window: over the swatches in the panel
// (see .scene-swatches), and up to the share button
const swatch = (i) => [0.776 + i * 0.054, 0.355]
const SHARE = [0.915, 0.1]
const PATH = [
  [0, 0.7, 1.05],
  [1, ...swatch(1)],
  [1.9, ...swatch(1)],
  [2.5, ...swatch(2)],
  [3.4, ...swatch(2)],
  [4, ...swatch(3)],
  [4.9, ...swatch(3)],
  [5.5, ...SHARE],
  [6.1, ...SHARE],
  [7, 0.6, 0.8],
]
const clicks = [...CLICKS, SHARED]

const FabricScene = ({ clock }) => {
  const pointer = useRef(null)
  const [step, setStep] = useState(0) // how many clicks there were

  const frame = useCallback((second, still) => {
    setStep(clicks.filter((at) => second >= at).length)
    const [x, y] = along(PATH, second)
    pointAt(pointer.current, x, y, { held: clicks.some((at) => Math.abs(second - at) < 0.1), hidden: still || second < 0.15 || second > 6.8 })
  }, [])
  usePlay(clock, ROUND, frame)

  const chosen = Math.min(step, CLICKS.length)
  const shared = step === clicks.length

  return (
    <>
      {fabrics.map(({ name }, i) => (
        <img key={name} src={`/landing/preview-${i + 1}.webp`} alt="" className="scene-photo" data-on={i === chosen} />
      ))}
      <ScenePanel title="Fabric" side="right">
        <span className="scene-swatches">
          {fabrics.map(({ name, body }, i) => (
            <span key={name} style={{ '--cloth': body.color }} data-on={i === chosen} />
          ))}
        </span>
        <span className="scene-name">{fabrics[chosen].name}</span>
      </ScenePanel>
      <span className="scene-share" data-on={shared}>
        <Icon name="share" className="h-[1.1em] w-[1.1em]" />
        Share
      </span>
      <SceneNote note={shared ? { text: 'Link copied', done: true } : null} />
      <Pointer ref={pointer} />
    </>
  )
}

export default FabricScene
