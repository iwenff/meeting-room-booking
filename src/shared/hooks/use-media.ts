import { useSyncExternalStore } from 'react'

const mobileQuery = '(max-width: 700px), (pointer: coarse)'
const subscribe = (notify: () => void) => {
  const media = matchMedia(mobileQuery)
  media.addEventListener('change', notify)
  return () => media.removeEventListener('change', notify)
}

export function useTouchLayout() {
  return useSyncExternalStore(subscribe, () => matchMedia(mobileQuery).matches, () => false)
}
