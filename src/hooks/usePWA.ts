import { useEffect, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
interface InstallEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: string }>
}
export function usePWA() {
  const [online, setOnline] = useState(navigator.onLine)
  const [installEvent, setInstallEvent] = useState<InstallEvent | null>(null)
  const [registrationError, setRegistrationError] = useState(false)
  const [cached, setCached] = useState(false)
  const {
    offlineReady: [offlineReady],
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisterError() {
      setRegistrationError(true)
    },
  })
  useEffect(() => {
    let active = true
    if (import.meta.env.PROD && 'serviceWorker' in navigator) {
      void navigator.serviceWorker.ready.then(() => {
        if (active) setCached(true)
      })
    }
    const connection = () => setOnline(navigator.onLine)
    const install = (event: Event) => {
      event.preventDefault()
      setInstallEvent(event as InstallEvent)
    }
    const installed = () => setInstallEvent(null)
    window.addEventListener('online', connection)
    window.addEventListener('offline', connection)
    window.addEventListener('beforeinstallprompt', install)
    window.addEventListener('appinstalled', installed)
    return () => {
      active = false
      window.removeEventListener('online', connection)
      window.removeEventListener('offline', connection)
      window.removeEventListener('beforeinstallprompt', install)
      window.removeEventListener('appinstalled', installed)
    }
  }, [])
  const install = async () => {
    if (!installEvent) return false
    await installEvent.prompt()
    await installEvent.userChoice
    setInstallEvent(null)
    return true
  }
  return {
    online,
    offlineReady: offlineReady || cached,
    needRefresh,
    registrationError,
    install,
    updateServiceWorker,
  }
}
