import type { ReactNode } from 'react'
import { Modal } from './Modal'

export interface ConfirmOptions {
  title: string
  body: ReactNode
  confirmLabel: string
  danger?: boolean
}

export function ConfirmDialog({ open, title, body, confirmLabel, danger = true, onResult }: ConfirmOptions & { open: boolean; onResult: (v: boolean) => void }) {
  return (
    <Modal
      open={open}
      onClose={() => onResult(false)}
      title={title}
      footer={
        <>
          <button className="btn btn-outline" onClick={() => onResult(false)} data-autofocus>Batal</button>
          <button className={danger ? 'btn btn-danger' : 'btn btn-primary'} onClick={() => onResult(true)}>{confirmLabel}</button>
        </>
      }
    >
      <div className="space-y-2 text-[13px] text-muted">{body}</div>
    </Modal>
  )
}
