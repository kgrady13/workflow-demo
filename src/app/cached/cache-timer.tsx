'use client'

import { useEffect, useState } from 'react'

export function CacheTimer({ timestamp }: { timestamp: number }) {
  const [elapsed, setElapsed] = useState(() =>
    Math.floor((Date.now() - timestamp) / 1000)
  )

  useEffect(() => {
    const interval = setInterval(
      () => setElapsed(Math.floor((Date.now() - timestamp) / 1000)),
      1000
    )
    return () => clearInterval(interval)
  }, [timestamp])

  const minutes = Math.floor(elapsed / 60)
  const seconds = elapsed % 60

  const display =
    minutes > 0 ? `${minutes}m ${seconds}s ago` : `${seconds}s ago`

  return (
    <span className="font-[family-name:var(--font-geist-mono)] text-sm tabular-nums text-neutral-500">
      {display}
    </span>
  )
}
