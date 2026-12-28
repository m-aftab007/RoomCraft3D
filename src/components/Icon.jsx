// One small component for every icon in the app.
//
// Each icon is a single SVG path drawn on a 24x24 grid. Keeping the paths in
// one object means a component only writes <Icon name="sun" /> and we avoid
// installing an icon library for a dozen icons.
// The icon takes the text colour of its parent (stroke="currentColor"),
// so it is coloured with normal Tailwind text classes.

const paths = {
  pencil: 'M4 20l4-1L19 8l-3-3L5 16l-1 4z',
  sofa: 'M5 11V8a2 2 0 012-2h10a2 2 0 012 2v3M3 12a2 2 0 014 0v3h10v-3a2 2 0 014 0v5H3v-5zM6 17v2M18 17v2',
  cube: 'M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3zM12 12l8-4.5M12 12v9M12 12L4 7.5',
  sync: 'M4 12a8 8 0 0114-5l2 2M20 5v4h-4M20 12a8 8 0 01-14 5l-2-2M4 19v-4h4',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  drop: 'M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.5 6-11 6-11z',
  sun: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19',
  share: 'M12 15V4M8 8l4-4 4 4M5 13v6h14v-6',
  download: 'M12 4v11M8 11l4 4 4-4M5 19h14',
  check: 'M5 12l4 4 10-10',
  play: 'M8 5v14l11-7z',
  arrow: 'M5 12h14M13 6l6 6-6 6',

  // editor workspace
  chevronLeft: 'M15 6l-6 6 6 6',
  chevronRight: 'M9 6l6 6-6 6',
  chevronDown: 'M6 9l6 6 6-6',
  undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3',
  redo: 'M15 14l5-5-5-5M20 9H10a6 6 0 000 12h3',
  moon: 'M20 14a8 8 0 01-10-10 8 8 0 1010 10z',
  cloud: 'M7 18a4 4 0 010-8 5 5 0 019.6-1.5A4.5 4.5 0 0117 18H7z',
  home: 'M3 11l9-7 9 7M5 10v9h14v-9',
  minus: 'M5 12h14',
  plus: 'M12 5v14M5 12h14',
  fit: 'M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4',
  compass: 'M12 7a2 2 0 100-4 2 2 0 000 4zM11 7L6 20M13 7l5 13',
  wall: 'M3 6h18v12H3zM3 12h18M9 6v6M15 12v6',
  door: 'M6 21V3h12v18M4 21h16M14 12v1',
  window: 'M4 4h16v16H4zM12 4v16M4 12h16',
  select: 'M5 3l14 8-6 2-2 6z',
  hand: 'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3',
  rotate: 'M20 12a8 8 0 11-3-6.2M20 4v5h-5',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  pin: 'M9 4h6M10 4v6l-3 4h10l-3-4V4M12 14v6',
  close: 'M6 6l12 12M18 6L6 18',
  wand: 'M4 20L15 9M13 7l4 4M19 3v4M17 5h4M8 3v3M6.5 4.5h3M19 14v3M17.5 15.5h3',
  bookmark: 'M6 4h12v17l-6-4.5L6 21z',
  alert: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 8v5M12 16v.01',
  logIn: 'M10 17l5-5-5-5M15 12H3M14 4h5v16h-5',
  logOut: 'M14 17l5-5-5-5M19 12H8M10 4H5v16h5',
  checkCircle: 'M12 3a9 9 0 100 18 9 9 0 000-18zM8 12l3 3 5-6',

  // editor extras
  tag: 'M20.6 13.4l-7.2 7.2a2 2 0 01-2.8 0L3 13V3h10l7.6 7.6a2 2 0 010 2.8zM7.5 7.5h.01',
  ruler: 'M3 16L16 3l5 5L8 21zM7 12l2 2M10 9l2 2M13 6l2 2',
  keyboard: 'M3 6h18v12H3zM7 10h.01M11 10h.01M15 10h.01M7 14h10',
  search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4',
  copy: 'M8 8h11v11H8zM5 16V5h11',
  walk: 'M13 5a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM9 21l3-7 3 3v4M7 11l3-4 4 1 2 3',

  // log in / sign up fields
  mail: 'M4 6h16v12H4zM4 7l8 6 8-6',
  lock: 'M6 11h12v9H6zM8 11V8a4 4 0 018 0v3',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 20a8 8 0 0116 0',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15.5 9.5h.01',
  camera: 'M4 8h4l2-3h4l2 3h4v11H4zM12 16.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7z',
  chat: 'M4 5h16v11H11l-4 4v-4H4zM8 9h8M8 12h5',
  send: 'M4 12l16-8-6 16-3-6-7-2zM11 14l9-10',
  mic: 'M12 3a3 3 0 013 3v5a3 3 0 01-6 0V6a3 3 0 013-3zM6 11a6 6 0 0012 0M12 17v4M9 21h6',
  link: 'M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1',

  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z',
  eyeOff:
    'M3 3l18 18M10.6 5.1A10 10 0 0112 5c6.5 0 10 7 10 7a17 17 0 01-3.2 4.2M6.6 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7a9.8 9.8 0 005.4-1.6M9.9 9.9a3 3 0 004.2 4.2',
}

const Icon = ({ name, className = 'h-5 w-5' }) => {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  )
}

export default Icon
