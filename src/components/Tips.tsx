import { useEffect, useState } from 'react'
import { Sheet, Skeleton } from './ui'
import type { Stop } from '../lib/types'

/** AI suggestions only (Gemini via /api/suggest). Never used for money. */
export default function Tips({ stop, next, onClose }: { stop: Stop | null; next?: Stop | null; onClose: () => void }) {
  const [text, setText] = useState<string | null>(null)
  useEffect(() => {
    if (!stop) return
    setText(null)
    const q = new URLSearchParams({ place: stop.name, ...(next ? { next: next.name, mode: next.mode_from_prev ?? 'car' } : {}) })
    fetch(`/api/suggest?${q}`, { signal: AbortSignal.timeout(20000) })
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(d => setText(d.text))
      .catch(() => setText('Tips are not available right now. Try again in a minute.'))
  }, [stop, next])
  return <Sheet open={!!stop} onClose={onClose} title={`✨ ${stop?.name ?? ''} tips`}>
    {text === null ? <div className="space-y-2"><Skeleton className="h-4" /><Skeleton className="h-4 w-4/5" /><Skeleton className="h-4 w-3/5" /></div>
      : <div className="text-sm leading-relaxed whitespace-pre-line">{text}</div>}
    <p className="text-[11px] text-muted mt-4">AI suggestions by Gemini. Check before you go.</p>
  </Sheet>
}
