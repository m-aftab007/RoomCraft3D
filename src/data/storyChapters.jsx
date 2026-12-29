// The chapters of the 3D story at the top of the landing page.
//
// The story is one long line from 0 to LAST, and scrolling moves along it.
// What the room does at which moment is in three/storyRoom.jsx; here are the
// words that go with it. at is the middle of a chapter, hold how long before
// and after it the words can be read. label is what the ruler says.

export const LAST = 5.5

// The pencil draws the plan between these two moments.
export const DRAWING = { from: 0.86, to: 1.22 }

// Much happens in the first part of the story: the room is taken apart, the
// camera flies up over it, the pencil draws, and the walls come up. So these
// parts get this many times the scrolling of the others. Otherwise the room
// flies apart at the first turn of the wheel and the pencil races over the paper.
const SLOW = [
  { from: 0, to: DRAWING.from, times: 2.4 },
  { ...DRAWING, times: 4.5 },
  { from: DRAWING.to, to: 2, times: 1.5 },
]

// The way that is scrolled, measured in chapters: how long it is, how far
// along it a moment is, and the other way round.
const within = (t, length) => Math.min(length, Math.max(0, t))
const sum = (list) => list.reduce((a, b) => a + b, 0)
const placeOf = (moment) => moment + sum(SLOW.map(({ from, to, times }) => within(moment - from, to - from) * (times - 1)))
export const slowStart = {
  length: placeOf(LAST),
  placeOf,
  momentAt: (place) => place - sum(SLOW.map(({ from, to, times }) => within(place - placeOf(from), (to - from) * times) * (1 - 1 / times))),
}
// for the pictures of the still version, where nothing moves
export const evenly = { length: LAST, placeOf: (moment) => moment, momentAt: (place) => place }

const chapters = [
  {
    at: 1,
    hold: 0.27,
    label: 'Draw',
    title: 'Draw your room',
    text: 'Put down walls, doors and windows, exact to the inch. The plan writes its own measurements.',
  },
  {
    at: 1.7,
    hold: 0.28,
    label: 'Build',
    title: 'It stands up in 3D',
    text: 'The lines you drew are the walls. There is no second program, and nothing to export first.',
  },
  {
    at: 2.5,
    hold: 0.37,
    label: 'Furnish',
    title: 'Bring in the furniture',
    text: 'Choose from more than 100 pieces, describe the one you have in mind, or turn a photo into a model.',
  },
  {
    at: 3.5,
    hold: 0.4,
    label: 'Restyle',
    title: 'Try another style',
    text: 'Walls, floor, wood and fabric all take another colour or material. Nothing has to move for it.',
  },
  {
    at: 5,
    hold: 0.62,
    label: 'Walk in',
    title: 'Then walk in',
    text: 'Go through the door and look around at eye level, before anything is bought or built.',
  },
]

export default chapters
