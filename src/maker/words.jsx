// The words the maker understands: English, Roman Urdu and some Urdu.
//
// Each line is one meaning and all the ways to say it, separated by commas.
// Small spelling mistakes do not need their own entry, the reader forgives
// those (see readWords.jsx).

// ---------- kinds of furniture ----------

const typeWords = {
  sofa: 'sofa, couch, settee, loveseat, love seat, sofa set, chesterfield, sectional, corner sofa, l shaped sofa, l shape sofa, l sofa, cloud sofa, lounger, سوفہ, صوفہ',
  armchair: 'armchair, arm chair, single sofa, one seater, 1 seater, one seater sofa, 1 seater sofa, sofa chair, accent chair, easy chair',
  tub: 'tub chair, barrel chair, bucket chair, round chair, swivel chair',
  wingback: 'wingback, wing chair, wingback chair, wing back chair, wing back, reading chair, high back chair, fireside chair',
  lounge: 'lounge chair, wooden armchair, wooden arm chair, wood armchair, wood arm chair, veranda chair, garden chair, relax chair, aaram kursi, aram kursi, aram dah kursi',
  chair: 'chair, dining chair, kursi, kursiyan, kitchen chair, side chair, کرسی',
  rocking: 'rocking chair, rocker, jhoola kursi, jhulne wali kursi, grandmother chair',
  office: 'office chair, computer chair, gaming chair, desk chair, study chair, revolving chair, boss chair, executive chair',
  stool: 'stool, bar stool, barstool, counter stool, kitchen stool, high stool, mora, istool, اسٹول',
  pouf: 'pouf, pouffe, poof, ottoman, footstool, foot stool, foot rest, footrest, puff, hassock',
  bench: 'bench, settle, entry bench, bed bench, dining bench',
  bed: 'bed, double bed, single bed, king bed, queen bed, king size bed, queen size bed, king size, queen size, bistar, palang, bedstead, masehri, بستر, پلنگ, بیڈ',
  bunk: 'bunk bed, bunkbed, bunk, double decker bed, bacho ka bed, kids bed, double story bed',
  charpai: 'charpai, charpoy, charpaai, manji, manja, khat, khaat, چارپائی',
  table: 'table, dining table, mez, maiz, khane ki mez, kitchen table, dinner table, میز',
  coffee: 'coffee table, centre table, center table, central table, tea table, chai ki mez, low table, cocktail table',
  side: 'side table, end table, corner table, lamp table, chhoti mez, sofa side table, stool table',
  console: 'console, console table, hall table, entry table, hallway table, sofa table',
  desk: 'desk, corner desk, l desk, l shaped desk, study table, computer table, writing table, work table, office table, study desk, office desk, computer desk, writing desk, workstation, laptop table, parhai ki mez',
  wardrobe: 'wardrobe, almari, almirah, closet, cupboard, armoire, kapron ki almari, clothes cabinet, walk in closet, الماری',
  cabinet: 'cabinet, sideboard, side board, buffet, credenza, console cabinet, storage cabinet, crockery unit, kitchen cabinet, shoe cabinet, shoe rack, dresser cabinet',
  drawers: 'chest of drawers, dresser, drawer unit, chest, tallboy, daraz wali almari, drawer cabinet',
  dressing: 'dressing table, dressing, dressing unit, vanity table, vanity desk, make up table, makeup table, make up vanity, makeup vanity, singhar mez, sanghar mez, singhar table, ڈریسنگ ٹیبل',
  shelf: 'bookshelf, book shelf, bookcase, book case, shelf, shelves, shelving, library, shelf unit, kitabon ki almari, book rack',
  showcase: 'showcase, show case, display cabinet, glass cabinet, crockery cabinet, china cabinet, vitrine, shokes, shocase, display unit',
  tvunit: 'tv unit, tv stand, tv cabinet, tv table, tv console, media unit, media console, tv rack, led rack, led unit, tv trolley, tv lounge unit, entertainment unit',
  bedside: 'bedside table, bedside, bed side table, night stand, nightstand, night table, bed side, bedside cabinet, bed table',
  rack: 'rack, open rack, metal rack, steel rack, storage rack, open shelf, open shelves, etagere, plant stand',
  floorlamp: 'floor lamp, standing lamp, tall lamp, lamp stand, khara lamp, tripod lamp, arc lamp, reading lamp, floor light, standing light',
  tablelamp: 'table lamp, bedside lamp, desk lamp, small lamp, lamp, night lamp, لیمپ',
  pendant: 'pendant, pendant lamp, pendant light, hanging lamp, hanging light, chandelier, jhoomar, fanoos, light, latakti light',
  ceilinglight: 'ceiling light, ceiling lamp, led ceiling light, led panel, panel light, led panel light, surface light, round light, square light, smd light, smd, downlight, down light, spot light, spotlight, ring light, chat ki light, chat wali light, chhat ki light, چھت کی لائٹ',
  tubelight: 'tube light, tubelight, tube, led tube, tube rod, led batten, batten, batten light, tubelight rod, ٹیوب لائٹ',
  walllight: 'wall light, wall lamp, wall lights, sconce, bulb, bulb holder, light bulb, led bulb, holder, deewar ki light, deewar wali light, بلب',
  switchboard: 'switchboard, switch board, small switchboard, small switch board, small board, large switchboard, large switch board, big switchboard, big switch board, electric switchboard, switch, light switch, switches, electric board, electrical board, electricity board, bijli ka board, bijli board, board, socket, plug, power socket, power plug, plug socket, power point, wall socket, breaker, breakers, breaker box, db box, distribution board, button board, سوئچ بورڈ, بجلی کا بورڈ',
  fan: 'ceiling fan, fan, pankha, chat ka pankha, پنکھا',
  rug: 'rug, carpet, qaleen, kaleen, ghaleecha, galeecha, mat, floor mat, dari, daree, قالین',
  mirror: 'mirror, aaina, aina, ayina, sheesha wala, standing mirror, wall mirror, floor mirror, dressing mirror, آئینہ',
  curtain: 'curtain, curtains, drapes, drape, blinds, parda, parday, parde, پردہ, پردے',
  tv: 'tv, television, led tv, smart tv, wall tv, led, lcd, flat screen, ٹی وی',
  picture: 'picture, painting, wall art, art, frame, photo frame, picture frame, poster, tasveer, artwork, canvas, تصویر',
  clock: 'clock, wall clock, ghari, gharhi, گھڑی',
  ac: 'ac, air conditioner, split ac, aircon, air con, inverter ac, اے سی',
  plant: 'plant, small plant, pot plant, potted plant, indoor plant, house plant, palm, areca palm, monstera, snake plant, fiddle leaf, fiddle leaf fig, rubber plant, paudha, poda, tree, gamla, گملا, پودا',
  vase: 'vase, flower vase, guldan, guldaan, flowers, flower pot, گلدان',
  basket: 'basket, laundry basket, tokri, storage basket',
  fridge: 'fridge, refrigerator, freezer, farij, فریج',
  stove: 'stove, cooker, oven, cooking range, chulha, choolha, hob, burner, gas stove, چولہا',
  counter: 'kitchen counter, counter, kitchen unit, kitchen island, island, worktop, sink unit, kitchen sink, sink, kitchen shelf',
  washer: 'washing machine, washer, kapray dhone ki machine, laundry machine, dryer',
  toilet: 'toilet, commode, wc, kamod, toilet seat, english seat',
  basin: 'basin, washbasin, wash basin, hand basin, bathroom sink, vanity',
  bathtub: 'bathtub, bath tub, bath, tub',
  shower: 'shower, shower cabin, shower cubicle, shower cabinet, shower box',
}

