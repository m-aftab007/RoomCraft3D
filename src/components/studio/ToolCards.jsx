// A card for each tool of the Studio, with a picture of what comes out of it.
//
//   open    turns a tool's address into what the card links to. The landing
//           page sends visitors to sign up first.

import Icon from '../Icon.jsx'
import TiltCard from '../ui/TiltCard.jsx'
import studioTools from '../../data/studioTools.jsx'

const ToolCards = ({ open = (to) => ({ to }) }) => (
  <ul className="grid gap-6 md:grid-cols-3">
    {studioTools.map(({ to, icon, name, title, text, picture }) => (
      <li key={to}>
        <TiltCard {...open(to)} className="h-full">
          <img src={picture} width="1100" height="760" alt="" loading="lazy" className="tilt__lift w-full px-2 pt-3" />
          <div className="flex flex-1 flex-col px-6 pt-1 pb-6">
            <p className="flex items-center gap-2 text-sm font-semibold text-brand-300">
              <Icon name={icon} className="h-4 w-4" />
              {name}
            </p>
            <h3 className="mt-2 text-xl font-bold text-slate-50">{title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{text}</p>
          </div>
        </TiltCard>
      </li>
    ))}
  </ul>
)

export default ToolCards
