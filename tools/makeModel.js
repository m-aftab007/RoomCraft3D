// Makes 3D models without opening the app.
//
//   npm run make-model -- "blue velvet sofa 7 feet"
//   npm run make-model -- "round marble table with golden legs" "walnut bookshelf"
//   npm run make-model -- pieces.txt                    every line is a piece
//   npm run make-model -- chair.jpg "wooden chair"      in the colours of a photo
//   npm run make-model -- exact chair.jpg "wooden chair"
//
// Each one is written to the folder made-models as a .glb file, with a picture
// of it. Blender, the 3D viewer of Windows and the editor of the app (Import a
// model) can open them.
//
// Words are read by our own small program, so this needs no internet, no key
// and no AI. A photo stays on the computer too: the maker builds a piece of
// the same kind in its colours. "exact" asks for the real shape. Only then
// the furniture, cut out of the photo, is sent to a free public page on
// Hugging Face, which allows a few of them a day.
//
// buildModel.jsx does the work in a hidden browser.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, extname, relative, resolve } from 'node:path'
import openBrowser from './hiddenBrowser.js'

const FOLDER = 'made-models'
const photoTypes = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' }

const stop = (message) => {
  console.error(message)
  process.exit(1)
}

// npm runs this in the project's folder, but a file is named as seen from
// where the command was typed
const read = (name, how) => {
  const path = resolve(process.env.INIT_CWD || '.', name)
  if (!existsSync(path)) stop(`There is no file ${path}`)
  return readFileSync(path, how)
}

// What the command asks for, as a list of { text, photo }
const readJobs = (words) => {
  // words without quotes around them arrive one by one and belong together
  const parts = []
  for (const text of words) {
    const type = extname(text).toLowerCase()
    const kind = photoTypes[type] ? 'photo' : type === '.txt' ? 'list' : /\s/.test(text) ? 'sentence' : 'word'
    if (kind === 'word' && parts.at(-1)?.kind === 'word') parts.at(-1).text += ' ' + text
    else parts.push({ kind, text })
  }
  const jobs = []
  for (const { kind, text } of parts) {
    const last = jobs.at(-1)
    if (kind === 'photo') {
      const url = `data:${photoTypes[extname(text).toLowerCase()]};base64,${read(text, 'base64')}`
      jobs.push({ text: '', photo: { name: basename(text), url } })
    } else if (kind === 'list') jobs.push(...read(text, 'utf8').split(/\r?\n/).filter((line) => line.trim()).map((line) => ({ text: line })))
    else if (last?.photo && !last.text) last.text = text
    else jobs.push({ text })
  }
  return jobs
}

// "Blue velvet sofa" -> made-models/blue-velvet-sofa, with a number behind it
// if that one exists. A model made earlier is never written over.
const placeFor = (name) => {
  const plain = `${FOLDER}/${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`
  let place = plain
  for (let n = 2; existsSync(place + '.glb'); n++) place = `${plain}-${n}`
  return place
}
const save = (file, dataUrl) => {
  writeFileSync(file, Buffer.from(dataUrl.split(',')[1], 'base64'))
  console.log('  ' + relative('.', file))
}

const words = process.argv.slice(2)
const exact = words[0] === 'exact'
const jobs = readJobs(exact ? words.slice(1) : words)
if (!jobs.length) stop('Say what to make, for example:  npm run make-model -- "blue velvet sofa 7 feet"')
if (exact && jobs.some(({ photo }) => !photo)) stop('The exact shape needs a photo, for example:  npm run make-model -- exact chair.jpg "wooden chair"')
if (jobs.some(({ photo, text }) => photo && !text)) stop('Say what the photo shows as well, for example:  npm run make-model -- chair.jpg "wooden chair"')

if (exact) console.log('The exact shape comes from a free page on Hugging Face that uses Hunyuan3D by Tencent.\nThe licence of that model does not cover the EU, the UK and South Korea.')

const browser = await openBrowser()
try {
  mkdirSync(FOLDER, { recursive: true })
  for (const job of jobs) {
    if (exact) console.log(`\n${job.photo?.name || job.text}`)
    const made = await browser.run('buildModel', { ...job, exact })
    if (made.kinds) {
      console.log(`\n"${job.text}" does not say which piece of furniture it is. There are: ${made.kinds.join(', ')}.`)
      process.exitCode = 1
      continue
    }
    console.log(`\n${made.name}, ${made.size}`)
    if (made.understood.length) console.log('  understood: ' + made.understood.join(', '))
    if (made.unknown.length) console.log('  not understood: ' + made.unknown.join(', '))
    if (made.others.length) console.log(`  one piece at a time, so this is without the ${made.others.join(' and the ')}`)
    if (!made.plain) console.log('  The background of the photo is not plain. In the Model Maker of the app you can draw a box around the furniture.')
    const place = placeFor(made.name)
    save(place + '.glb', made.model)
    save(place + '.webp', made.picture)
  }
} catch (error) {
  console.error('\nThat did not work.', error.message)
  process.exitCode = 1
} finally {
  await browser.close()
}