// ---------- colours ----------
// Chosen to look good as cloth and paint, not as pure screen colours.

const colorWords = {
  '#f1efe9': 'white, safed, sufaid, safaid, sufed, chitta, سفید',
  '#ece4d3': 'ivory, off white, offwhite, pearl, eggshell',
  '#e9dcc0': 'cream, malai, vanilla',
  '#d3bf9f': 'beige, badami, almond, skin, fawn, oatmeal, biscuit, بادامی',
  '#e3d0ab': 'champagne',
  '#c9b48c': 'sand, khaki, wheat, straw',
  '#a3917e': 'taupe, greige, mushroom',
  '#b5834f': 'tan, camel, caramel, honey, toffee',
  '#8c4f2c': 'cognac, whisky, whiskey, tobacco, chestnut, saddle, saddle brown',
  '#7a4f33': 'brown, bhoora, bhura, bhoori, bhuri, browne, بھورا',
  '#4b2f22': 'chocolate, dark brown, espresso, coffee brown, coffee colour, mocha, kathai',
  '#a64f2c': 'rust, copper brown, burnt orange, cinnamon',
  '#b8603f': 'terracotta, terra cotta, brick, clay',
  '#d0702c': 'orange, narangi, malta, santari, نارنجی',
  '#e5a98a': 'peach, apricot, salmon, aaru',
  '#d86a57': 'coral',
  '#a8282b': 'red, laal, lal, surkh, crimson, scarlet, لال, سرخ',
  '#6a1f2a': 'maroon, burgundy, wine, dark red, oxblood, mehroon, میرون',
  '#d58fa1': 'pink, gulabi, rose, گلابی',
  '#dfb3a9': 'blush, dusty pink, light pink, dusty rose, nude',
  '#5e3f7d': 'purple, violet, jamni, jamuni, baingani, جامنی',
  '#a99bc4': 'lavender, lilac, mauve, light purple',
  '#5c2f4c': 'plum, aubergine, eggplant',
  '#2f5f9e': 'blue, neela, neeli, nila, nili, neelay, نیلا, نیلی',
  '#1f2f4d': 'navy, navy blue, dark blue, midnight blue, midnight',
  '#27489b': 'royal blue, cobalt, electric blue',
  '#86aecb': 'sky blue, light blue, aasmani, asmani, baby blue, powder blue, آسمانی',
  '#1f6b6e': 'teal, peacock, petrol, petrol blue',
  '#3aa6a0': 'turquoise, firozi, feroza, aqua, cyan, فیروزی',
  '#3f7a4f': 'green, hara, hari, sabz, haray, ہرا, سبز',
  '#0f6b50': 'emerald, emerald green, zamurd',
  '#214a38': 'dark green, bottle green, forest green, forest, hunter green, racing green',
  '#6c7040': 'olive, olive green, army green, mehndi, henna',
  '#9aad92': 'sage, sage green, light green, eucalyptus, pista, pistachio',
  '#a9d1bb': 'mint, mint green, sea green',
  '#dcb13c': 'yellow, peela, peeli, pila, pili, zard, lemon, پیلا',
  '#c8922f': 'mustard, mustard yellow, ochre, haldi, turmeric',
  '#8c8f91': 'grey, gray, sarmai, surmai, slate, ash grey, گرے',
  '#bfc1c0': 'light grey, light gray, dove grey, pale grey',
  '#44484b': 'dark grey, dark gray, charcoal, graphite, anthracite',
  '#1f2022': 'black, kala, kaala, kali, kaali, siyah, jet black, کالا, سیاہ',
}

