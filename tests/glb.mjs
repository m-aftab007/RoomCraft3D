import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {inspectGlb} from '../src/three/localGlb.mjs'
const files = readdirSync('public/models').filter(n=>n.endsWith('.glb'))
assert.ok(files.length >= 2)
for (const file of files) {
  const bytes = Uint8Array.from(readFileSync('public/models/'+file)).buffer
  assert.ok(inspectGlb(bytes).meshes.length)
  assert.throws(()=>inspectGlb(bytes.slice(0,25)))
}
console.log('Validated',files.length,'catalogue GLBs and rejected truncated copies.')
assert.throws(()=>inspectGlb(new ArrayBuffer(12)))
assert.throws(()=>inspectGlb(new ArrayBuffer(13*1024*1024)))
