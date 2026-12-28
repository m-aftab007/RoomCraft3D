// The furniture catalogue in the sidebar: a box to describe any piece, a
// search box, a dropdown to pick a category (Bedroom, Kitchen, ...) and the
// pieces of that category as cards with pictures. What the user made or
// brought in is the category "My Models".
//
// It used to be a list of categories that each folded open. One dropdown
// keeps the panel short, since only one category is shown at a time.
// Typing in the search box looks through every category at once, so a sofa
// can be found without knowing it is under Living Room.
//
// The chosen category and the search only matter to this list, so they are
// local state.

import { useState } from 'react'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../ui/Select.jsx'
import Icon from '../Icon.jsx'
import DescribePiece from './DescribePiece.jsx'
import FurnitureItem from './FurnitureItem.jsx'
import furniture from '../../data/furniture.jsx'
import useMyModelsStore from '../../store/useMyModelsStore.jsx'

const MINE = 'My Models'

const FurnitureList = () => {
  const models = useMyModelsStore((state) => state.models)
  const removeModel = useMyModelsStore((state) => state.removeModel)
  // category names are unique, so the name is also the dropdown's value
  const [categoryName, setCategoryName] = useState('Living Room')
  const [search, setSearch] = useState('')

  const categories = models.length ? [{ name: MINE, items: models }, ...furniture] : furniture
  // the last model may have been removed while My Models was open
  const category = categories.find((c) => c.name === categoryName) || furniture[0]

  // while searching, show matches from every category, otherwise the chosen one
  const query = search.trim().toLowerCase()
  const items = query ? categories.flatMap((c) => c.items).filter((item) => item.name.toLowerCase().includes(query)) : category.items

  return (
    <div className="pt-1">
      <DescribePiece />

      <label className="mb-2 flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950/40 px-3 transition focus-within:border-brand-500">
        <Icon name="search" className="h-4 w-4 shrink-0 text-slate-500" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search furniture"
          aria-label="Search furniture"
          className="w-full bg-transparent py-2 text-sm text-slate-100 outline-none placeholder:text-slate-500"
        />
      </label>

      {/* the dropdown has nothing to do while searching, so it steps aside */}
      {!query && (
        <Select value={category.name} onValueChange={setCategoryName}>
          <SelectTrigger aria-label="Furniture category" className="mb-2">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {categories.map((c) => (
              <SelectItem key={c.name} value={c.name}>
                {c.name} ({c.items.length})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      <div className="grid grid-cols-2 gap-2">
        {items.map((item) => (
          <FurnitureItem key={item.id} item={item} onRemove={item.id.startsWith('mine-') ? () => removeModel(item.id) : undefined} />
        ))}
      </div>
      {items.length === 0 && (
        <p className="px-3 py-2 text-sm text-slate-500">
          No furniture matches &ldquo;{search.trim()}&rdquo;. Describe it above and it will be made for you.
        </p>
      )}
    </div>
  )
}

export default FurnitureList
