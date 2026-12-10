// From Uiverse.io by ParasSalunke - https://uiverse.io/ParasSalunke/selfish-dolphin-96
// MIT License, Copyright (c) ParasSalunke (Paras Nitin Salunke)
//
// A dark button with a teal, blue and purple gradient border that fades in
// on hover. The button grows a little on hover and shrinks while pressed,
// and the text and arrow slide right. Same classes as the Uiverse original;
// only two things are adapted:
//   - it is a router Link instead of a <button>, because it opens a page
//     (pass `to`), and the text is passed in as children
//   - bg-gradient-to-r is written bg-linear-to-r, its Tailwind v4 name
//
// "group" on the wrapper lets the parts inside react to hovering the whole
// button (group-hover:...).

import { Link } from 'react-router'

const GlowButton = ({ to, children }) => {
  return (
    <div className="group relative">
      <Link
        to={to}
        className="relative inline-block cursor-pointer rounded-xl bg-gray-800 p-px leading-6 font-semibold text-white shadow-2xl shadow-zinc-900 transition-transform duration-300 ease-in-out hover:scale-105 active:scale-95"
      >
        {/* the gradient border: it fills the button, and shows only in the
            1 px (p-px) left around the dark inside */}
        <span className="absolute inset-0 rounded-xl bg-linear-to-r from-teal-400 via-blue-500 to-purple-500 p-[2px] opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

        <span className="relative z-10 block rounded-xl bg-gray-950 px-6 py-3">
          <span className="relative z-10 flex items-center space-x-2">
            <span className="transition-all duration-500 group-hover:translate-x-1">{children}</span>
            <svg
              className="h-6 w-6 transition-transform duration-500 group-hover:translate-x-1"
              aria-hidden="true"
              fill="currentColor"
              viewBox="0 0 20 20"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                clipRule="evenodd"
                fillRule="evenodd"
                d="M8.22 5.22a.75.75 0 0 1 1.06 0l4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.75.75 0 0 1-1.06-1.06L11.94 10 8.22 6.28a.75.75 0 0 1 0-1.06Z"
              />
            </svg>
          </span>
        </span>
      </Link>
    </div>
  )
}

export default GlowButton
