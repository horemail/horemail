import { Link } from 'react-router-dom'
import { ArrowRightLeft } from 'lucide-react'
import { usePreview } from '@/contexts/PreviewContext'
import { cx } from '@/utils/format'

export function PreviewSwitch({ to, label, className }: { to: string; label: string; className?: string }) {
  if (!usePreview()) return null
  return (
    <Link to={to} className={cx('flex items-center gap-2 rounded-lg border border-dashed border-current/30 px-2.5 py-2 text-xs font-semibold opacity-80 hover:opacity-100', className)}>
      <ArrowRightLeft className="size-3.5 shrink-0" />
      <span>{label} <span className="font-normal opacity-70">(khusus pratinjau)</span></span>
    </Link>
  )
}
