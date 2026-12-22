import assert from 'node:assert/strict'
import {fit,requestImage} from '../src/components/editor/imageRequest.mjs'
assert.deepEqual(fit(800,400),[0,120,480,240])
assert.deepEqual(fit(400,800),[120,0,240,480])
const options = {signal:new AbortController().signal,body:new FormData()}
let retries=0
assert.equal(await requestImage(options,()=>retries++,async (_,init)=>{
  assert.equal(init.body,options.body)
  if (!retries) throw TypeError('network')
  return new Response('ok')
}),'ok')
assert.equal(retries,1)
await assert.rejects(requestImage(options,assert.fail,async()=>Response.json({error:'quota'},{status:429})),/quota/)
await assert.rejects(requestImage({signal:AbortSignal.abort()},assert.fail,async()=>{throw TypeError('aborted')}),/aborted/)
