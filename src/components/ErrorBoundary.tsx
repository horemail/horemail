import { Component, type ReactNode } from 'react'
import { TriangleAlert } from 'lucide-react'
import { EmptyState } from './display'

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <EmptyState icon={<TriangleAlert />} title="Halaman gagal dimuat" hint="Muat ulang halaman. Bila masih gagal, coba lagi sebentar lagi." action={<button className="btn btn-primary" onClick={() => location.reload()}>Muat ulang</button>} />
      </div>
    )
  }
}
