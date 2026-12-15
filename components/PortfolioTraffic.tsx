'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'

export default function PortfolioTraffic() {
  const pathname = usePathname()
  const visit = useRef<{ path: string; source: string; read: boolean } | null>(null)

  useEffect(() => {
    if (!/^\/(fr|en)(\/blog(\/[a-z0-9-]+)?)?$/.test(pathname) ||
        navigator.doNotTrack === '1' ||
        ('globalPrivacyControl' in navigator && navigator.globalPrivacyControl === true)) return

    const send = (event: 'view' | 'read', source: string) => {
      void fetch('/api/traffic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event, path: pathname, source }),
        keepalive: true
      }).catch(() => undefined)
    }

    if (visit.current?.path !== pathname) {
      let source = visit.current ? 'internal' : 'direct'
      if (!visit.current && document.referrer) {
        try {
          const referrer = new URL(document.referrer)
          source = referrer.origin === location.origin ? 'internal' : referrer.hostname
        } catch {
          // A malformed referrer does not prevent anonymous counting.
        }
      }
      visit.current = { path: pathname, source, read: false }
      send('view', source)
    }

    const current = visit.current
    const end = document.querySelector('[data-reading-end]')
    if (!end || current.read) return
    const observer = new IntersectionObserver(entries => {
      if (current.read || !entries.some(entry => entry.isIntersecting)) return
      current.read = true
      send('read', current.source)
      observer.disconnect()
    })
    observer.observe(end)
    return () => observer.disconnect()
  }, [pathname])

  return null
}
