// Words that come with the address, like /studio/models#say=blue%20sofa. The
// landing page sends visitors to the Studio that way, after they have signed
// up. They are passed on once and taken out of the address, so loading the
// page again does not say them a second time.
//
//   begin   called with the words; the one of the page's store

import { useEffect } from 'react'
import { useNavigate } from 'react-router'

const MOST = 600 // letters, like the box to write in

const useSaidInLink = (begin) => {
  const navigate = useNavigate()

  useEffect(() => {
    // read from the window and not from useLocation: while developing, React
    // runs an effect twice, and the second time the words are already gone
    const { hash, pathname } = window.location
    const words = new URLSearchParams(hash.slice(1)).get('say')?.trim()
    if (!words) return
    navigate(pathname, { replace: true })
    begin(words.slice(0, MOST))
  }, [navigate, begin])
}

export default useSaidInLink
