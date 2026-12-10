// The colour theme of the app: 'dark' or 'light'.
//
// The theme itself is the class "dark" on the <html> element, because CSS
// (index.css) needs it there. This store keeps a copy in React, for the parts
// that draw in JavaScript instead of CSS, like the 2D plan canvas: reading
// the theme from the store makes them draw again when it changes.
//
// index.html sets the class before the app starts, so the store only reads it.

import { create } from 'zustand'

const useThemeStore = create((set) => ({
  theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',

  toggleTheme: () => {
    const dark = document.documentElement.classList.toggle('dark')
    const theme = dark ? 'dark' : 'light'
    // remembered for the next visit, see the script in index.html
    localStorage.setItem('theme', theme)
    set({ theme })
  },
}))

export default useThemeStore
