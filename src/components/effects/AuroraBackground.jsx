// AuroraBackground: slowly moving northern-lights colours behind a page, so
// the light theme is not a flat white. It is hidden in the dark theme.
//
// Based on the Aurora Background from Aceternity UI by Manu Arora (on
// 21st.dev), rewritten with plain CSS in AuroraBackground.css instead of
// long Tailwind classes, and made into a layer instead of a wrapper.
//
// Use it as the first child of an element with the "isolate" class. -z-10
// then puts it behind the content but in front of the element's own
// background colour. By default it fills the whole window (for a page that
// scrolls); with `contained` it only fills its parent, which must have
// position: relative (used behind the 2D plan).

import './AuroraBackground.css'

const AuroraBackground = ({ contained = false }) => {
  return (
    <div
      className={'aurora-background -z-10' + (contained ? ' aurora-background--contained' : '')}
      aria-hidden="true"
    >
      <div className="aurora-background__light" />
    </div>
  )
}

export default AuroraBackground
