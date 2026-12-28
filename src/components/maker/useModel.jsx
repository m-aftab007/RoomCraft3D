// The 3D model of a piece for the ModelStage, kept up to date while the
// piece is being changed.
//
// A made piece is there at once if the patterns on it have been painted
// before. New ones are painted in the background first, and a model file has
// to be loaded. Until then the old model (or null) stays.
//
// Returns { object, failed, of }: of is the piece the object belongs to, so
// its size is known while the next one is still on its way.

import { useEffect, useMemo, useState } from 'react'
import { modelOf, recipeOf } from '../../three/buildFurniture.jsx'
import dispose from '../../three/dispose.jsx'
import { isPiecePainted, paintPiece } from '../../three/paintRoom.jsx'

const nothing = { object: null, failed: false, of: null }

const isReady = (look) => (recipeOf(look) ? isPiecePainted(look) : !look.model)

const useModel = (piece) => {
  const { recipe, model, itemId, turn, colors, width, depth, height } = piece || {}
  // only what changes the look counts, not where the piece stands
  const look = useMemo(
    () => (width ? { recipe, model, itemId, turn, colors, width, depth, height } : null),
    [recipe, model, itemId, turn, colors, width, depth, height],
  )
  const made = useMemo(() => (look && isReady(look) ? modelOf(look) : null), [look])
  const [shown, setShown] = useState(nothing)
  if (made && shown.object !== made) setShown({ object: made, failed: false, of: look })
  if (!look && shown !== nothing) setShown(nothing)

  // what takes a moment
  useEffect(() => {
    if (!look || made) return
    const stop = new AbortController()
    const { signal } = stop
    const build = async () => {
      await paintPiece(look, signal)
      if (signal.aborted) return
      const object = await modelOf(look)
      if (signal.aborted) dispose(object)
      else setShown({ object, failed: false, of: look })
    }
    build().catch(() => signal.aborted || setShown({ object: null, failed: true, of: look }))
    return () => stop.abort()
  }, [look, made])

  // a slider makes many models a second, so the old ones are cleared away
  const { object } = shown
  useEffect(() => () => object && dispose(object), [object])

  return shown
}

export default useModel