// words that are a colour on cloth but a metal on legs and handles
const metalColors = {
  gold: { words: 'gold, golden, sunehra, sunehri, sunehray, سنہری', color: '#c39a45', metal: '#d6a85a' },
  silver: { words: 'silver, chandi, چاندی', color: '#b9bdc0', metal: '#d5d8da' },
  copper: { words: 'copper, tanba, rose gold', color: '#b9714c', metal: '#d08a62' },
  bronze: { words: 'bronze, kaansi', color: '#7c5c3c', metal: '#7c5c3c' },
}

// ---------- materials ----------

const materialWords = {
  linen: 'linen, fabric, cloth, kapra, kapray, kapde, kapre, textile, upholstered, upholstery, canvas cloth, کپڑا',
  velvet: 'velvet, makhmal, makhmali, suede, velour, مخمل',
  boucle: 'boucle, bouclé, teddy, wool, woolen, woollen, sherpa, ooni, knitted, fluffy',
  cotton: 'cotton, suti, soti',
  leather: 'leather, chamra, chamray, chamre, rexine, rexin, leatherette, leathr, faux leather, چمڑا',
  wood: 'wood, wooden, lakri, lakdi, lakree, timber, solid wood, لکڑی',
  paint: 'painted, lacquered, mdf, laminate, matt, matte',
  gloss: 'glossy, gloss, high gloss, shiny, polished, chamakdar',
  cane: 'cane, rattan, webbing, bent, baint, bet, jaali, jali, بید',
  wicker: 'wicker, seagrass',
  marble: 'marble, sangemarmar, sang e marmar, marmar, سنگ مرمر',
  stone: 'stone, granite, pathar, concrete, cement, travertine, terrazzo, پتھر',
  ceramic: 'ceramic, porcelain, clay pot',
  plastic: 'plastic, plastik',
  metal: 'brass, peetal, pital, پیتل',
  iron: 'metal, iron, loha, lohay, lohe, wrought iron, black metal, powder coated, لوہا',
  steel: 'steel, stainless steel, aluminium, aluminum, inox',
  chrome: 'chrome, chromed',
  glass: 'glass, sheesha, shisha, shishay, sheeshay, kaanch, شیشہ',
}

