import { Component, type ReactNode } from 'react'
/** Keeps one failing view from taking down the app. Resets when `k` changes. */
export class ErrorBoundary extends Component<{ children: ReactNode; k?: string; fallback?: (retry: () => void, e: Error) => ReactNode }, { e: Error | null }> {
  state: { e: Error | null } = { e: null }
  static getDerivedStateFromError(e: Error) { return { e } }
  componentDidUpdate(p: { k?: string }) { if (p.k !== this.props.k && this.state.e) this.setState({ e: null }) }
  render() {
    const { e } = this.state, retry = () => this.setState({ e: null })
    if (!e) return this.props.children
    return this.props.fallback?.(retry, e) ?? (
      <div role="alert" className="grid h-full place-items-center p-8 text-center"><div className="max-w-sm"><h2 className="text-xl">This view could not be drawn</h2><p className="mt-2 text-muted">Your progress is safe. Try again, or choose another concept.</p><button className="btn mt-4" onClick={retry}>Try again</button></div></div>
    )
  }
}
