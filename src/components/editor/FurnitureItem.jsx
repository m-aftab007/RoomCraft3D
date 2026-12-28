// One piece of furniture in the sidebar, as a card with its picture. It can
// be put on the plan in two ways: click it and then click on the plan (as
// often as needed), or drag it there.

import { useState } from 'react'
import { useDrag } from 'react-dnd'
import Icon from '../Icon.jsx'
import FurniturePreview from './FurniturePreview.jsx'
import useEditorStore from '../../store/useEditorStore.jsx'
import { formatLength } from '../../lib/units.jsx'

// useDrag makes react-dnd carry `item` along with the mouse. The plan accepts
// the same type ('furniture') and receives the item when it is dropped. The
// card and the canvas never have to know each other.
// onRemove is only given for My Models, whose cards can be thrown away.
const FurnitureItem = ({ item, onRemove }) => {
  const [, drag] = useDrag({ type: 'furniture', item })
  const startPlacing = useEditorStore((state) => state.startPlacing)
  // true for the item that is in hand right now, so it can be highlighted
  const active = useEditorStore((state) => state.placingItem?.id === item.id)
  // where the card is on screen while the mouse is over it, null otherwise.
  // Hovering only matters to this card, so it is local state, not the store.
  const [hoverRow, setHoverRow] = useState(null)

  return (
    <div
      ref={(node) => {
        drag(node)
      }}
      role="button"
      tabIndex={0}
      onClick={() => startPlacing(item)}
      onKeyDown={(e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return
        e.preventDefault()
        startPlacing(item)
      }}
      onMouseEnter={(e) => setHoverRow(e.currentTarget.getBoundingClientRect())}
      onMouseLeave={() => setHoverRow(null)}
      // a drag starting hides the large picture, so it does not follow onto the plan
      onDragStart={() => setHoverRow(null)}
      className={
        'group/item relative cursor-pointer rounded-lg border p-1.5 text-xs transition-colors ' +
        (active ? 'border-brand-500/70 bg-brand-500/15 text-brand-300' : 'border-slate-700/70 text-slate-200 hover:border-slate-500 hover:bg-slate-800/60')
      }
    >
      <span className="piece-photo flex aspect-[5/4] items-center justify-center overflow-hidden rounded-md">
        <img
          src={item.picture || `/thumbnails/${item.id}.webp`}
          alt=""
          loading="lazy"
          draggable={false}
          className="h-full w-full object-contain transition-transform duration-300 group-hover/item:scale-108 motion-reduce:transition-none"
        />
      </span>
      <span className="mt-1.5 block leading-4 font-medium">{item.name}</span>
      <span className="block text-[11px] whitespace-nowrap text-slate-400 tabular-nums">
        {formatLength(item.width)} × {formatLength(item.depth)}
      </span>
      {onRemove && (
        <button
          type="button"
          aria-label={`Remove ${item.name} from My Models`}
          title="Remove from My Models"
          onClick={(e) => {
            e.stopPropagation() // not a click on the card
            onRemove()
          }}
          className="absolute top-2 right-2 rounded-md bg-slate-900/85 p-1 text-slate-300 opacity-0 transition-opacity group-hover/item:opacity-100 hover:text-red-300 focus-visible:opacity-100"
        >
          <Icon name="trash" className="h-3.5 w-3.5" />
        </button>
      )}
      {hoverRow && <FurniturePreview item={item} row={hoverRow} />}
    </div>
  )
}

export default FurnitureItem
