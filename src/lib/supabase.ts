import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)

/** Guest login: anonymous Supabase session, kept on this device. */
export async function ensureSession() {
  const { data } = await supabase.auth.getSession()
  if (data.session) return data.session.user
  const { data: d, error } = await supabase.auth.signInAnonymously()
  if (error) throw error
  return d.user!
}

export const myName = () => localStorage.getItem('ts_name') ?? ''
export const setMyName = (n: string) => localStorage.setItem('ts_name', n.trim())

/** Postgres error → short human text. */
export const errText = (e: unknown) =>
  (e as { message?: string })?.message?.replace(/^conflict: /, '') ?? 'Something went wrong'
