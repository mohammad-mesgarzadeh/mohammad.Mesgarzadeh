import { Component, type ErrorInfo, type ReactNode } from 'react'
import { RouteLoadError } from '@/components/layout/RouteLoadError'

export class RouteErrorBoundary extends Component<
  { children: ReactNode; scope?: 'public' | 'admin' },
  { failed: boolean }
> {
  state = { failed: false }

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    if (import.meta.env.DEV) {
      console.error('Route failed to render', error, info)
    }
  }

  private handleRetry = () => {
    if (typeof window !== 'undefined') {
      window.location.reload()
    }
  }

  render() {
    if (this.state.failed) {
      return <RouteLoadError scope={this.props.scope ?? 'public'} onRetry={this.handleRetry} />
    }
    return this.props.children
  }
}
