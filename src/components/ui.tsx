import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

export function Button({ variant = 'primary', className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'soft' | 'danger' }) {
  return <button {...p} className={cx(
    'inline-flex items-center justify-center gap-2 rounded-full px-4 h-11 text-sm font-semibold transition active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
    variant === 'primary' && 'bg-ink text-white hover:bg-ink/90',
    variant === 'soft' && 'bg-ink/5 hover:bg-ink/10',
    variant === 'ghost' && 'hover:bg-ink/5',
    variant === 'danger' && 'text-neg hover:bg-neg/10',
    className)} />
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: ReactNode }) {
  return <label className="block space-y-1.5"><span className="text-xs font-medium text-muted">{label}</span>{children}{hint && <span className="block text-xs text-muted">{hint}</span>}</label>
}

const inputCls = 'w-full h-11 rounded-xl border border-line bg-card px-3 text-[15px] outline-none focus:border-ink/40 focus:ring-4 focus:ring-ink/5'
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cx(inputCls, p.className)} />
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={cx(inputCls, p.className)} />

export const Card = ({ className, children }: { className?: string; children: ReactNode }) =>
  <div className={cx('rounded-[var(--radius-card)] bg-card border border-line p-4', className)}>{children}</div>

export const Empty = ({ icon, title, text, action }: { icon: string; title: string; text: string; action?: ReactNode }) =>
  <div className="text-center py-12 px-6"><div className="text-4xl mb-3">{icon}</div><p className="font-semibold">{title}</p><p className="text-sm text-muted mt-1 mb-4">{text}</p>{action}</div>

export const Skeleton = ({ className }: { className?: string }) => <div className={cx('animate-pulse rounded-xl bg-ink/5', className)} />

export const Avatar = ({ name, dim }: { name: string; dim?: boolean }) => {
  const hue = [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % 360
  return <span className={cx('inline-grid place-items-center size-9 shrink-0 rounded-full text-sm font-bold text-white', dim && 'opacity-40')}
    style={{ background: `oklch(0.68 0.14 ${hue})` }} aria-hidden>{name.slice(0, 1).toUpperCase()}</span>
}

/** Bottom sheet on mobile, centered dialog on desktop. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  if (!open) return null
  return <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" role="dialog" aria-modal aria-label={title}>
    <div className="absolute inset-0 bg-black/40 animate-[fade_.2s_ease-out]" onClick={onClose} />
    <div className="relative w-full sm:max-w-md max-h-[92dvh] overflow-y-auto bg-card rounded-t-3xl sm:rounded-3xl p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] animate-[up_.25s_cubic-bezier(.2,.8,.2,1)]">
      <div className="flex items-center justify-between mb-4"><h2 className="text-lg font-bold">{title}</h2>
        <button onClick={onClose} className="size-9 rounded-full hover:bg-ink/5" aria-label="Close">✕</button></div>
      {children}
    </div>
    <style>{'@keyframes fade{from{opacity:0}}@keyframes up{from{transform:translateY(24px);opacity:0}}'}</style>
  </div>
}
