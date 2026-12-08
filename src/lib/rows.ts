import { toast } from 'sonner'
import { errText, supabase } from './supabase'

/** Optimistic-concurrency update: only applies if nobody changed the row since we read it. */
export async function updateRow(table: string, row: { id: string; version: number }, patch: Record<string, unknown>, reload: () => void) {
  const { data, error } = await supabase.from(table).update({ ...patch, version: row.version + 1 }).eq('id', row.id).eq('version', row.version).select('id')
  if (error) { toast.error(errText(error)); return false }
  if (!data?.length) { toast.warning('Someone else just changed this. Showing the latest version.'); reload(); return false }
  return true
}

export const toLocalInput = (iso: string | null) => {
  if (!iso) return ''
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
export const fromLocalInput = (v: string) => (v ? new Date(v).toISOString() : null)
export const shortDate = (iso: string) => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
export const localDay = (d = new Date()) => d.toLocaleDateString('en-CA')

/** Free OSM geocoding; failure just means no map pin. */
export async function geocode(q: string): Promise<{ lat: number; lng: number } | null> {
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`, { signal: AbortSignal.timeout(5000) })
    const [hit] = await r.json()
    return hit ? { lat: +hit.lat, lng: +hit.lon } : null
  } catch { return null }
}
