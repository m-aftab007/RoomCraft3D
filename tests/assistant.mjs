import assert from 'node:assert/strict'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}})
try {
  const {roomContext,payload,chatRequest,localReview}=await server.ssrLoadModule('/src/lib/assistant.jsx')
  const item={id:'private',itemId:'fridge',name:'private',width:1,depth:1,x:2,y:2,rotation:0}
  const room=roomContext({projectName:'private',walls:[],openings:[],furniture:[item,{...item}]})
  assert.equal(room.review.issues.length,1)
  assert.equal(room.furniture[0].type,'Fridge')
  assert.ok(!JSON.stringify(room).includes('private'))
  assert.ok(localReview(room.review).includes(room.review.issues[0]))
  const signal = new AbortController().signal
  let retries=0
  assert.equal(await chatRequest(async()=>{
    if (!retries) throw TypeError('offline')
    return Response.json({answer:'ok'})
  },signal,()=>retries++),'ok')
  assert.equal(retries,1)
  await assert.rejects(chatRequest(async()=>Response.json({error:'quota'},{status:429}),signal,assert.fail),/quota/)
  let calls=0
  await assert.rejects(chatRequest(async()=>{calls++;throw TypeError('down')},signal,()=>{}),/down/)
  assert.equal(calls,2)
  const history=Array(4).fill({question:'test',answer:'test'})
  assert.equal(JSON.parse(payload(room,'test',history)).room.previous.length,2)
  assert.throws(()=>payload(room,'a'.repeat(12001),[]))
} finally {await server.close()}
