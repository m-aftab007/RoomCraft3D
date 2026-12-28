// A safety net for the whole app. If something breaks while a page is drawn
// (a bug, or a page's code that fails to download after the site was
// updated), React would leave a blank white screen. This catches the error
// and shows a short message with a way out instead.
//
// fallback is shown instead of that message, for a part of a page that the
// rest can do without.
//
// It has to be a class: catching errors while drawing (getDerivedStateFromError)
// is the one thing React only offers to class components, not to hooks.

import { Component } from 'react'

class ErrorBoundary extends Component {
  state = { failed: false }

  // called by React when a page below this one throws while drawing
  static getDerivedStateFromError() {
    return { failed: true }
  }

  // the details stay in the browser console, for whoever is debugging
  componentDidCatch(error, info) {
    console.error('Page crashed:', error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    if (this.props.fallback !== undefined) return this.props.fallback

    // plain links (not React Router) on purpose: a full page load starts the
    // app fresh, without whatever broke it
    return (
      <main className="themed app-backdrop flex min-h-screen items-center justify-center px-6 text-center">
        <div className="max-w-sm">
          <h1 className="text-2xl font-bold text-white">Something went wrong</h1>
          <p className="mt-3 text-slate-400">
            This page ran into a problem. Reloading usually fixes it. Anything you saved is safe in your account.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="cursor-pointer rounded-lg bg-brand-500 px-5 py-2.5 font-semibold text-ink"
            >
              Reload page
            </button>
            <a href="/" className="rounded-lg border border-slate-700 px-5 py-2.5 font-semibold text-slate-200">
              Go to home
            </a>
          </div>
        </div>
      </main>
    )
  }
}

export default ErrorBoundary
