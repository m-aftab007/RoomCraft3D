// The 3D model of a piece for the ModelStage, kept up to date while the
// piece is being changed. Made pieces are there at once; a model file has to
// be loaded first, until then the old model (or null) stays.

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
  const [loaded, setLoaded] = useState({ object: null, failed: false })

  useEffect(() => {
    if (!look?.model || recipeOf(look)) return
    let gone = false
    modelOf(look)
      .then((object) => (gone ? dispose(object) : setLoaded({ object, failed: false })))
      .catch(() => !gone && setLoaded({ object: null, failed: true }))
    return () => {
      gone = true
    }
  }, [look])

  return made ? { object: made, failed: false } : look?.model ? loaded : { object: null, failed: false }
}

export default useModel
