// Answers to the questions people ask most about arranging a room. Used when
// the AI cannot be reached, so the assistant always has something useful to
// say. The numbers are the usual ones of interior design.

import { list } from './explain.jsx'

const tips = [
  [/\brug|carpet|qaleen/, 'A rug should reach under at least the front legs of the sofa and stick out about 8 inches past each side of it. Under a bed, two thirds of the rug lie below the bed. Under a dining table it should be 2 feet larger than the table on every side, so a chair stays on it when pulled out.'],
  [/\btv|television|screen|led\b/, 'Sit about one and a half to two and a half times the screen width away: 6 to 9 feet for a 55 inch TV. Hang it so its middle is at eye height when you sit, about 3 feet 6 inches from the floor, and not opposite a window.'],
  [/\bcoffee table|centre table|center table/, 'Leave about 17 inches between the sofa and the coffee table. The table should be about two thirds as long as the sofa and as high as its seat, or a little lower.'],
  [/\bwalk|walkway|space between|gap|distance|clearance|passage/, 'Keep 3 feet free on the main way through a room and at least 2 feet 6 inches elsewhere. A wardrobe needs 3 feet in front to open, and a dining chair 2 feet behind it to be pulled out.'],
  [/\bsmall (room|bedroom|space)|bigger|spacious|look larger/, 'Light walls, one large rug instead of several small ones, furniture on legs and a mirror opposite or beside the window all make a small room look larger. Fewer, larger pieces look calmer than many small ones.'],
  [/\bcurtain|parda|window/, 'Hang curtains 4 to 6 inches above the window and let them reach the floor. Make the rod 8 inches wider than the window on each side, so the open curtains do not cover the glass.'],
  [/\blight|lamp|lighting|bulb/, 'Use three kinds of light: one for the whole room, a lamp to read or work by, and a small warm one for the evening. A lamp over a dining table hangs about 2 feet 6 inches above it.'],
  [/\bbed\b|mattress|sleep/, 'Put the head of the bed at a solid wall where you can see the door but are not in line with it, and keep 2 feet or more free on the sides you get in from.'],
  [/\bdesk|study|work/, 'A desk is best beside a window, so daylight comes from the side and does not shine on the screen. Leave 3 feet behind it for the chair.'],
  [/\bkitchen|cook|fridge|sink/, 'In a kitchen the way from fridge to sink to cooker should be short: 4 to 9 feet between each. Leave a worktop of at least 1 foot on both sides of the cooker.'],
  [/\bsofa|couch|seating/, 'Turn seats towards each other, not more than 8 feet apart, so people can talk without raising their voice. A sofa may stand free in the room if there are 3 feet behind it.'],
  [/\bdining|table\b/, 'Each person needs about 2 feet of table edge: a table of 5 feet by 3 feet seats six. Leave 3 feet between the table and the wall.'],
]

const matches = [
  [/\bbrown|tan|cognac|walnut/, ['cream', 'sage green', 'navy', 'mustard']],
  [/\bgreen|emerald|olive|sage/, ['cream', 'brass', 'walnut', 'blush']],
  [/\bblue|navy|teal/, ['white', 'light oak', 'mustard', 'terracotta']],
  [/\bgr[ea]y|charcoal/, ['white', 'black metal', 'walnut', 'one warm colour such as mustard or rust']],
  [/\bwhite|cream|beige|ivory/, ['oak', 'sage', 'terracotta', 'black for contrast']],
  [/\bred|maroon|burgundy/, ['cream', 'gold', 'dark wood', 'olive']],
  [/\bpink|blush|purple/, ['grey', 'white', 'brass', 'forest green']],
  [/\byellow|mustard|orange|rust|terracotta/, ['cream', 'navy', 'olive', 'walnut']],
  [/\bblack/, ['white', 'oak', 'brass', 'cognac leather']],
]

// Returns an answer, or null when no tip fits
const tipFor = (question) => {
  const text = question.toLowerCase()
  if (/\b(colou?rs?|match|matches|goes with|go with|combination|suit|rang)\b/.test(text)) {
    const colors = matches.find(([words]) => words.test(text))?.[1]
    if (colors) return `These go well with it: ${list(colors)}. A simple rule is 60, 30, 10: sixty percent of the room in a calm colour, thirty in a second one, and ten percent, like cushions and a vase, in a strong one.`
    return 'A simple rule is 60, 30, 10: sixty percent of the room in a calm colour (walls, large furniture), thirty in a second colour (rug, curtains, chairs) and ten in a strong one (cushions, a vase, a picture).'
  }
  return tips.find(([words]) => words.test(text))?.[1] || null
}

export default tipFor
