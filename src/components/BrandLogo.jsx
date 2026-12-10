// The RoomCraft3D logo: the room icon and the name, as one picture.
//
// The pictures are in public/brand. There are two: white lettering for dark
// backgrounds and dark lettering for light ones.
//   variant="dark"   always the dark-background logo (landing and login
//                    pages, which are dark in both themes)
//   no variant       follows the theme (editor and My Projects)
// The height is set with className; the width follows from the picture.

import useThemeStore from '../store/useThemeStore.jsx'

const BrandLogo = ({ variant, className = 'h-7' }) => {
  const theme = useThemeStore((state) => state.theme)
  const look = variant || theme

  return (
    <img
      src={`/brand/roomcraft3d-logo-${look}.svg`}
      alt="RoomCraft3D"
      // the picture is wider than tall, w-auto keeps its shape
      className={'w-auto select-none ' + className}
      draggable="false"
    />
  )
}

export default BrandLogo
