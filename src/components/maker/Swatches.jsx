// The ready-made colours of a material as round buttons, and the browser's
// own colour picker for any other one.

const Swatches = ({ choices, value, onChange, label }) => (
  <div className="flex flex-wrap items-center gap-1.5">
    {choices.map(([name, color]) => (
      <button
        key={color}
        type="button"
        title={name}
        aria-label={`${label}: ${name}`}
        aria-pressed={color === value}
        onClick={() => onChange(color)}
        style={{ backgroundColor: color }}
        className={
          'h-6 w-6 rounded-full border-2 transition-transform hover:scale-110 ' +
          (color === value ? 'border-brand-400 ring-2 ring-brand-400/40' : 'border-slate-700 hover:border-slate-400')
        }
      />
    ))}
    <input
      type="color"
      title="Any other colour"
      aria-label={`${label}: any other colour`}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-6 w-8 cursor-pointer rounded border border-slate-700 bg-transparent"
    />
  </div>
)

export default Swatches
