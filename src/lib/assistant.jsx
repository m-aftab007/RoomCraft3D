import catalog from '../data/furniture.jsx'
import { analyze } from '../canvas/review.jsx'
import supabase from './supabase.jsx'

const names = new Map(catalog.flatMap(group => group.items.map(item => [item.id, item.name])))
const endpoint = 'https://roomcraft3d-assistant.haadi42234.workers.dev/assist'
const round = number => Math.round(number * 1000) / 1000

// Build an allowlist instead of sending the store, project IDs or custom labels.
export function roomContext({ walls, openings, furniture }) {
  // a made piece is called by its kind ("made-sofa"), never by its own name
  const kind = id => names.get(id) || /^made-([a-z]+)$/.exec(id || '')?.[1] || 'Item'
  const pieces = furniture.map(p => ({ ...p, name: kind(p.itemId) }))
  const { score, occupied, reachable, note, issues, move } = analyze({ walls, openings, furniture: pieces })
  return {
    units: 'metres, clockwise degrees, x right, y down. Give advice in feet and inches.',
    walls: walls.map(w => [w.start.x,w.start.y,w.end.x,w.end.y].map(round)),
    openings: openings.map(o => ({
      type: o.type === 'door' ? 'door' : 'window',
      wallIndex: walls.findIndex(w => w.id === o.wallId),
      offsetFromStart: round(o.offset), width: round(o.width), side: Number(o.side)
    })),
    furniture: pieces.map((p,i) => ({
      number: i+1, type:p.name, x:round(p.x), y:round(p.y), width:round(p.width),
      depth:round(p.depth), rotation:round(p.rotation), lift:round(p.lift || 0)
    })),
    review: { score, occupiedPercent:occupied, reachablePercent:reachable, note,
      issues:issues.slice(0,8).map(i => i.title), totalIssues:issues.length, suggestedMove:move }
  }
}

export function payload(context, question, history) {
  const previous = history.slice(-2).map(({question,answer}) => ({question,answer}))
  while (true) {
    const body = JSON.stringify({ question, room:{ ...context, previous } })
    if (new TextEncoder().encode(body).length <= 12000) return body
    if (!previous.length) throw new Error('This plan is too large for chat. Try Check layout instead.')
    previous.shift()
  }
}

export function localReview({issues,note,score}) {
  const findings = issues.slice(0,3).map(title=>'• '+title)
  if (note) findings.push(note)
  if (!findings.length) findings.push(score == null ? 'Complete the room outline for a full review.' : 'No layout issues detected.')
  return ['Local layout review',...findings].join('\n')
}

export async function chatRequest(send,signal,onRetry) {
  for (let attempt=0; ; attempt++) {
    signal.throwIfAborted()
    try {
      const response = await send()
      const result = await response.json().catch(()=>null)
      if (response.ok && result?.answer) return result.answer
      if (attempt || ![502,503,504].includes(response.status))
        throw Error(result?.error || 'Chat service unavailable.')
    } catch (err) {
      if (attempt || !(err instanceof TypeError) || signal.aborted) throw err
    }
    onRetry()
    await new Promise(resolve=>setTimeout(resolve,1500))
  }
}

export async function ask(body, signal, onRetry) {
  const session = (await supabase?.auth.getSession())?.data.session
  if (!session) throw new Error('Sign in again to use the assistant.')
  return chatRequest(()=>fetch(endpoint, {
    method:'POST', redirect:'error', signal, body,
    headers:{'Content-Type':'application/json', Authorization:'Bearer ' + session.access_token}
  }),signal,onRetry)
}
