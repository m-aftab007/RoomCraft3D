// Which tool of the Studio a sentence is for:
//   designer   a room, or several pieces at once
//   models     one piece of furniture
//   images     whatever should be drawn
// about says what a picture of it would show, 'furniture' or 'room'.
//
// The planner reads the sentence, and it needs Three.js. So this file is only
// loaded with import(), when somebody begins to write.

import readRequest from '../../planner/readRequest.jsx'

const DRAW = /\b(draw|sketch|imagine)( me)?\b|\b(picture|photo|photograph|image|drawing|illustration|tasveer|tasvir)s? (of|for|where)\b/i
// "bathroom basin" and "living room sofa" are one piece and no room
const FOR_ROOM = /\b(bath|bed|living|drawing|dining|sitting|guest|kids) ?room (?!with|for|in|and|is|hai|mein|ka|ki|ke|of|\d)[a-z]/i

const toolFor = (text) => {
  const { kind, size, pieces, complete } = readRequest(text.replace(DRAW, ' '))
  const wanted = pieces.filter(({ not }) => !not)
  const one = wanted.length === 1 && FOR_ROOM.test(text)
  const room = Boolean((kind && !one) || complete || size || wanted.length > 1)
  return { tool: DRAW.test(text) ? 'images' : room ? 'designer' : 'models', about: room ? 'room' : 'furniture' }
}

export default toolFor
