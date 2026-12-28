// Hands a file to the browser as a download

// a name that is safe as a file name on every system
export const fileName = (name) => (name || 'room').trim().replace(/[\\/:*?"<>|]+/g, '-').slice(0, 80) || 'room'

const download = (blob, name) => {
  // a link with the download attribute saves its target as a file when clicked
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.download = name
  link.href = url
  link.click()
  // give the browser a moment to start the download before freeing the file
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}

export default download
