// Makes the pictures of the furniture catalogue, the floors and the landing page.
// Run it after adding or changing a catalogue item:   npm run thumbnails
// or for some of them only:                           npm run thumbnails -- tv vase
// or for the landing page, all or some:               npm run thumbnails -- landing story
//
// makeThumbnails.jsx draws them in a hidden browser, and this file writes
// them to public/.

import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import openBrowser from './hiddenBrowser.js'

const browser = await openBrowser()
try {
  const pictures = await browser.run('makeThumbnails', process.argv.slice(2))
  for (const [name, dataUrl] of Object.entries(pictures)) {
    const file = `public/${name}.webp`
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, Buffer.from(dataUrl.split(',')[1], 'base64'))
  }
  console.log(`Saved ${Object.keys(pictures).length} pictures to public/`)
} catch (error) {
  console.error('Could not make the pictures.', error.message)
  process.exitCode = 1
} finally {
  await browser.close()
}
