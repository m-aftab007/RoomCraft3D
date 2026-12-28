// The parts of a model file that can get another colour, the biggest first:
// [{ key, color }]. Empty for a made piece, whose parts are in its recipe.

import { useEffect, useState } from 'react'
import loadModel from '../../three/loadModel.jsx'
import { partsOf } from '../../three/recolour.jsx'

const MOST = 6 // more than this is a list nobody reads

const useParts = (model) => {
  const [found, setFound] = useState({ model: null, parts: [] })
  useEffect(() => {
    if (!model) return
    let gone = false
    loadModel(model)
      .then((template) => !gone && setFound({ model, parts: partsOf(template).slice(0, MOST) }))
      .catch(() => {})
    return () => {
      gone = true
    }
  }, [model])
  return found.model === model ? found.parts : []
}

export default useParts
