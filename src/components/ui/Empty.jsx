// Building blocks for an "empty" message: shown where a list or picture
// would be, when there is nothing to show yet.
//
// Based on the shadcn/ui Empty component, Base UI version
// (https://ui.shadcn.com/docs/components/base/empty). They are plain styled
// boxes, so this is the same idea in plain JSX with our slate colours
// instead of shadcn's theme variables, and without the class-variance-
// authority package (EmptyMedia has one look here, the icon tile).
//
// Use it like this:
//   <Empty>
//     <EmptyHeader>
//       <EmptyMedia><Icon name="home" /></EmptyMedia>
//       <EmptyTitle>No projects yet</EmptyTitle>
//       <EmptyDescription>Start one and draw your first room.</EmptyDescription>
//     </EmptyHeader>
//     <EmptyContent><button>Create project</button></EmptyContent>
//   </Empty>

// the whole box, everything centred
export const Empty = ({ className = '', ...props }) => (
  <div
    className={
      'flex w-full min-w-0 flex-col items-center justify-center gap-4 rounded-lg p-12 text-center text-balance ' +
      className
    }
    {...props}
  />
)

// holds the picture, the title and the text
export const EmptyHeader = ({ className = '', ...props }) => (
  <div className={'flex max-w-sm flex-col items-center gap-2 ' + className} {...props} />
)

// the picture: an icon on a small rounded tile
export const EmptyMedia = ({ className = '', ...props }) => (
  <div
    className={
      'mb-2 flex size-12 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-slate-300 ' +
      className
    }
    {...props}
  />
)

export const EmptyTitle = ({ className = '', ...props }) => (
  <div className={'text-lg font-medium tracking-tight text-slate-100 ' + className} {...props} />
)

export const EmptyDescription = ({ className = '', ...props }) => (
  <div className={'text-sm/relaxed text-slate-400 ' + className} {...props} />
)

// the buttons under the text
export const EmptyContent = ({ className = '', ...props }) => (
  <div
    className={'flex w-full max-w-sm min-w-0 flex-col items-center gap-4 text-sm ' + className}
    {...props}
  />
)
