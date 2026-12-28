// The words the picture services get. They draw what is described, so the
// user's words are put into a sentence that asks for a useful picture: one
// piece of furniture on white, which can be cut out and turned into a model,
// or a room like in a magazine.

const MOST = 400 // letters the service accepts

const scenes = {
  furniture: (text) => `Studio product photograph of one piece of furniture: ${text}. Three-quarter view from slightly above, the whole piece with all its legs in the picture, centred with wide margins, soft even light, pure white seamless background. No people, no other objects, no text.`,
  room: (text) => `Photorealistic interior design photograph: ${text}. Natural proportions, realistic materials and light, eye level, no people, no text.`,
}
export const drawing = (text, mode) => scenes[mode](text)
export const changing = (text, mode) => `${text}. Keep everything else exactly as it is: ${mode === 'furniture' ? 'the same piece of furniture, its shape, proportions, materials and camera angle, on a pure white background' : 'the same room, camera angle, light and furniture'}.`

// The services know English only. "Safed almari with 4 darwaze" is read by
// the furniture reader of the Model Maker, which knows both, and its English
// name is put behind the words.
const URDU = /\b(almari|almirah|charpai|palang|bistar|kursi|kursiyan|mez|maiz|safed|safaid|kala|kali|lal|laal|neela|neeli|hara|hari|peela|peeli|bhoora|bhoori|lakri|lakdi|sheesha|shisha|parda|parde|takht|batti|darwaze|darwaza|daraz|khane|wala|wali|gol|chota|choti|bara|bari|ki|ka|ke)\b/i
export const inEnglish = async (text) => {
  if (!URDU.test(text)) return text
  // these need Three.js, so they are only fetched when they are wanted
  const [{ default: readWords }, { default: describe }] = await Promise.all([import('../maker/readWords.jsx'), import('../maker/describe.jsx')])
  const { recipe } = readWords(text)
  return recipe ? `${describe(recipe)}, ${text}`.slice(0, MOST) : text
}

// What a picture shows after it was changed, as one sentence that the
// furniture reader understands: "Dark green velvet sofa with oak legs". The
// Model Maker gets it when the picture is turned into a model.
export const afterChange = async (before, change) => {
  const [{ default: readWords }, { default: describe }, { default: types }, { completeRecipe }, { nameOfColor, nameOfWood }] = await Promise.all([
    import('../maker/readWords.jsx'),
    import('../maker/describe.jsx'),
    import('../maker/types.jsx'),
    import('../maker/recipe.jsx'),
    import('../maker/words.jsx'),
  ])
  const first = readWords(before)
  if (!first.recipe) return [before, change].filter(Boolean).join(', ').slice(0, MOST)
  const { recipe } = readWords(change, first)
  if (!recipe || JSON.stringify(recipe) === JSON.stringify(first.recipe)) return before
  const full = completeRecipe(recipe)
  const usual = completeRecipe({ type: full.type })
  const name = describe(recipe)
  const said = Object.keys(types[full.type].parts)
    .filter((part) => !types[full.type].parts[part].hidden && JSON.stringify(full.parts[part]) !== JSON.stringify(usual.parts[part]))
    .map((part) => {
      const { material, color } = full.parts[part]
      return [material === 'wood' ? nameOfWood(color) : material === 'metal' ? 'brass' : `${nameOfColor(color)} ${material === 'paint' ? '' : material}`.trim(), part]
    })
    .filter(([look]) => !name.toLowerCase().includes(look)) // the name has said it already
  return name + (said.length ? ` with ${said.map((words) => words.join(' ')).join(' and ')}` : '')
}

// What to say next about a picture
export const ideas = {
  furniture: ['In dark green velvet', 'With slim brass legs', 'In walnut wood', 'All in white', 'Seen from behind', 'Wider'],
  room: ['In the evening, with lamps on', 'With warmer colours', 'With more plants', 'In a lighter style', 'With a marble floor'],
}
