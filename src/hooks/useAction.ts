import { useCallback } from 'react'
import { useToast } from '@/contexts/ToastProvider'
import { errorMessage } from '@/utils/errors'

/** Jalankan operasi ke sumber data; kegagalan selalu tampil sebagai toast. Hasilnya true bila berhasil. */
export function useAction() {
  const toast = useToast()
  return useCallback(
    async (action: () => Promise<unknown>, success?: string) => {
      try {
        await action()
        if (success) toast.success(success)
        return true
      } catch (e) {
        toast.error(errorMessage(e))
        return false
      }
    },
    [toast],
  )
}
