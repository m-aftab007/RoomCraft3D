import assert from 'node:assert/strict'
import { createServer } from 'vite'

const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false } })
try {
  const { analyze } = await server.ssrLoadModule('/src/canvas/review.jsx')
  const item = { x: 1, y: 1, rotation: 0, width: 1, depth: 1 }
  const wall = { id: 1, start: { x: 0, y: 0 }, end: { x: 4, y: 0 } }
  const door = { wallId: 1, type: 'door', offset: 1, width: 1, side: 1 }
  const check = (furniture, openings = []) => analyze({ walls: [wall], furniture, openings }).issues
  assert.deepEqual(check([]), [])
  assert.deepEqual(check([item, { ...item, x: 2 }]), [])
  assert.equal(check([item, { ...item, x: 2, rotation: 45 }]).length, 1)
  assert.equal(check([{ ...item, y: 0 }]).length, 1)
  assert.equal(check([item], [door]).length, 1)
  assert.deepEqual(check([item], [{ ...door, side: -1 }]), [])
  assert.deepEqual(check([item], [{ ...door, type: 'window' }]), [])
  assert.deepEqual(check([{ ...item, x: 1.9, y: 1.4 }], [door]), [])
  const walls = [[0,0,4,0],[4,0,4,4],[4,4,0,4],[0,4,0,0]].map(([x,y,a,b],i) =>
    ({id:i+1,start:{x,y},end:{x:a,y:b}}))
  const report = (furniture, openings=[door]) => analyze({walls,openings,furniture})
  const bed = {...item,x:3,y:3}
  assert.equal(report([]).score,null)
  assert.equal(report([bed]).score,100)
  assert.equal(report([bed]).occupied,6)
  assert.equal(report([bed,bed]).occupied,6)
  assert.equal(report([bed,bed]).score,85)
  assert.equal(report([bed,{...bed,itemId:'rug'},{...bed,lift:1.8}]).score,100)
  assert.equal(report([bed],[]).score,null)
  assert.equal(report([bed]).reachable,100)
  assert.ok(report([item]).move)
  assert.ok(report([{...bed,x:5}]).issues.some(i=>i.title.includes('outside')))
  const barrier = {...item,x:2,y:2,width:4,depth:0.4}
  const blocked = report([bed,barrier])
  assert.equal(report([barrier]).reachable,50)
  assert.ok(blocked.reachable > 50 && blocked.reachable < 100)
  assert.ok(blocked.issues.some(i=>i.title.includes('hard to reach')))
  assert.equal(report([bed,barrier], [door,{...door,wallId:3}]).reachable,blocked.reachable)
  assert.equal(report([bed,barrier], [door,{...door,wallId:3,offset:3}]).reachable,100)
  assert.equal(report(Array(6).fill(bed)).score,0)
  assert.equal(analyze({walls:walls.slice(1),openings:[],furniture:[bed]}).score,null)

} finally {
  await server.close()
}
