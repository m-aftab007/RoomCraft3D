// One furniture item in the sidebar list. It can be put on the plan in two
// ways: click it and then click on the plan (as often as needed), or drag it
// there.

import { useState } from 'react'
import { useDrag } from 'react-dnd'
import FurniturePreview from './FurniturePreview.jsx'
import useEditorStore from '../../store/useEditorStore.jsx'
import { formatLength } from '../../lib/units.jsx'

// One row of the list. useDrag makes react-dnd carry `item` along with the
// mouse. The plan accepts the same type ('furniture') and receives the item
// when it is dropped. The row and the canvas never have to know each other.
const FurnitureItem = ({ item }) => {
  const [, drag] = useDrag({ type: 'furniture', item })
  const startPlacing = useEditorStore((state) => state.startPlacing)
  // true for the item that is in hand right now, so it can be highlighted
  const active = useEditorStore((state) => state.placingItem?.id === item.id)
  // where the row is on screen while the mouse is over it, null otherwise.
  // Hovering only matters to this row, so it is local state, not the store.
  const [hoverRow, setHoverRow] = useState(null)

  return (
    <div
      ref={(node) => {
        drag(node)
      }}
      onClick={() => startPlacing(item)}
      onMouseEnter={(e) => setHoverRow(e.currentTarget.getBoundingClientRect())}
      onMouseLeave={() => setHoverRow(null)}
      // a drag starting hides the picture, so it does not follow onto the plan
      onDragStart={() => setHoverRow(null)}
      className={
        'flex cursor-pointer items-center justify-between gap-3 rounded px-3 py-1.5 text-sm ' +
        (active ? 'bg-brand-500/15 text-brand-300' : 'text-slate-300 hover:bg-slate-800')
      }
    >
      {item.name}
      {/* the size stays on one line; a long name wraps instead */}
      <span className="shrink-0 text-xs whitespace-nowrap text-slate-500 tabular-nums">
        {formatLength(item.width)} × {formatLength(item.depth)}
      </span>
      {hoverRow && <FurniturePreview item={item} row={hoverRow} />}
    </div>
  )
}

export default FurnitureItem
