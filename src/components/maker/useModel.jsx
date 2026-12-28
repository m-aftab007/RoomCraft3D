// The 3D model of a piece for the ModelStage, kept up to date while the
// piece is being changed. Made pieces are there at once; a model file has to
// be loaded first, until then the old model (or null) stays.
//
// Returns { object, failed, of }: of is the piece the object belongs to, so
// its size is known while the next one is still on its way.

import { useEffect, useMemo, useState } from 'react'
import { modelOf, recipeOf } from '../../three/buildFurniture.jsx'
import dispose from '../../three/dispose.jsx'

const useModel = (piece) => {
  const { recipe, model, itemId, turn, colors, width, depth, height } = piece || {}
  // only what changes the look counts, not where the piece stands
  const look = useMemo(
    () => (width ? { recipe, model, itemId, turn, colors, width, depth, height } : null),
    [recipe, model, itemId, turn, colors, width, depth, height],
  )
  const made = useMemo(() => (look && (recipeOf(look) || !look.model) ? modelOf(look) : null), [look])
  const [loaded, setLoaded] = useState({ object: null, failed: false, of: null })

  // a slider makes many models a second, so the old ones are cleared away
  useEffect(() => () => made && dispose(made), [made])

  useEffect(() => {
    if (!look?.model || recipeOf(look)) return
    let gone = false
    modelOf(look)
      .then((object) => (gone ? dispose(object) : setLoaded({ object, failed: false, of: look })))
      .catch(() => !gone && setLoaded({ object: null, failed: true, of: look }))
    return () => {
      gone = true
    }
  }, [look])

  return made ? { object: made, failed: false, of: look } : look?.model ? loaded : { object: null, failed: false, of: null }
}

export default useModel
