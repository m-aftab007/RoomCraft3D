// Runs a program on a free public page of Hugging Face, a "Space".
//
// Hugging Face lends graphics cards to these pages, so there is no key and no
// account, but only a few minutes a day for each internet connection. The
// pages are not ours: one may be busy, asleep or gone one day. Whoever calls
// this needs a second way to go on.
//
// They all speak the protocol of Gradio: upload the files, join the queue,
// then listen to what happens until the result is there.

// An error that says why it failed: 'quota', 'busy', 'refused', 'slow',
// 'offline' or 'other'. The words for the user are written where they are
// needed.
const problem = (reason, more) => Object.assign(new Error(`Hugging Face: ${reason}`, more), { reason, ...more })

// When the free minutes are used up, the page says when there are new ones:
// "Try again in 3:12:05". Many internet providers give the same address to
// many homes, so it may well be somebody else who used them.
export const whenAgain = ({ message = '' } = {}) => {
  const [, hours, minutes] = (message.match(/try again in (\d+):(\d\d):\d\d/i) || []).map(Number)
  if (hours) return `Try again in about ${hours === 1 ? 'an hour' : `${hours} hours`}.`
  return minutes ? `Try again in ${minutes} minutes.` : 'Try again later.'
}
const reasonIn = (text) => {
  if (/quota|exceeded/i.test(text)) return 'quota'
  if (/no gpu|busy|too many|capacity|queue/i.test(text)) return 'busy'
  if (/nsfw|inappropriate|unsafe|moderation|flagged|policy/i.test(text)) return 'refused'
  return 'other'
}

const json = { 'Content-Type': 'application/json' }
const STUCK = 30000 // ms without anything new while a file is fetched

//   base       'https://….hf.space'
//   name       the program of the page, as its API calls it
//   files      what to upload, [{ blob, name }]
//   input      makes the list the program is called with; it is given the
//              uploaded files in the form the page wants them
//   patience   how long to wait for the answer, in ms
//   onStep     is told what happens: 'send', 'line' and how many are before
//              us, 'build', 'fetch' and how many percent have arrived
// Returns { output, fetchFile }: the list the program answers with, and a way
// to fetch the files it names, as a Blob.
const callSpace = async ({ base, name, files = [], input, patience = 120000, signal, onStep }) => {
  const limit = AbortSignal.any([signal, AbortSignal.timeout(patience)])
  let root = base
  const explain = (error, tooLong) => {
    if (signal.aborted || error.reason) return error
    if (tooLong) return problem('slow', { cause: error })
    return problem(error instanceof TypeError ? 'offline' : 'other', { cause: error })
  }
  const get = async (path, options) => {
    const answer = await fetch(root + path, { ...options, signal: limit, credentials: 'omit' })
    if (!answer.ok) throw problem(answer.status === 429 ? 'busy' : 'other')
    return answer
  }

  // The work is done by now. So on a slow connection a file may take as long
  // as it needs, as long as some of it keeps coming.
  const fetchFile = async (path) => {
    const stuck = new AbortController()
    let timer
    const goesOn = () => {
      clearTimeout(timer)
      timer = setTimeout(() => stuck.abort(), STUCK)
    }
    try {
      onStep('fetch', 0)
      goesOn()
      const answer = await fetch(root + path, { signal: AbortSignal.any([signal, stuck.signal]), credentials: 'omit' })
      if (!answer.ok) throw problem('other')
      const size = Number(answer.headers.get('content-length'))
      const news = answer.body.getReader()
      const parts = []
      let [arrived, percent] = [0, 0]
      for (;;) {
        const { value, done } = await news.read()
        if (done) return new Blob(parts)
        goesOn()
        parts.push(value)
        arrived += value.length
        const now = size ? Math.min(100, Math.round((arrived / size) * 100)) : 0
        if (now !== percent) onStep('fetch', (percent = now))
      }
    } catch (error) {
      throw explain(error, stuck.signal.aborted)
    } finally {
      clearTimeout(timer)
    }
  }

  try {
    onStep('send')
    const config = await (await get('/config')).json()
    root += config.api_prefix || '' // since Gradio 5
    const task = config.dependencies.find((one) => one.api_name === name)
    if (!task) throw problem('other')
    let sent = []
    if (files.length) {
      const form = new FormData()
      for (const file of files) form.append('files', file.blob, file.name)
      const paths = await (await get('/upload', { method: 'POST', body: form })).json()
      sent = paths.map((path, i) => ({ path, orig_name: files[i].name, url: `${root}/file=${path}`, meta: { _type: 'gradio.FileData' } }))
    }
    const session = crypto.randomUUID().slice(0, 12)
    await get('/queue/join', { method: 'POST', headers: json, body: JSON.stringify({ data: input(sent), event_data: null, fn_index: task.id, trigger_id: null, session_hash: session }) })

    onStep('line')
    const news = (await get(`/queue/data?session_hash=${session}`)).body.pipeThrough(new TextDecoderStream()).getReader()
    let text = ''
    for (;;) {
      const { value, done } = await news.read()
      if (done) throw problem('other')
      text += value
      const parts = text.split('\n\n')
      text = parts.pop() // the last one may still be incomplete
      for (const part of parts) {
        if (!part.startsWith('data:')) continue
        const message = JSON.parse(part.slice(5))
        if (message.msg === 'estimation') onStep('line', message.rank)
        if (message.msg === 'process_starts') onStep('build')
        if (message.msg !== 'process_completed') continue
        news.cancel()
        if (!message.success) {
          const said = message.output?.error || ''
          throw problem(reasonIn(said), { cause: new Error(said) })
        }
        return { output: message.output.data, fetchFile }
      }
    }
  } catch (error) {
    throw explain(error, limit.aborted)
  }
}

export default callSpace
