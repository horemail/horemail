import { backend } from '@backend'
import { useConfirm } from '@/contexts/ConfirmProvider'
import { useToast } from '@/contexts/ToastProvider'
import type { Folder, UserPrefs } from '@/types'
import { useAction } from './useAction'

/** Aksi email beserta konfirmasi, toast, dan tombol urungkan. Hasil false berarti batal atau gagal. */
export function useMailActions(prefs: UserPrefs) {
  const toast = useToast()
  const confirm = useConfirm()
  const run = useAction()

  const move = async (ids: string[], folder: Folder, message: string) => {
    if (folder === 'trash' && prefs.confirmDelete) {
      const ok = await confirm({ title: 'Pindahkan ke Trash?', body: `${ids.length} email akan dipindahkan.`, confirmLabel: 'Pindahkan' })
      if (!ok) return false
    }
    if (!(await run(() => backend.mail.move(ids, folder)))) return false
    toast.success(message, { label: 'Urungkan', run: () => void run(() => backend.mail.restore(ids)) })
    return true
  }

  return {
    archive: (ids: string[]) => move(ids, 'archive', `${ids.length} email diarsipkan.`),
    spam: (ids: string[]) => move(ids, 'spam', `${ids.length} email dipindahkan ke Spam.`),
    trash: (ids: string[]) => move(ids, 'trash', `${ids.length} email berhasil dihapus ke Trash.`),
    restore: (ids: string[]) => run(() => backend.mail.restore(ids), `${ids.length} email dikembalikan.`),
    destroy: async (ids: string[]) => {
      const ok = await confirm({ title: 'Hapus permanen?', body: `${ids.length} email akan dihapus dan tidak bisa dikembalikan.`, confirmLabel: 'Hapus permanen' })
      return ok && run(() => backend.mail.destroy(ids), `${ids.length} email berhasil dihapus.`)
    },
    read: (ids: string[], read: boolean) => run(() => backend.mail.setRead(ids, read)),
    star: (ids: string[], on: boolean) => run(() => backend.mail.setStar(ids, on)),
  }
}
