// The frame around the Studio pages: the bar with the logo, the tabs between
// the three tools, the theme switch and the account.
//
//   fill   true for a page that is exactly as tall as the window (the
//          tools); the start page scrolls like any other

import { Link, NavLink, useNavigate } from 'react-router'
import AnimatedThemeToggler from '../AnimatedThemeToggler.jsx'
import BrandLogo from '../BrandLogo.jsx'
import Icon from '../Icon.jsx'
import UserCard from '../projects/UserCard.jsx'
import { logOut } from '../../lib/auth.jsx'
import useAuthStore from '../../store/useAuthStore.jsx'
import './studio.css'

const tabs = [
  { to: '/studio/designer', icon: 'chat', label: 'Room Designer' },
  { to: '/studio/models', icon: 'cube', label: 'Model Maker' },
  { to: '/studio/images', icon: 'image', label: 'Image Studio' },
]

const StudioShell = ({ fill = true, children }) => {
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const leave = async () => {
    await logOut()
    navigate('/')
  }

  return (
    <div className={'themed app-backdrop relative isolate flex flex-col text-white ' + (fill ? 'h-dvh' : 'min-h-dvh')}>
      <header className="studio-bar z-20 shrink-0 border-b border-slate-800 bg-slate-900/85 px-4 backdrop-blur sm:px-6">
        <Link to="/studio" className="studio-bar__logo flex items-center" aria-label="Studio">
          <BrandLogo className="h-9 sm:h-10" />
        </Link>
        <nav aria-label="Studio" className="studio-tabs">
          {tabs.map(({ to, icon, label }) => (
            <NavLink key={to} to={to} className="studio-tab">
              <Icon name={icon} className="h-4 w-4 shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="studio-bar__end flex items-center justify-end gap-4 text-sm">
          <Link to="/projects" className="hidden items-center gap-1.5 font-medium text-slate-300 transition-colors hover:text-brand-300 md:flex">
            <Icon name="home" className="h-4 w-4" />
            My Projects
          </Link>
          <AnimatedThemeToggler />
          <UserCard user={user} onLogOut={leave} />
        </div>
      </header>
      {children}
    </div>
  )
}

export default StudioShell
