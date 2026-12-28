// Top navigation bar of the landing page.
//
// The landing page is a single long page, so the menu links are plain anchor
// links that scroll to a section id. Only "Log In" leaves the page, so it is
// a router Link, which opens the log in popup without reloading the site.
//
// There is one link for every section the page has, and no others. The
// link of the section being read is brass with an underline; the underline
// grows out from the middle as the reader scrolls into a new section
// (useScrollSpy.jsx works out which one).

import Logo from './Logo.jsx'
import SlideButton from '../ui/SlideButton.jsx'
import useScrollSpy from './useScrollSpy.jsx'

// "About" goes to the footer, which says whose project this is
const links = [
  { label: 'Home', id: 'top' },
  { label: 'How it works', id: 'how-it-works' },
  { label: 'AI Studio', id: 'studio' },
  { label: 'Features', id: 'features' },
  { label: "Who it's for", id: 'who-its-for' },
  { label: 'About', id: 'about' },
]
// kept outside the component, so the scroll spy gets the same list every time
const ids = links.map((link) => link.id)

const Navbar = () => {
  const active = useScrollSpy(ids)

  return (
    // sticky keeps the bar visible while scrolling, z-50 keeps it above the hero
    <header className="sticky top-0 z-50 border-b border-slate-800 bg-slate-950">
      <nav className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
        <Logo />

        {/* hidden on phones, there is no room for the links next to the buttons */}
        <ul className="hidden gap-7 text-sm md:flex">
          {links.map((link, i) => (
            <li key={link.id}>
              <a
                href={'#' + link.id}
                aria-current={i === active ? 'true' : undefined}
                className={
                  'relative pb-1 font-medium transition-colors duration-300 ' +
                  (i === active ? 'text-brand-300' : 'text-slate-400 hover:text-white')
                }
              >
                {link.label}
                {/* the underline, grown to full width on the open section */}
                <span
                  className={
                    'absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-brand-400 transition-transform duration-300 ' +
                    (i === active ? 'scale-x-100' : 'scale-x-0')
                  }
                />
              </a>
            </li>
          ))}
        </ul>

        <SlideButton to="/login" icon="logIn" small>
          Log In
        </SlideButton>
      </nav>
    </header>
  )
}

export default Navbar
