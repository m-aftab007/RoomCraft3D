// Turns a design that was made in the Studio into a project and opens it in
// the editor. When it cannot be saved (no connection), it is opened as a
// draft instead, the way a shared link is, so nothing is lost.

import toast from './toast.jsx'
import useProjectsStore from '../store/useProjectsStore.jsx'

const openAsProject = async (design, navigate) => {
  const work = (async () => {
    // made the same way as when saving (loaded only when needed)
    const { default: makeThumbnail } = await import('../three/makeThumbnail.jsx')
    const id = await useProjectsStore.getState().importDesign(design, await makeThumbnail(design))
    if (!id) throw new Error('not saved')
    return id
  })()
  try {
    const id = await toast.promise(work, {
      loading: { title: 'Making a project of it' },
      success: { type: 'success', title: 'Saved in My Projects', description: 'You can change everything by hand here.' },
      error: { type: 'error', title: 'Could not save it yet', description: 'It is open as a draft. Press Save to try again.' },
    })
    navigate('/editor/' + id)
  } catch {
    navigate('/editor#design=' + encodeURIComponent(JSON.stringify(design)))
  }
}

export default openAsProject
