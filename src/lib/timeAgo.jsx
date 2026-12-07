// "5 minutes ago", "yesterday", "3 weeks ago" for a saved date.
// Intl.RelativeTimeFormat is built into the browser and writes the words.

const format = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

// each unit with how many seconds it has, largest first
const units = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['week', 7 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
]

const timeAgo = (date) => {
  const seconds = (new Date(date) - Date.now()) / 1000 // negative: in the past
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return format.format(Math.round(seconds / size), unit)
  }
  return 'just now'
}

export default timeAgo
