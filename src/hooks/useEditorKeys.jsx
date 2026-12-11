// Keyboard shortcuts of the editor (also listed in ShortcutsPanel.jsx).
//
//   Esc                 close the shortcuts panel, stop drawing a wall, or
//                       put the tool down
//   Delete, Backspace   remove the selected item
//   R                   rotate the selected furniture
//   Ctrl+Z, Ctrl+Y      undo and redo (Ctrl+Shift+Z also redoes)
//   V H W D N           the tools: Select, Hand, Wall, Door, Window (2D)
//   F                   fit the room on screen (2D)
//   + and -             zoom in and out (2D)
//   ?                   open or close the shortcuts panel
//
// The listener is on the window because a <canvas> does not receive key
// presses unless it has focus.

import { useEffect } from 'react'
import useRoomStore from '../store/useRoomStore.jsx'
import useEditorStore from '../store/useEditorStore.jsx'
import tools from '../data/tools.jsx'

// letter -> tool id, from the tool list
const toolKeys = Object.fromEntries(tools.map((tool) => [tool.key.toLowerCase(), tool.id]))

const useEditorKeys = () => {
  useEffect(() => {
    const onKeyDown = (e) => {
      // leave the keys alone while something is being typed (the project
      // name, a colour code)
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName) || e.target.isContentEditable) return

      // getState() reads the newest values at the moment the key is pressed.
      // The listener is added only once, so values taken from the hooks
      // would be the old ones from the first render.
      const editor = useEditorStore.getState()
      const room = useRoomStore.getState()
      const id = editor.selectedId
      const key = e.key.toLowerCase()
      // a letter on its own, not part of Ctrl+something
      const plain = !e.ctrlKey && !e.metaKey && !e.altKey
      const plan = editor.view === '2d'

      if (e.key === '?') {
        editor.setShortcutsOpen(!editor.shortcutsOpen)
        return
      }
      // while the panel is open, Esc closes it and the other keys wait
      if (editor.shortcutsOpen) {
        if (e.key === 'Escape') editor.setShortcutsOpen(false)
        return
      }

      if (e.key === 'Escape') {
        editor.cancel()
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && id) {
        room.remove(id)
        editor.setSelectedId(null)
      } else if (plain && key === 'r' && room.furniture.some((piece) => piece.id === id)) {
        room.rotateFurniture(id)
      } else if ((e.ctrlKey || e.metaKey) && key === 'z') {
        e.preventDefault()
        if (e.shiftKey) room.redo()
        else room.undo()
      } else if ((e.ctrlKey || e.metaKey) && key === 'y') {
        e.preventDefault()
        room.redo()
      } else if (plain && plan && toolKeys[key]) {
        editor.setTool(toolKeys[key])
      } else if (plain && plan && key === 'f') {
        editor.requestFit()
      } else if (plain && plan && (e.key === '+' || e.key === '=')) {
        editor.zoomIn()
      } else if (plain && plan && e.key === '-') {
        editor.zoomOut()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
}

export default useEditorKeys