// kinds of wood, each with its own colour
const woodWords = {
  '#d2ab7c': 'oak, light wood, natural wood, natural, balut',
  '#e0c8a2': 'ash, birch, maple, white oak, pale wood, scandinavian wood',
  '#d9b07c': 'pine, deodar, diyar, partal, kail',
  '#d0a765': 'bamboo, baans',
  '#8a5f41': 'walnut, akhrot, akhrot ki lakri',
  '#b17a48': 'teak, sagwan, saghwan',
  '#8c5434': 'sheesham, shisham, rosewood, tali, tahli',
  '#7c3f2b': 'mahogany, cherry, cherry wood, red wood',
  '#4a362b': 'wenge, ebony, dark wood, dark walnut, black walnut, abnoos',
  '#33281f': 'black oak, black wood, black ash, ebonised, ebonized',
}

// ---------- parts ----------

const partWords = {
  legs: 'legs, leg, feet, foot, paaye, paye, paey, taangen, tangen, tang, taang, پائے',
  base: 'base, stand, frame legs, pedestal base, bottom',
  frame: 'frame, structure, framing, body frame, dhancha',
  body: 'body, cover, upholstery cover',
  seat: 'seat, seats, sitting, gaddi, cushion seat',
  back: 'back, backrest, back rest, pusht, tek',
  pillows: 'pillows, pillow, cushions, cushion, takiya, takiye, throw pillows, throw pillow, gao takiya, تکیہ',
  head: 'headboard, head board, sirhana, head',
  top: 'top, tabletop, table top, surface, upar',
  fronts: 'doors, door, fronts, front, darwaza, darwaze, darwazay, drawers front, دروازہ',
  handles: 'handles, handle, knobs, pulls, tap, taps, faucet, hardware',
  shade: 'shade, lampshade, lamp shade',
  pot: 'pot, planter, gamle ka rang',
  leaves: 'leaves, leaf, patte',
  cover: 'duvet, quilt, blanket, comforter, bedding, razai, rizai, kambal, bedcover, bed cover, bedspread, رضائی',
  sheet: 'sheet, sheets, bedsheet, bed sheet, mattress, chadar, chaadar, gadda, weave, niwar, چادر',
  throw: 'throw, runner, bed runner, throw blanket, pattern, design',
  cloth: 'curtain cloth',
  rod: 'rod, rail, curtain rod',
  fringe: 'fringe, tassels, tassel, jhalar',
  blades: 'blades, blade, wings, par',
  steel: 'oven front, front panel',
}

