import { useIsMobile } from '@/hooks/useMediaQuery'
import type { Address, Email, UserPrefs } from '@/types'
import { EmailItem } from './EmailItem'

interface Props {
  emails: Email[]
  prefs: UserPrefs
  addresses: Address[]
  showMailbox: boolean
  selected: Set<string>
  selecting: boolean
  activeId?: string
  onSelect: (id: string) => void
  onOpen: (e: Email) => void
  onStar: (e: Email) => void
}

export function EmailList({ emails, prefs, addresses, showMailbox, selected, selecting, activeId, onSelect, onOpen, onStar }: Props) {
  const mobile = useIsMobile()
  return (
    <ul className={mobile ? undefined : 'divide-y divide-line'}>
      {emails.map((e) => (
        <EmailItem
          key={e.id}
          email={e}
          prefs={prefs}
          mailbox={showMailbox ? addresses.find((a) => a.id === e.addressId) : undefined}
          selected={selected.has(e.id)}
          selecting={selecting}
          mobile={mobile}
          active={activeId === e.id}
          onSelect={() => onSelect(e.id)}
          onOpen={() => onOpen(e)}
          onStar={() => onStar(e)}
        />
      ))}
    </ul>
  )
}
