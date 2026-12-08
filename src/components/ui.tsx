import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'
import { ArrowRight, Plus, X, type LucideIcon } from 'lucide-react'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

type BtnVariant = 'primary' | 'accent' | 'soft' | 'ghost' | 'danger'
export function Button({ variant = 'primary', className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant }) {
  return <button {...p} className={cx(
    'inline-flex items-center justify-center gap-2 rounded-full px-5 h-11 text-sm font-medium transition duration-150 ease-out active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
    variant === 'primary' && 'bg-ink text-white hover:bg-ink/90',
    variant === 'accent' && 'bg-accent text-ink hover:brightness-95',
    variant === 'soft' && 'bg-surface hover:bg-line',
    variant === 'ghost' && 'hover:bg-surface',
    variant === 'danger' && 'text-neg hover:bg-neg/10',
    className)} />
}

/** DESIGN.md "Pill button": surface pill with yellow + circle. */
export const PillButton = ({ children, className, ...p }: ButtonHTMLAttributes<HTMLButtonElement>) =>
  <button {...p} className={cx('inline-flex items-center gap-2 rounded-full bg-surface pl-1.5 pr-4 h-10 text-sm font-medium active:scale-[0.97] transition hover:bg-line', className)}>
    <span className="grid place-items-center size-7 rounded-full bg-accent"><Plus size={16} strokeWidth={2} /></span>{children}</button>

/** DESIGN.md "CTA (Next step)". */
export const CtaButton = ({ children, className, ...p }: ButtonHTMLAttributes<HTMLButtonElement>) =>
  <button {...p} className={cx('relative w-full h-[60px] rounded-full bg-accent-soft text-base font-medium active:scale-[0.98] transition disabled:opacity-60', className)}>
    <span className="absolute left-1 top-1 grid place-items-center size-[52px] rounded-full bg-ink text-white"><ArrowRight size={20} strokeWidth={1.75} /></span>{children}</button>

export function IconCircle({ icon: Icon, color, size = 36, className }: { icon: LucideIcon; color: string; size?: number; className?: string }) {
  return <span className={cx('inline-grid place-items-center shrink-0 rounded-full', color, color === 'bg-yellow' || color === 'bg-accent' ? 'text-ink' : 'text-white', className)}
    style={{ width: size, height: size }} aria-hidden><Icon size={Math.round(size * 0.5)} strokeWidth={1.75} /></span>
}

export function Chip({ icon, color, selected, children, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { icon: LucideIcon; color: string; selected?: boolean }) {
  return <button type="button" {...p} className={cx('inline-flex items-center gap-2 rounded-full pl-1 pr-4 h-11 text-sm transition active:scale-[0.97] shadow-soft',
    selected ? 'bg-ink text-white' : 'bg-card hover:bg-surface')}><IconCircle icon={icon} color={color} />{children}</button>
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: ReactNode }) {
  return <label className="block space-y-1.5"><span className="text-xs text-muted">{label}</span>{children}{hint && <span className="block text-xs text-muted">{hint}</span>}</label>
}

const inputCls = 'w-full h-12 rounded-[18px] bg-surface px-4 text-[15px] outline-none border border-transparent focus:border-ink/20 focus:bg-card transition'
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cx(inputCls, p.className)} />
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={cx(inputCls, 'appearance-none', p.className)} />

export const Card = ({ className, children }: { className?: string; children: ReactNode }) =>
  <div className={cx('rounded-[28px] bg-card p-5 shadow-soft', className)}>{children}</div>

export const SectionTitle = ({ children, action }: { children: ReactNode; action?: ReactNode }) =>
  <div className="flex items-center justify-between mb-3"><h2 className="text-lg font-medium">{children}</h2>{action}</div>

export const Empty = ({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text: string; action?: ReactNode }) =>
  <div className="text-center py-12 px-6"><IconCircle icon={Icon} color="bg-accent" size={64} className="mb-4" /><p className="font-medium">{title}</p>
    <p className="text-sm text-muted mt-1 mb-5">{text}</p>{action}</div>

export const Skeleton = ({ className }: { className?: string }) => <div className={cx('animate-pulse rounded-[18px] bg-card/70', className)} />

const PASTELS = ['bg-teal', 'bg-orange', 'bg-purple', 'bg-pink', 'bg-yellow']
export const Avatar = ({ name, dim, size = 40 }: { name: string; dim?: boolean; size?: number }) => {
  const c = PASTELS[[...name].reduce((a, ch) => a + ch.charCodeAt(0), 0) % PASTELS.length]
  return <span className={cx('inline-grid place-items-center shrink-0 rounded-full font-medium', c, c === 'bg-yellow' ? 'text-ink' : 'text-white', dim && 'opacity-40')}
    style={{ width: size, height: size, fontSize: size * 0.4 }} aria-hidden>{name.slice(0, 1).toUpperCase()}</span>
}

/** Bottom sheet on mobile, centered dialog on desktop. */
export function Sheet({ open, onClose, title, children, tone = 'card' }: { open: boolean; onClose: () => void; title: string; children: ReactNode; tone?: 'card' | 'accent' }) {
  if (!open) return null
  return <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" role="dialog" aria-modal aria-label={title}>
    <div className="absolute inset-0 bg-ink/40 animate-[fade_.2s_ease-out]" onClick={onClose} />
    <div className={cx('relative w-full sm:max-w-md max-h-[92dvh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] animate-[up_.25s_cubic-bezier(.2,.8,.2,1)]', tone === 'accent' ? 'bg-accent' : 'bg-card')}>
      <div className={cx('mx-auto mb-3 h-1 w-10 rounded-full sm:hidden', tone === 'accent' ? 'bg-ink/15' : 'bg-surface')} />
      <div className="relative flex items-center justify-center mb-5 h-10">
        <h2 className="text-lg font-medium">{title}</h2>
        <button onClick={onClose} className="absolute right-0 grid place-items-center size-10 rounded-full hover:bg-ink/5" aria-label="Close"><X size={20} strokeWidth={1.75} /></button>
      </div>
      {children}
    </div>
    <style>{'@keyframes fade{from{opacity:0}}@keyframes up{from{transform:translateY(24px);opacity:0}}'}</style>
  </div>
}
