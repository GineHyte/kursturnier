'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

/**
 * Re-fetches the server data while the tab is visible. Also marks the first paint
 * as done, so that lanes that move on a refresh do not replay their animation.
 * Pages without lanes pass `markPainted={false}`, so the ranking still animates when visited later.
 */
export function AutoRefresh({ seconds = 30, markPainted = true }: { seconds?: number; markPainted?: boolean }) {
  const router = useRouter()

  useEffect(() => {
    const painted = markPainted
      ? setTimeout(() => {
          document.documentElement.dataset.painted = 'true'
        }, 1200)
      : undefined

    let last = Date.now()
    async function refresh() {
      if (document.visibilityState !== 'visible') return
      last = Date.now()
      try {
        // Only refresh if the server answers: a flaky hall Wi-Fi must not replace the page with an error.
        const response = await fetch('/api/health', { cache: 'no-store' })
        if (response.ok) router.refresh()
      } catch {
        // Keep showing the last data.
      }
    }
    const timer = setInterval(refresh, seconds * 1000)
    function onVisible() {
      if (Date.now() - last >= seconds * 1000) void refresh()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearTimeout(painted)
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [router, seconds, markPainted])

  return null
}