// ---------- design choices: option=value ----------

const optionWords = {
  'arms=none': 'armless, no arms, without arms, bina bazu',
  'arms=rolled': 'rolled arms, scroll arms, classic arms, chesterfield',
  'arms=round': 'round arms, rounded arms, curved arms, soft arms, cloud, puffy',
  'arms=track': 'square arms, straight arms, track arms',
  'arms=slim': 'slim arms, thin arms, narrow arms',
  'arms=yes': 'with arms, arm rests, armrests, with armrests, bazu wali, bazu',
  'back=tufted': 'tufted, buttoned, button tufted, buttons, deep button, quilted, button, chesterfield',
  'back=tight': 'tight back, smooth back',
  'back=cushions': 'loose cushions, back cushions',
  'back=slats': 'slat back, slatted back, slats',
  'back=ladder': 'ladder back, ladder',
  'back=spindle': 'spindle, spindles, windsor',
  'back=cross': 'cross back, crossback, x back, bistro',
  'chaise=left': 'left chaise, chaise left, left corner, left l shape, l shape left',
  'chaise=right': 'chaise, l shaped, l shape, corner, sectional, right chaise, chaise right, corner sofa, l shaped sofa, l sofa, l type',
  'legs=hairpin': 'hairpin, hairpin legs, hair pin',
  'legs=fancy': 'turned legs, carved legs, fancy legs, classic legs, kharad wali',
  'legs=block': 'square legs, block legs, thick legs, chunky legs',
  'legs=tapered': 'tapered legs, slim legs, angled legs, splayed legs',
  'legs=curved': 'curved legs, cabriole legs, sabre legs',
  'legs=none': 'no legs, without legs, legless, hidden legs, on the floor',
  'legs=plinth': 'plinth',
  'front=shaker': 'shaker, framed doors, panelled, paneled, panel doors, classic doors',
  'front=fluted': 'fluted, ribbed, grooved, reeded, slatted doors, fluted doors, lines',
  'front=louvre': 'louvre, louver, louvered, louvred, shutter, shutters',
  'front=cane': 'cane doors, cane door, jaali doors, rattan doors, rattan door',
  'front=glass': 'glass doors, glass door, sheeshay ke darwaze, sheeshe wale darwaze',
  'handles=none': 'handleless, no handles, without handles, push to open',
  'handles=knob': 'knob, knobs, round handles, round knobs',
  'handles=cup': 'cup handles, cup pulls, shell handles',
  'handles=long': 'edge handles, long handles, profile handles',
  'handles=bar': 'bar handles, bar pulls',
  'mirror=yes': 'with mirror, mirror, sheesha, mirror door, mirrored, sheeshay wali, sheeshe wali, aine wali, mirror doors',
  'stool=yes': 'with stool, with a stool, and stool, and a stool',
  'stool=no': 'no stool, without stool, without a stool',
  'style=spot': 'spot light, spotlight, downlight, down light, spot, smd light, smd',
  'style=square': 'square light, square, chokor, chakor, led panel, panel light, led panel light',
  'style=ring': 'ring light, ring, halo, hoop',
  'style=batten': 'led batten, batten, batten light',
  'style=tube': 'round tube, old tube, tube rod, tubelight rod',
  'style=bulb': 'bulb, bulb holder, light bulb, led bulb, holder, بلب',
  'style=updown': 'up and down, up down, updown',
  'layout=small': 'small board, small switchboard, small switch board, with usb, usb',
  'layout=light': 'light switch, two switches, 2 switches',
  'layout=power': 'socket, plug, power socket, power plug, plug socket, power point, wall socket, ac socket',
  'layout=breakers': 'breaker, breakers, breaker box, db box, distribution board, mcb',
  'layout=wide': 'large switchboard, large switch board, big switchboard, big switch board, fan regulator, regulator, dimmer',
  'lights=yes': 'with lights, with light, lights, with bulbs, bulbs, light bulbs, hollywood, led lights, led mirror, roshni wali',
  'lights=no': 'no lights, without lights, no bulbs',
  'style=slim': 'slim, minimal, minimalist',
  'style=chest': 'all drawers, full drawers, chest style',
  'cornice=yes': 'crown, cornice, classic top, victorian',
  'shape=round': 'round, circular, circle, gol, round shape, گول',
  'shape=oval': 'oval, elliptical, ellipse, baizvi',
  'shape=rect': 'rectangular, rectangle, straight, square, chokor, chakor, square shape',
  'shape=soft': 'soft corners, rounded corners, curved corners, pill shape, pill shaped',
  'shape=arch': 'arch, arched, arch shape, mehrab, mehrabi',
  'shape=triple': 'three mirrors, 3 mirrors, triple mirror, folding mirror, folding mirrors, three part, tri fold, trifold',
  'base=pedestal': 'pedestal, tulip, one leg, single leg, trumpet',
  'base=trestle': 'trestle, farmhouse, farm house, a frame',
  'base=cross': 'x legs, cross legs, crossed legs, x base, crossed',
  'base=frame': 'steel frame, metal frame, u legs, loop legs, sled',
  'base=drum': 'drum, fluted base, column base, cylinder, fluted drum',
  'base=panel': 'side panels, panel legs',
  'base=legs': 'four legs, 4 legs, char paaye',
  'shelf=yes': 'with shelf, with a shelf, lower shelf, with storage, two tier',
  'head=channels': 'channel, channels, channelled, channeled, channel tufted, vertical lines, vertical channel, line wala',
  'head=tufted': 'tufted headboard, buttoned headboard',
  'head=panel': 'padded headboard, padded, soft headboard, upholstered headboard',
  'head=carved': 'carved, bridal, shaadi, shadi, wedding, dulhan, royal, traditional, classic, chinioti, victorian bed',
  'head=slats': 'slatted headboard, slat headboard, slatted',
  'head=cane': 'cane headboard, rattan headboard, jaali headboard',
  'head=wood': 'wooden headboard, wood headboard, plain headboard',
  'head=none': 'no headboard, without headboard, divan',
  'throw=no': 'no throw, without throw, plain bedding',
  'monitor=yes': 'computer, monitor, pc, laptop, with computer, with monitor, with screen, with pc, with laptop, computer wali',
  'corner=yes': 'corner desk, l desk, l shaped desk',
  'filled=no': 'empty, khali',
  'style=tripod': 'tripod, tripod lamp, three legs, 3 legs, teen taang',
  'style=arc': 'arc, arched lamp, curved lamp, arc lamp, bent lamp',
  'style=globe': 'globe, ball, sphere',
  'style=cage': 'cage, wire, industrial light',
  'style=dome': 'dome, bowl light',
  'style=column': 'column lamp, stick lamp',
  'style=monstera': 'monstera, swiss cheese',
  'style=palm': 'palm, areca, khajoor',
  'style=snake': 'snake, snake plant, sansevieria',
  'style=fig': 'fig, fiddle, fiddle leaf, rubber plant, ficus',
  'style=double': 'double door, side by side, two door, 2 door, french door',
  'pattern=persian': 'persian, irani, iranian, oriental, turkish, afghan, bokhara, turkmen',
  'pattern=stripes': 'striped, stripes, stripe, dhari, dhari dar, lined',
  'pattern=checker': 'checkered, checked, chequered, check, checkerboard, khane',
  'pattern=diamonds': 'moroccan, diamond, diamonds, berber, beni',
  'pattern=kilim': 'kilim, zigzag, zig zag, aztec, tribal',
  'pattern=jute': 'jute, sisal, pat san',
  'pattern=shaggy': 'shaggy, shag, fur, furry',
  'pattern=border': 'border, bordered, kinara',
  'pattern=plain': 'plain, simple, solid, saada, sada',
  'fringe=no': 'no fringe, without fringe',
  'standing=no': 'wall mounted, on the wall, on wall, hanging, wall hung, deewar par, mounted, wall mirror, hanging mirror, wall tv',
  'standing=yes': 'standing, leaning, full length, floor standing, standing mirror, floor mirror',
  'open=no': 'closed, band',
  'art=shapes': 'abstract, modern art, shapes',
  'art=hills': 'landscape, mountain, mountains, hills, pahar, scenery',
  'sink=yes': 'with sink, sink unit, kitchen sink, sink',
  'stand=cabinet': 'with cabinet, vanity, cabinet wala',
}

