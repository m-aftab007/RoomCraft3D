// Accept a single self-contained GLB. Never follow links in imported assets.
export function inspectGlb(bytes) {
  const view = new DataView(bytes)
  if (bytes.byteLength > 12 * 1024 * 1024) throw Error('Choose a file under 12 MB.')
  if (bytes.byteLength < 24 || view.getUint32(0,true) !== 0x46546c67 ||
      view.getUint32(4,true) !== 2 || view.getUint32(8,true) !== bytes.byteLength ||
      view.getUint32(16,true) !== 0x4e4f534a) throw Error('Expected a valid GLB 2.0 file.')
  const length = view.getUint32(12,true)
  if (length > 2000000 || length + 28 > bytes.byteLength) throw Error('Invalid GLB header.')
  const doc = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,length)))
  if (doc.asset?.version !== '2.0' || !doc.meshes?.length || doc.buffers?.length !== 1 ||
      doc.buffers[0].uri != null || doc.images?.some(i => i.uri != null || i.bufferView == null))
    throw Error('Use a GLB with embedded geometry and textures.')
  const vertices = doc.accessors?.reduce((n,a) => n + a.count,0)
  if (!Number.isSafeInteger(vertices) || vertices > 5000000 || doc.nodes?.length > 1000 ||
      doc.images?.length > 24) throw Error('This asset is too complex. Simplify it before importing.')
  return doc
}

function assetStore(key, bytes) {
  return new Promise((resolve,reject) => {
    const open = indexedDB.open('roomcraft-models',1)
    open.onupgradeneeded = () => open.result.createObjectStore('glb')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      const tx = db.transaction('glb', bytes ? 'readwrite' : 'readonly')
      const store = tx.objectStore('glb')
      const request = bytes ? store.put(bytes,key) : store.get(key)
      tx.oncomplete = () => resolve(request.result)
      tx.onabort = () => reject(tx.error)
      db.close()
    }
  })
}

export async function readAsset(key) {
  const bytes = await assetStore(key)
  if (!bytes) throw Error('Reimport the original GLB in this browser.')
  inspectGlb(bytes)
  return bytes
}

export async function saveAsset(bytes) {
  const digest = await crypto.subtle.digest('SHA-256',bytes)
  const key = 'local-' + Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2,'0')).join('')
  await assetStore(key,bytes)
  return key
}
