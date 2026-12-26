import { useBackendState } from './useDb'

export function useCurrentUser() {
  const { data, userId } = useBackendState()
  return data.users.find((u) => u.id === userId && u.status === 'active')
}
