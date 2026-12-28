'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { deviceTimeZoneCookie, validTimeZone } from '@/lib/device-time-zone'

const TimeZoneContext = createContext<string | undefined>(undefined)

export function useDeviceTimeZone(fallback: string) {
  return useContext(TimeZoneContext) ?? fallback
}

export function DeviceTimeZone({ children }: { children: ReactNode }) {
  const router = useRouter()
  const [zone, setZone] = useState<string>()

  useEffect(() => {
    let saved: string | undefined
    let requested: string | undefined
    let saving = false
    let disposed = false

    async function persist() {
      if (saving || !requested || requested === saved || disposed) return
      const current = requested
      saving = true
      try {
        const response = await fetch('/api/profile/timezone', {
          method: 'PATCH', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ timezone: current }),
        })
        if (response.ok) saved = current
      } catch {
        // The visible timezone still comes from the device. Retry when online or focused.
      } finally {
        saving = false
        if (requested !== current) void persist()
      }
    }

    function sync() {
      const current = validTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone)
      if (!current) return
      setZone(current)
      const cookie = `${deviceTimeZoneCookie}=${encodeURIComponent(current)}`
      if (!document.cookie.split('; ').includes(cookie)) {
        document.cookie = `${cookie}; Path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`
        router.refresh()
      }
      requested = current
      void persist()
    }

    queueMicrotask(() => { if (!disposed) sync() })
    window.addEventListener('focus', sync)
    window.addEventListener('online', sync)
    window.addEventListener('pageshow', sync)
    const onVisible = () => { if (document.visibilityState === 'visible') sync() }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      disposed = true
      window.removeEventListener('focus', sync)
      window.removeEventListener('online', sync)
      window.removeEventListener('pageshow', sync)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [router])

  return <TimeZoneContext.Provider value={zone}>{children}</TimeZoneContext.Provider>
}
