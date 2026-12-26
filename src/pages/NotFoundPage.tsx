import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { EmptyState } from '@/components/display'

export default function NotFoundPage({ home }: { home: string }) {
  return (
    <div className="flex min-h-[70dvh] items-center justify-center">
      <EmptyState icon={<Compass />} title="Halaman tidak ditemukan" hint="Alamat halaman ini tidak ada." action={<Link to={home} className="btn btn-primary">Kembali</Link>} />
    </div>
  )
}
