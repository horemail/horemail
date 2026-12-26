import { Badge } from '@/components/display'
import type { AccountStatus, ActivityStatus, Address } from '@/types'

export const UserStatusBadge = ({ status }: { status: AccountStatus }) => <Badge tone={status === 'active' ? 'success' : 'neutral'}>{status === 'active' ? 'Aktif' : 'Nonaktif'}</Badge>
export const AddressStatusBadge = ({ status }: { status: Address['status'] }) => <Badge tone={status === 'active' ? 'success' : 'danger'}>{status === 'active' ? 'Aktif' : 'Ditangguhkan'}</Badge>
export const ActivityStatusBadge = ({ status }: { status: ActivityStatus }) => (
  <Badge tone={status === 'success' ? 'success' : status === 'warning' ? 'warning' : 'danger'}>{status === 'success' ? 'Berhasil' : status === 'warning' ? 'Perhatian' : 'Gagal'}</Badge>
)
