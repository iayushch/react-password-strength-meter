import { useSyncExternalStore } from 'react'
import { PasswordStrength, PasswordStrengthWeb } from './password-strength'

const wide = window.matchMedia('(min-width: 1000px)')
const subscribe = (onChange: () => void) => {
  wide.addEventListener('change', onChange)
  return () => wide.removeEventListener('change', onChange)
}

/** The full page on wide screens, the card on narrow ones. */
export function App() {
  const isWide = useSyncExternalStore(subscribe, () => wide.matches)
  return (
    <div style={{ minHeight: '100%', display: 'grid', placeItems: 'center', padding: 24 }}>
      {isWide ? <PasswordStrengthWeb /> : <PasswordStrength />}
    </div>
  )
}
