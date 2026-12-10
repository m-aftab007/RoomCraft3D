// The furniture catalogue in the sidebar: a dropdown to pick a category
// (Bedroom, Kitchen, ...) and the items of that category below it.
//
// It used to be a list of categories that each folded open. One dropdown
// keeps the panel short, since only one category is shown at a time.
//
// The chosen category only matters to this list, so it is local state.

import { useState } from 'react'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../ui/Select.jsx'
import FurnitureItem from './FurnitureItem.jsx'
import furniture from '../../data/furniture.jsx'

const FurnitureList = () => {
  // category names are unique, so the name is also the dropdown's value
  const [categoryName, setCategoryName] = useState(furniture[0].name)
  const category = furniture.find((c) => c.name === categoryName)

  return (
    <div>
      <Select value={categoryName} onValueChange={setCategoryName}>
        <SelectTrigger aria-label="Furniture category" className="mb-2">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {furniture.map((c) => (
            <SelectItem key={c.name} value={c.name}>
              {c.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {category.items.map((item) => (
        <FurnitureItem key={item.id} item={item} />
      ))}
    </div>
  )
}

export default FurnitureList
