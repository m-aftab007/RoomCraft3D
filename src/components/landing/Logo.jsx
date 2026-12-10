// The RoomCraft3D logo on the landing page, linking back to the top.
// It is its own component because the navbar and the footer both show it.
// The landing page is always dark, so it always uses the dark-background logo.

import BrandLogo from '../BrandLogo.jsx'

const Logo = () => {
  return (
    <a href="#top" className="flex items-center">
      <BrandLogo variant="dark" className="h-10" />
    </a>
  )
}

export default Logo
