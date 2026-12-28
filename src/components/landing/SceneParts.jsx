// What the two scenes of the small editor window have in common
// (PlanScene.jsx, FabricScene.jsx). The styles are in EditorPreview.css.

import Icon from '../Icon.jsx'

// A panel of the editor, on the left or the right of the scene
export const ScenePanel = ({ title, side, children }) => (
  <div className="scene-panel" data-side={side}>
    <p className="scene-title">{title}</p>
    {children}
  </div>
)

// Says what is happening: { text, red, done }, or null
export const SceneNote = ({ note }) =>
  note && (
    <p key={note.text} className="scene-note" data-red={note.red}>
      {note.done ? <Icon name="check" className="h-[1.1em] w-[1.1em]" /> : <span className="scene-dot" />}
      {note.text}
    </p>
  )

// The mouse pointer. pointAt (usePlay.jsx) moves it; its tip is at its top
// left corner. The children are what it carries.
export const Pointer = ({ ref, children }) => (
  <div ref={ref} className="scene-pointer" data-hidden="true">
    {children && <span className="scene-carried">{children}</span>}
    <svg viewBox="0 0 12 18" className="scene-arrow">
      <path d="M0.6 0.6 L0.6 14.6 L4.2 11.3 L7 17.4 L9.4 16.3 L6.7 10.4 L11.4 10.4 Z" fill="#fff" stroke="#0f1c18" strokeWidth="1.1" strokeLinejoin="round" />
    </svg>
  </div>
)
