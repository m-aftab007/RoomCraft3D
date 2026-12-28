// Has patterns painted before they are needed, without holding up the page.
//
// A pattern has up to a million pixels, worked out one after the other. On
// the page's own thread nothing else could happen meanwhile: no scrolling, no
// typing. So whoever is about to build something in 3D says first which
// patterns it will take, and a few workers paint them side by side:
//
//   await paintAhead([['wood'], ['rug', { pattern: 'persian', ... }]])
//
// Nothing depends on it. A pattern nobody asked for in time, or a browser
// without workers, only means that it is painted when it is used.

import { hand, isPainted, keyOf } from './paint.jsx'

// one core is left for the page, and more than three workers would mostly
// wait for each other's memory
const MOST = Math.max(1, Math.min(3, (globalThis.navigator?.hardwareConcurrency || 2) - 1))

const waiting = [] // jobs no worker has started yet
const asked = new Map() // key -> the job, until it is finished
let workers = 0
let broken = typeof Worker === 'undefined'

const finish = (job) => {
  asked.delete(job.key)
  job.done()
}

const hire = () => {
  const worker = new Worker(new URL('./paintWorker.jsx', import.meta.url), { type: 'module' })
  workers++
  let job = null
  const leave = () => {
    worker.terminate() // its memory is given back
    workers--
  }
  const next = () => {
    job = waiting.shift()
    if (job) worker.postMessage([job.name, job.details])
    else leave()
  }
  worker.onmessage = ({ data }) => {
    hand(job.key, job.details, data)
    finish(job)
    next()
  }
  // it could not be started: nobody is kept waiting, the page paints itself
  worker.onerror = () => {
    broken = true
    for (const left of [job, ...waiting.splice(0)]) if (left) finish(left)
    leave()
  }
  next()
}

// wanted: a list of [name, details], see paint.jsx. The promise is kept when
// all of them are there; it never fails. With a signal, whoever asked can
// lose interest: a rug that is being made longer with a slider needs a new
// painting at every step, and only the last one is worth the work.
const paintAhead = (wanted, signal) =>
  Promise.all(
    wanted.map(([name, details]) => {
      const key = keyOf(name, details)
      if (broken || isPainted(key)) return null
      let job = asked.get(key)
      if (!job) {
        job = { key, name, details, askers: 0 }
        job.painted = new Promise((done) => (job.done = done))
        asked.set(key, job)
        waiting.push(job)
        if (workers < MOST) hire()
      }
      job.askers++
      const loseInterest = () => {
        job.askers--
        const place = waiting.indexOf(job)
        if (job.askers > 0 || place < 0) return
        waiting.splice(place, 1)
        finish(job)
      }
      signal?.addEventListener('abort', loseInterest, { once: true })
      return job.painted
    }),
  )

// Is everything there already? Then it can be used at once.
export const arePainted = (wanted) => broken || wanted.every(([name, details]) => isPainted(keyOf(name, details)))

export default paintAhead
