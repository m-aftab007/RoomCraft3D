// From Uiverse.io by Mubashir222 - https://uiverse.io/Mubashir222/fuzzy-owl-53
// MIT License, Copyright (c) Mubashir222 (Mubashir Iftikhar)
//
// A dark button with two soft white curves on its sides. On hover a deep brass
// circle grows from the centre and fills the button. Same classes as the
// Uiverse original; only these are adapted:
//   - the colours are the site's (ink green and brass)
//   - with `href` it is a link (<a>); with `onClick` instead it is a
//     <button>, for opening something on the page. The text is passed in
//     as children
//   - bg-gradient-to-b is written bg-linear-to-b, its Tailwind v4 name
//   - fill-opacity / fill-rule become fillOpacity / fillRule for React

const FillButton = ({ href, onClick, children }) => {
  const Tag = href ? 'a' : 'button'
  return (
    <Tag
      href={href}
      type={href ? undefined : 'button'}
      onClick={onClick}
      className="group relative cursor-pointer inline-flex items-center justify-center overflow-hidden rounded-md bg-slate-800 px-8 py-2.5 tracking-tighter text-white"
    >
      {/* the brass circle that grows on hover */}
      <span className="absolute h-0 w-0 rounded-full bg-brand-700 transition-all duration-500 ease-out group-hover:h-56 group-hover:w-56" />

      {/* faint curve on the left */}
      <span className="absolute bottom-0 left-0 -ml-2 h-full">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="object-stretch h-full w-auto opacity-100"
          viewBox="0 0 487 487"
        >
          <path
            fillOpacity=".1"
            fillRule="nonzero"
            fill="#FFF"
            d="M0 .3c67 2.1 134.1 4.3 186.3 37 52.2 32.7 89.6 95.8 112.8 150.6 23.2 54.8 32.3 101.4 61.2 149.9 28.9 48.4 77.7 98.8 126.4 149.2H0V.3z"
          />
        </svg>
      </span>

      {/* faint curve on the right */}
      <span className="absolute top-0 right-0 -mr-3 h-full w-12">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-full w-full object-cover" viewBox="0 0 487 487">
          <path
            fillOpacity=".1"
            fillRule="nonzero"
            fill="#FFF"
            d="M487 486.7c-66.1-3.6-132.3-7.3-186.3-37s-95.9-85.3-126.2-137.2c-30.4-51.8-49.3-99.9-76.5-151.4C70.9 109.6 35.6 54.8.3 0H487v486.7z"
          />
        </svg>
      </span>

      {/* light sheen towards the bottom edge */}
      <span className="absolute inset-0 -mt-1 h-full w-full rounded-lg bg-linear-to-b from-transparent via-transparent to-slate-200 opacity-20" />

      <span className="relative flex items-center gap-2 text-base font-semibold">{children}</span>
    </Tag>
  )
}

export default FillButton