// ---------- words that count something ----------

const countWords = {
  seats: 'seater, seaters, seat, seats, person, people, persons, log, logon, afraad, bande, chairs, place, places',
  doors: 'door, doors, darwaza, darwaze, darwazay, darwazon, pat',
  drawers: 'drawer, drawers, daraz, darazain, darazen, daraaz',
  shelves: 'shelf, shelves, khana, khane, khanay, tier, tiers, levels',
  pillows: 'pillow, pillows, cushion, cushions, takiya, takiye',
}

const numberWords = {
  0: 'no, zero, without, bina, baghair, remove, hatao, hata',
  1: 'one, single, aik, ek',
  2: 'two, double, do, pair, couple',
  3: 'three, triple, teen, tin',
  4: 'four, char, chaar',
  5: 'five, paanch, panch',
  6: 'six, chay, chhe, chhay',
  7: 'seven, saat',
  8: 'eight, aath, ath',
  10: 'ten, das',
}

// ---------- size words: how much larger than normal, per side ----------

const sizeWords = [
  ['big, large, bara, bari, baray, huge, spacious, oversized, barra', { width: 1.2, depth: 1.12, height: 1.05 }],
  ['small, little, chota, choti, chhota, chhoti, compact, mini, tiny, kids, baby', { width: 0.78, depth: 0.85, height: 0.92 }],
  ['long, wide, lamba, lambi, broad, chaura, chauri, chora, chori, longer, wider', { width: 1.25 }],
  ['short, narrow, slim, tang, shorter, narrower, patla, patli', { width: 0.8 }],
  ['tall, high, uncha, unchi, ooncha, oonchi, taller, higher, ooncha', { height: 1.18 }],
  ['low, neecha, neechi, lower, nichla', { height: 0.84 }],
  ['deep, deeper, gehra, gehri', { depth: 1.18 }],
  ['shallow, thin, thinner', { depth: 0.84 }],
  ['bigger, larger, increase', { width: 1.15, depth: 1.1, height: 1.06 }],
  ['smaller, reduce, decrease', { width: 0.87, depth: 0.9, height: 0.94 }],
]

