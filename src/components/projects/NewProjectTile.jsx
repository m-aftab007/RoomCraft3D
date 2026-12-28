// The first tile of the My Projects grid: a dashed card with a +, so
// starting a project is always one obvious click away, and a page with only
// one or two projects does not look empty.

import Icon from '../Icon.jsx'

const NewProjectTile = ({ onClick }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex min-h-56 flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-slate-700 text-slate-400 transition duration-300 hover:-translate-y-1 hover:border-brand-500/60 hover:bg-brand-500/5 hover:text-slate-100"
    >
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-linear-to-br from-brand-200 to-brand-500 text-ink shadow-lg shadow-brand-500/30 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-90">
        <Icon name="plus" className="h-6 w-6" />
      </span>
      <span className="font-semibold">New project</span>
      <span className="text-xs text-slate-500">Blank, from a room shape, or in words</span>
    </button>
  )
}

export default NewProjectTile
