// The three tools of the Studio as a row of small cards, for the pages where
// they are not the main thing (My Projects). ToolCards.jsx has the large ones.

import { Link } from 'react-router'
import Icon from '../Icon.jsx'
import studioTools from '../../data/studioTools.jsx'

const ToolRow = () => (
  <ul className="grid gap-4 md:grid-cols-3">
    {studioTools.map(({ to, icon, name, title, picture }) => (
      <li key={to}>
        <Link
          to={to}
          className="group flex items-center gap-3 overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 py-2 pr-4 pl-2 transition duration-200 hover:-translate-y-0.5 hover:border-brand-500/60 hover:shadow-lg"
        >
          <img src={picture} width="1100" height="760" alt="" loading="lazy" className="w-32 shrink-0 transition-transform duration-300 group-hover:scale-105 lg:w-36" />
          <span className="min-w-0">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-brand-300">
              <Icon name={icon} className="h-3.5 w-3.5 shrink-0" />
              {name}
            </span>
            <span className="mt-1 block text-sm leading-snug font-semibold text-slate-100">{title}</span>
          </span>
        </Link>
      </li>
    ))}
  </ul>
)

export default ToolRow
