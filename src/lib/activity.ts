import type { ActivityType } from '@/types'

export const activityLabels: Record<ActivityType, string> = {
  login: 'Login',
  logout: 'Logout',
  register: 'Registrasi',
  address_add: 'Tambah alamat',
  address_delete: 'Hapus alamat',
  address_update: 'Ubah alamat',
  password_change: 'Ubah password',
  settings_change: 'Ubah pengaturan',
  email_send: 'Kirim email',
  admin_user: 'Admin: pengguna',
  admin_address: 'Admin: alamat',
  admin_settings: 'Admin: pengaturan',
}