// ---------- styles: a whole set of choices in one word ----------

const styleWords = [
  ['modern, contemporary, new style, naya', { options: { legs: 'metal' } }],
  ['minimal, minimalist, japandi, scandinavian, scandi, nordic', { options: { legs: 'tapered', arms: 'slim' }, wood: '#d2ab7c' }],
  ['industrial', { options: { base: 'frame', legs: 'metal' }, legs: { material: 'iron', color: '#26272a' } }],
  ['luxury, luxurious, premium, expensive, shahana', { options: { back: 'tufted', head: 'channels', legs: 'metal' }, legs: { material: 'metal', color: '#d6a85a' }, cloth: 'velvet' }],
  ['vintage, antique, old, purana, retro, mid century', { options: { legs: 'tapered' }, wood: '#8a5f41' }],
]

// ---------- names that also say something about the size, in metres ----------

export const phraseSizes = {
  'bar stool': { height: 0.76 }, barstool: { height: 0.76 }, 'high stool': { height: 0.76 }, 'counter stool': { height: 0.66 },
  'crockery unit': { height: 1.9, width: 1.1 }, 'crockery cabinet': { height: 1.95 }, 'storage cabinet': { height: 1.6, width: 0.9 },
  'shoe rack': { height: 1.0, width: 0.8, depth: 0.34 }, 'shoe cabinet': { height: 1.05, width: 0.8, depth: 0.34 },
  'tall lamp': { height: 1.75 }, 'arc lamp': { width: 1.3, height: 1.95 }, 'kitchen island': { width: 1.8, depth: 0.9 }, island: { width: 1.8, depth: 0.9 },
  'plant stand': { width: 0.6, height: 1.0 }, 'small plant': { width: 0.24, depth: 0.24, height: 0.36 }, tree: { height: 2.0, width: 0.9, depth: 0.9 },
  'high back chair': { height: 1.16 }, chandelier: { width: 0.7, depth: 0.7 }, 'hall table': { width: 1.1 },
}

