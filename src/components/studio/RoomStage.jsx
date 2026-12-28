// The 3D picture of the Room Designer: shows the design it is given and lets
// every change be seen (three/liveRoom.jsx does the work).
//
//   design    walls, openings, furniture and colours, as the editor has them
//   selected  the id of the piece with a box around it
//   onPick    called with the id of the piece that was clicked, or null
//
// Pages load it with lazy(), so their text is there before Three.js is.

import { useEffect, useRef } from 'react'
import createLiveRoom from '../../three/liveRoom.jsx'
import { paintHouse } from '../../three/paintRoom.jsx'

const RoomStage = ({ design, selected = null, onPick, className = '' }) => {
  const box = useRef(null)
  const live = useRef(null)
  // the newest function for the listener, which is only added once
  const pick = useRef(onPick)
  useEffect(() => {
    pick.current = onPick
  })

  useEffect(() => {
    live.current = createLiveRoom(box.current, { onPick: (id) => pick.current?.(id) })
    return () => {
      live.current.dispose()
      live.current = null
    }
  }, [])

  useEffect(() => {
    if (!design) return
    let gone = false
    paintHouse(design).then(() => !gone && live.current.show(design))
    return () => {
      gone = true
    }
  }, [design])

  useEffect(() => {
    live.current.select(selected)
  }, [selected])

  return <div ref={box} role="img" aria-label="The room in 3D. Drag to look around it." className={'cursor-grab overflow-hidden active:cursor-grabbing ' + className} />
}

export default RoomStage
