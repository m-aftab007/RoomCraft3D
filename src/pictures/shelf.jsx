// Keeps the pictures of the Image Studio in this browser, so they are still
// there tomorrow. They are too large for localStorage, so they are in the
// browser's database. Where that is switched off, a picture simply lasts as
// long as the page is open.

const open = () =>
  new Promise((done, fail) => {
    const request = indexedDB.open('roomcraft-pictures', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('pictures', { keyPath: 'id' })
    request.onsuccess = () => done(request.result)
    request.onerror = () => fail(request.error)
  })

const work = async (mode, job) => {
  const db = await open()
  try {
    return await new Promise((done, fail) => {
      const task = db.transaction('pictures', mode)
      const request = job(task.objectStore('pictures'))
      task.oncomplete = () => done(request?.result)
      task.onabort = () => fail(task.error)
    })
  } finally {
    db.close()
  }
}

export const readPictures = async () => {
  try {
    return (await work('readonly', (shelf) => shelf.getAll())).sort((a, b) => a.time - b.time)
  } catch {
    return []
  }
}

// put: a picture to keep. drop: the ids of those that go.
export const changeShelf = ({ put, drop = [] }) =>
  work('readwrite', (shelf) => {
    if (put) shelf.put(put)
    for (const id of drop) shelf.delete(id)
  }).catch(() => {})
