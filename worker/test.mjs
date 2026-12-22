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

const image = async (prompt,mode='furniture')=>{
  const body=JSON.stringify({prompt,mode})
  return worker.fetch(new Request('https://example.invalid/generate-image',{
    method:'POST',headers:{...headers,'Content-Length':String(body.length)},body
  }),env)
}
env.IMAGE_LIMITER={limit:async()=>({success:true})}
let call
env.AI={run:async(model,args)=>{call={model,...args};return {image:'/9j/2Q=='}}}
assert.equal((await image('  ')).status,400)
assert.equal((await image('chair','other')).status,400)
auth=false
assert.equal((await image('chair')).status,401)
assert.equal(call,undefined)
auth=true
const result=await image('velvet chair')
assert.equal(await result.text(),'/9j/2Q==')
assert.match(call.prompt,/velvet chair.*white seamless/)
assert.equal(call.model,'@cf/black-forest-labs/flux-1-schnell')
assert.equal(call.steps,4)
await image('Pakistani charpai')
assert.match(call.prompt,/interwoven rope/)
await image('sunny kitchen','room')
assert.match(call.prompt,/interior design/)
const edit = new FormData()
edit.set('reference',new Blob(['example'],{type:'image/jpeg'}),'input.jpg')
edit.set('prompt','Rear view')
edit.set('mode','furniture')
const encoded = new Response(edit)
const body = await encoded.arrayBuffer()
const req = new Request('https://example.invalid/generate-image',{method:'POST',body,
  headers:{...headers,'Content-Length':String(body.byteLength),'Content-Type':encoded.headers.get('content-type')}})
assert.equal((await worker.fetch(req,env)).status,200)
assert.equal(call.model,'@cf/black-forest-labs/flux-2-klein-4b')
const fields = await new Response(call.multipart.body,{headers:{'Content-Type':call.multipart.contentType}}).formData()
assert.match(fields.get('prompt'),/Exactly one furniture item.*Rear view/)
assert.equal(await fields.get('input_image_0').text(),'example')
env.AI.run=async()=>{throw Error('quota exceeded')}
assert.equal((await image('chair')).status,429)
env.IMAGE_LIMITER.limit=async()=>({success:false})
assert.match((await (await image('chair')).json()).error,/Two images/)
