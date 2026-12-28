// The layouts the planner found, each as a small plan. A click shows it.
//
//   options   [{ design, score }]
//   picked    which one is shown now

import PlanView from './PlanView.jsx'

const OptionCards = ({ options, picked, onPick }) => (
  <>
    <div className="hidden gap-2 sm:flex" role="group" aria-label="Layouts">
      {options.map(({ design, score }, i) => (
        <button
          key={i}
          type="button"
          aria-pressed={i === picked}
          onClick={() => onPick(i)}
          className="studio-float group w-28 p-1.5 text-left transition-transform hover:-translate-y-0.5 aria-pressed:border-brand-500"
        >
          <span className="block h-20">
            <PlanView design={design} names={false} />
          </span>
          <span className="mt-1 flex justify-between px-1 text-xs font-medium text-slate-400 group-aria-pressed:text-brand-300">
            Option {i + 1}
            <span className="tabular-nums">{score}</span>
          </span>
        </button>
      ))}
    </div>
    {/* a phone has no space for pictures over the picture */}
    <div className="studio-float flex p-1 sm:hidden" role="group" aria-label="Layouts">
      {options.map((_, i) => (
        <button
          key={i}
          type="button"
          aria-pressed={i === picked}
          aria-label={`Option ${i + 1}`}
          onClick={() => onPick(i)}
          className="h-8 w-8 rounded-xl text-sm font-semibold text-slate-300 aria-pressed:bg-(image:--brass) aria-pressed:text-ink"
        >
          {i + 1}
        </button>
      ))}
    </div>
  </>
)

export default OptionCards
