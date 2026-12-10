// The one toast manager of the app (see components/ui/Toast.jsx).
//
// Importing it is enough to show a toast, no hook or context needed, so it
// also works outside components:
//   toast.add({ type: 'success', title: 'Saved', description: '...' })
// type picks the icon: 'success' or 'error'. description is optional.
//
// It is in its own file because a component file should only export
// components (React's fast refresh needs that to update them in place).

import { Toast } from '@base-ui/react/toast'

const toast = Toast.createToastManager()

export default toast
