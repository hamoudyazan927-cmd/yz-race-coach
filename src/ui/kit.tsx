import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { go } from '../state/router';
import { Icon, type IconName } from './icons';

type Kind = 'primary' | 'soft' | 'ghost' | 'danger' | 'calm';
const KIND: Record<Kind, string> = {
  primary: 'bg-accent text-on-accent', soft: 'bg-bg text-ink border border-line', ghost: 'text-ink', danger: 'bg-danger-soft text-danger', calm: 'bg-calm-soft text-calm',
};
export function Button({ kind = 'primary', big, className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: Kind; big?: boolean }) {
  return <button type="button" {...p} className={`inline-flex items-center justify-center gap-2 rounded-2xl font-semibold transition active:scale-[.98] disabled:opacity-45 disabled:active:scale-100 ${big ? 'min-h-16 px-6 text-lg' : 'min-h-12 px-5'} ${KIND[kind]} ${className}`} />;
}
export const Card = ({ children, className = '' }: { children: ReactNode; className?: string }) => <section className={`rounded-3xl bg-card p-5 ${className}`}>{children}</section>;
export const H2 = ({ children }: { children: ReactNode }) => <h2 className="text-lg font-bold">{children}</h2>;
export const Num = ({ children, className = '' }: { children: ReactNode; className?: string }) => <span className={`num ${className}`}>{children}</span>;

export function Page({ title, back, action, children }: { title: string; back?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <motion.main initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }} className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 pb-32 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
      <header className="flex min-h-12 items-center gap-2">
        {back !== undefined && <button type="button" aria-label="رجوع" onClick={() => go(back)} className="-ms-2 grid size-12 place-items-center rounded-full"><Icon name="back" /></button>}
        <h1 className="grow text-2xl font-bold">{title}</h1>{action}
      </header>
      {children}
    </motion.main>
  );
}
export function Notice({ tone = 'warn', icon = 'info', children }: { tone?: 'warn' | 'danger' | 'calm'; icon?: IconName; children: ReactNode }) {
  const c = { warn: 'bg-warn-soft text-warn-ink', danger: 'bg-danger-soft text-danger', calm: 'bg-calm-soft text-calm' }[tone];
  return <div role={tone === 'danger' ? 'alert' : undefined} className={`flex gap-3 rounded-2xl p-4 text-sm leading-7 ${c}`}><Icon name={icon} className="mt-0.5 shrink-0" /><div className="min-w-0 grow">{children}</div></div>;
}
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null), id = useId();
  const close = useRef(onClose); close.current = onClose;
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close.current();
      if (e.key !== 'Tab') return;
      const f = [...(ref.current?.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input,select') ?? [])], a = f[0], z = f.at(-1);
      if (e.shiftKey && (document.activeElement === a || document.activeElement === ref.current)) { e.preventDefault(); z?.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a?.focus(); }
    };
    document.addEventListener('keydown', key); document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = ''; prev?.focus?.(); };
  }, [open]);
  return (
    <AnimatePresence>{open && (
      <motion.div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
        <motion.div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={id} onClick={(e) => e.stopPropagation()} initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 32, stiffness: 340 }}
          className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-card p-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] outline-none">
          <h2 id={id} className="mb-4 text-xl font-bold">{title}</h2>{children}
        </motion.div>
      </motion.div>)}
    </AnimatePresence>
  );
}
export function Scale({ label, value, onChange, low, high }: { label: string; value: number | null; onChange: (n: number) => void; low: string; high: string }) {
  return (
    <fieldset><legend className="mb-2 font-semibold">{label}</legend>
      <div dir="ltr" className="grid grid-cols-6 gap-1.5 min-[420px]:grid-cols-11">
        {Array.from({ length: 11 }, (_, i) => <button type="button" key={i} aria-label={`${label}: ${i}`} aria-pressed={value === i} onClick={() => onChange(i)} className={`num min-h-12 rounded-xl text-lg font-semibold ${value === i ? 'bg-accent text-on-accent' : 'bg-bg'}`}>{i}</button>)}
      </div>
      <p className="mt-1.5 text-xs text-mute"><Num>0</Num> {low}، <Num>10</Num> {high}</p>
    </fieldset>
  );
}
export function Choice<T extends string | number>({ label, options, value, onChange, cols = 1, hideLabel }: { label: string; options: readonly { v: T; label: string }[]; value: T | null; onChange: (v: T) => void; cols?: 1 | 2 | 3; hideLabel?: boolean }) {
  return (
    <fieldset><legend className={hideLabel ? 'sr-only' : 'mb-2 font-semibold'}>{label}</legend>
      <div className={`grid gap-2 ${{ 1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-3' }[cols]}`}>
        {options.map((o) => <button type="button" key={o.v} aria-pressed={value === o.v} onClick={() => onChange(o.v)} className={`min-h-12 rounded-xl border px-3 py-2 font-medium ${value === o.v ? 'border-accent bg-accent text-on-accent' : 'border-line bg-bg'}`}>{o.label}</button>)}
      </div>
    </fieldset>
  );
}
export function Toggle({ label, hint, on, onChange }: { label: string; hint?: string; on: boolean; onChange: (b: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex min-h-14 w-full items-center gap-3 text-start">
      <span className="grow"><span className="block font-medium">{label}</span>{hint && <span className="block text-sm text-mute">{hint}</span>}</span>
      <span className={`flex h-8 w-13 shrink-0 items-center rounded-full p-1 transition ${on ? 'justify-end bg-accent' : 'justify-start bg-line'}`}><span className="size-6 rounded-full bg-white" /></span>
    </button>
  );
}
export function Field({ label, unit, value, onChange, error, type = 'text', mode = 'decimal', placeholder }: { label: string; unit?: string; value: string; onChange: (v: string) => void; error?: string | null; type?: string; mode?: 'decimal' | 'text' | 'numeric'; placeholder?: string }) {
  const id = useId();
  return (
    <div><label htmlFor={id} className="mb-1.5 block font-medium">{label}{unit && <span className="text-sm font-normal text-mute"> ({unit})</span>}</label>
      <input id={id} type={type} inputMode={type === 'text' ? mode : undefined} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} aria-describedby={error ? id + 'e' : undefined}
        className={`min-h-12 w-full min-w-0 appearance-none rounded-xl border bg-bg px-4 text-start ${error ? 'border-danger' : 'border-line'}`} />
      {error && <p id={id + 'e'} className="mt-1 text-sm text-danger">{error}</p>}
    </div>
  );
}
