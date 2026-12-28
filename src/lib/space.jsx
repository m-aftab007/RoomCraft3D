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

//   base       'https://….hf.space'
//   name       the program of the page, as its API calls it
//   files      what to upload, [{ blob, name }]
//   input      makes the list the program is called with; it is given the
//              uploaded files in the form the page wants them
//   patience   how long to wait, in ms
//   onStep     is told what happens: 'send', 'line' with the place in the
//              queue, 'build'
// Returns { output, get }: the list the program answers with, and a way to
// fetch the files it names.
const callSpace = async ({ base, name, files = [], input, patience = 120000, signal, onStep }) => {
  const limit = AbortSignal.any([signal, AbortSignal.timeout(patience)])
  let root = base
  const get = async (path, options) => {
    const answer = await fetch(root + path, { ...options, signal: limit, credentials: 'omit' })
    if (!answer.ok) throw problem(answer.status === 429 ? 'busy' : 'other')
    return answer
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
        return { output: message.output.data, get }
      }
    }
  } catch (error) {
    if (signal.aborted || error.reason) throw error
    if (limit.aborted) throw problem('slow', { cause: error })
    throw problem(error instanceof TypeError ? 'offline' : 'other', { cause: error })
  }
}

export default callSpace
