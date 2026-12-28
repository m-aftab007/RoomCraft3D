// The words people use about a room itself. The words for furniture, colours
// and materials are in maker/words.jsx. English, and the Roman Urdu that is
// written in chats here.

const list = (text) => text.split(',').map((word) => word.trim())

// Longer names first: "kids bedroom" is not a bedroom
export const roomKinds = [
  ['kids', 'Kids room', list('kids bedroom, kids room, kid room, kids, children room, childrens room, child room, children bedroom, nursery, baby room, bachon ka kamra, bacho ka kamra, boys room, girls room, son room, daughter room')],
  ['studio', 'Studio', list('studio apartment, studio flat, studio, one room apartment, one room flat, bachelor flat, bachelor room, hostel room, hostel, flat, apartment')],
  ['drawing', 'Drawing room', list('drawing room, drawing, baithak, guest sitting room, formal sitting, formal lounge, reception')],
  ['dining', 'Dining room', list('dining room, dining hall, dinning room, dining area, dining space, khane ka kamra')],
  ['bathroom', 'Bathroom', list('bathroom, bath room, washroom, wash room, restroom, rest room, powder room, ghusal khana, ghusalkhana, toilet room')],
  ['kitchen', 'Kitchen', list('kitchen, bawarchi khana, bawarchikhana, pantry')],
  ['study', 'Study', list('study room, home office, office room, work room, workroom, reading room, library room, office, study')],
  ['bedroom', 'Bedroom', list('master bedroom, guest bedroom, guest room, bedroom, bed room, sleeping room, sone ka kamra, master room')],
  ['lounge', 'Living room', list('living room, tv lounge, tv room, family room, sitting room, livingroom, lounge, launge, lounch, launch, living area, living, hall, great room')],
]
export const roomName = (kind) => roomKinds.find(([id]) => id === kind)?.[1] || 'Room'

// Any word that means a room, also when the kind is not said
export const ROOM = /\b(room|rooms|kamra|kamre|kamray|space|area|place|floor plan|hall)\b/

// The walls, looking at the plan from above. Longer phrases first.
const LEFT = 'left|west|western|baen|bayen|bayin|baayen|ulte|ultay|ulti'
const RIGHT = 'right|east|eastern|daen|dayen|dayin|daayen|seedhe|seedhay|sidhe'
const BACK = 'back|top|north|northern|rear|upper|far|peeche|peechay|pichli|piche'
const FRONT = 'front|bottom|south|southern|lower|near|samne wali|aage|agay|samne ki'
export const wallWords = { left: LEFT, right: RIGHT, back: BACK, front: FRONT }
export const opposite = { left: 'right', right: 'left', back: 'front', front: 'back' }

export const DOOR = /\b(doors?|doorway|entrance|entry|darwaza|darwaze|darwazay|gate|exit)\b/
export const WINDOW = /\b(windows?|khirki|khirkiyan|khidki|khirkian|balcony|ventilator|glass wall)\b/

export const MIDDLE = /\b(middle|centre|center|centered|centred|central|darmiyan|beech|bich)\b/
export const CORNER = /\b(corners?|kona|kone|konay|koney)\b/