// ---------- words with no meaning for the model ----------

const filler =
  'a, an, the, and, or, of, in, on, at, to, for, from, by, is, are, it, its, this, that, these, my, me, i, we, our, you, your, with, wala, wali, walay, wale, ' +
  'mera, meri, mere, meray, hamara, hamari, hamare, apna, apni, apne, wall, walls, window, near, ' +
  'really, comfortable, cozy, cosy, perfect, kuch, sa, si, acha, achi, khubsurat, liye, ka, ki, ke, kay, ko, se, say, mein, mai, main, mujhe, mujhay, aur, hai, hain, ho, chahiye, chahye, banao, bana, banado, dena, do na, karo, kardo, kar, ' +
  'make, create, generate, build, design, draw, give, show, want, need, please, plz, can, could, would, should, like, very, nice, beautiful, good, cute, ' +
  'pretty, lovely, best, some, set, piece, model, 3d, furniture, item, room, living, bedroom, drawing, lounge room, colour, color, coloured, colored, rang, ' +
  'change, set, use, add, have, has, style, type, look, looking, looks, made, only, just, but, not, too, also, as, be, more, bit, little bit, thora, zyada, ' +
  'size, sized, about, around, approx, potted, x, feet, foot, ft, inch, inches, instead, same, new, house, home, ghar, kamra, kamre, seating, sitting room, table wali'

const split = (list) => list.split(',').map((word) => word.trim()).filter(Boolean)

// One dictionary: phrase -> list of meanings. A word can mean several things
// ("cushions" is a part and something to count); the reader picks the one
// that fits.
const dictionary = new Map()
const learn = (list, meaning) => {
  for (const phrase of split(list)) {
    if (!dictionary.has(phrase)) dictionary.set(phrase, [])
    dictionary.get(phrase).push(meaning)
  }
}
for (const [type, list] of Object.entries(typeWords)) learn(list, { type })
for (const [color, list] of Object.entries(colorWords)) learn(list, { color, name: split(list)[0] })
for (const [name, { words, color, metal }] of Object.entries(metalColors)) learn(words, { color, metal, name })
for (const [material, list] of Object.entries(materialWords)) learn(list, { material })
for (const [color, list] of Object.entries(woodWords)) learn(list, { material: 'wood', color, name: split(list)[0] })
for (const [part, list] of Object.entries(partWords)) learn(list, { part })
for (const [choice, list] of Object.entries(optionWords)) {
  const [option, value] = choice.split('=')
  learn(list, { option, value })
}
for (const [count, list] of Object.entries(countWords)) learn(list, { count })
for (const [number, list] of Object.entries(numberWords)) learn(list, { number: Number(number) })
for (const [list, scale] of sizeWords) learn(list, { scale })
for (const [list, style] of styleWords) learn(list, { style })
learn(filler, { filler: true })

// ---------- the other way around: what a colour is called ----------

const numbers = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const closest = (table, color) => {
  const [r, g, b] = numbers(color)
  const far = (hex) => {
    const [x, y, z] = numbers(hex)
    return (r - x) ** 2 * 0.9 + (g - y) ** 2 * 1.3 + (b - z) ** 2 * 0.8
  }
  const best = Object.keys(table).reduce((a, c) => (far(c) < far(a) ? c : a))
  return split(table[best])[0]
}
export const nameOfColor = (color) => closest(colorWords, color)
export const nameOfWood = (color) => closest(woodWords, color)

export default dictionary
