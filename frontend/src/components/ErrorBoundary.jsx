import React from 'react'

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected UI error' }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen aurora-bg flex items-center justify-center p-6 text-[var(--text)]">
          <div className="glass-card max-w-md w-full p-6 space-y-4">
            <h1 className="font-display text-xl font-bold text-[var(--danger)]">
              Something went wrong
            </h1>
            <p className="text-sm text-[var(--muted)]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="aurora-btn px-4 py-2 rounded-xl text-sm font-bold"
            >
              Reload App
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
