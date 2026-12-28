// One titled part of the panel that changes a model

const Section = ({ title, children }) => (
  <section className="border-t border-slate-800 px-4 py-3.5 first:border-t-0">
    <h3 className="mb-2.5 text-xs font-semibold tracking-[0.12em] text-slate-300 uppercase">{title}</h3>
    {children}
  </section>
)

export default Section
