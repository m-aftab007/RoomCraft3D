import worker from './index.mjs'
import assert from 'node:assert/strict'
const env={SUPABASE_URL:'https://example.invalid', SUPABASE_KEY:'test', GEMINI_API_KEY:'test',LIMITER:{limit:async()=>({success:true})}}
const payload=JSON.stringify({question:'Where can I study?',room:{score:75}})
const headers={'Content-Type':'application/json','Content-Length':String(payload.length),Origin:'http://localhost:5173'}
const send=(extra={})=>worker.fetch(new Request('https://example.invalid/assist',{method:'POST',headers:{...headers,...extra},body:payload}),env)
assert.equal((await send()).status,401)
assert.equal((await send({Origin:'https://example.org'})).status,403)
headers.Authorization='Bearer example'
assert.equal((await send({'Content-Length':'13000'})).status,413)
let auth=false,quota=false
globalThis.fetch=async(url,opts)=>{
  if(url.endsWith('/auth/v1/user')) return auth?Response.json({id:'123',email_confirmed_at:'today'}):new Response(null,{status:401})
  assert.ok(!opts.headers.authorization)
  assert.ok(!opts.body.includes('Bearer example'))
  if(quota) return new Response(null,{status:429})
  return Response.json({candidates:[{content:{parts:[{text:'Move the desk.'}]}}]})
}
assert.equal((await send()).status,401)
auth=true
assert.deepEqual(await (await send()).json(),{answer:'Move the desk.'})
quota=true
assert.equal((await send()).status,429)
quota=false
env.LIMITER.limit=async()=>({success:false})
assert.equal((await send()).status,429)
