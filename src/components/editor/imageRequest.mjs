export function fit(w,h) {
  const scale = 480/Math.max(w,h)
  return [(480-w*scale)/2,(480-h*scale)/2,w*scale,h*scale]
}

export async function requestImage(options,onRetry,send=fetch) {
  for (let attempt=0; ; attempt++) {
    try {
      const response = await send('https://roomcraft3d-assistant.haadi42234.workers.dev/generate-image',options)
      if (!response.ok) {
        const data = await response.json().catch(()=>null)
        throw Error(data?.error || 'Generation failed. Try again later.')
      }
      return await response.text()
    } catch (err) {
      if (attempt || !(err instanceof TypeError) || options.signal.aborted || globalThis.navigator?.onLine===false) throw err
      onRetry()
      await new Promise(resolve=>setTimeout(resolve,1500))
      options.signal.throwIfAborted()
    }
  }
}
