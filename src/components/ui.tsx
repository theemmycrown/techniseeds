import { createContext, useCallback, useContext, useEffect, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { CheckCircle2, Monitor, Moon, Sun, X } from 'lucide-react';
import { setTheme, useTheme, type ThemeChoice } from '../lib/theme';

// ---------- Buttons ----------

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md';
const variants: Record<Variant, string> = {
  primary: 'bg-[linear-gradient(180deg,#0a9549,#007a39)] text-white shadow-[0_1px_0_rgba(255,255,255,.2)_inset,0_2px_6px_-1px_rgba(6,63,32,.35)] hover:brightness-110 active:brightness-95',
  secondary: 'bg-surface text-ink-2 border border-line shadow-[0_1px_2px_rgba(22,33,27,.05)] hover:bg-canvas hover:text-ink',
  ghost: 'text-muted hover:bg-line-2 hover:text-ink',
  danger: 'bg-red-600 text-white shadow-sm hover:bg-red-700',
};
const sizes: Record<Size, string> = { sm: 'h-8 px-3 text-[11px] gap-1.5', md: 'h-10 px-4 text-[11.5px] gap-2' };

export function Button({ variant = 'primary', size = 'md', className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return (
    <button
      type="button"
      {...p}
      className={`inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-[10px] font-semibold tracking-[0.1em] transition-colors disabled:pointer-events-none disabled:opacity-45 [&_svg]:h-4 [&_svg]:w-4 [&_svg]:shrink-0 ${sizes[size]} ${variants[variant]} ${className}`}
    />
  );
}

export function IconButton({ label, className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...p}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-md text-faint transition-colors hover:bg-line-2 hover:text-ink [&_svg]:h-4 [&_svg]:w-4 ${className}`}
    />
  );
}

// ---------- Surfaces ----------

export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`relative panel-shadow rounded-2xl border border-line/80 bg-surface shadow-[0_1px_2px_rgba(16,40,26,.04),0_12px_32px_-16px_rgba(16,40,26,.14)] ${className}`}>{children}</section>;
}

export function PanelHeader({ title, description, action }: { title: ReactNode; description?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line-2 px-6 py-4">
      <div className="min-w-0">
        <h2 className="text-[13px] font-bold tracking-[0.1em] text-ink">{title}</h2>
        {description && <p className="mt-1 text-[11px] font-medium tracking-[0.06em] text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 className="text-[26px] font-extrabold leading-none tracking-[0.02em] text-brand-900">{title}</h1>
        {description && <p className="mt-2.5 text-[11.5px] font-medium tracking-[0.08em] text-muted">{description}</p>}
      </div>
      {actions && <div className="no-print flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** One panel split into figures, instead of a row of identical cards. */
export function Summary({ items }: { items: { label: string; value: ReactNode; detail?: ReactNode; lead?: boolean }[] }) {
  return (
    <Panel className="mb-6 grid grid-cols-2 lg:grid-cols-4">
      {items.map((it, i) => (
        <div
          key={it.label}
          className={`min-w-0 px-6 py-5 ${i % 2 === 1 ? 'border-l border-line-2' : ''} ${i >= 2 ? 'border-t border-line-2 lg:border-t-0' : ''} ${i === 2 ? 'lg:border-l' : ''}`}
        >
          <p className="text-[10.5px] font-semibold tracking-[0.14em] text-muted">{it.label}</p>
          <p className={`num mt-2 truncate font-bold tracking-[0.01em] text-ink ${it.lead ? 'text-[28px] leading-8' : 'text-[21px] leading-8'}`}>{it.value}</p>
          {it.detail && <div className="mt-1.5 truncate text-[11px] font-medium tracking-[0.05em] text-muted">{it.detail}</div>}
        </div>
      ))}
    </Panel>
  );
}

// ---------- Forms ----------

const fieldCls =
  'h-10 rounded-[10px] border border-line bg-surface px-3.5 text-sm text-ink shadow-[0_1px_2px_rgba(22,33,27,.04)] placeholder:text-faint transition-colors hover:border-faint/60 focus:border-brand-600 focus:outline-none focus:ring-3 focus:ring-brand-600/15 disabled:bg-canvas disabled:text-muted';

export function Field({ label, hint, children, className = '' }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-2 block text-[10.5px] font-bold tracking-[0.14em] text-ink-2">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-[10.5px] font-medium tracking-[0.06em] text-muted">{hint}</span>}
    </label>
  );
}
const width = (c: string) => (/(^|\s)w-/.test(c) ? '' : 'w-full');
export const Input = ({ className = '', ...p }: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={`${fieldCls} ${width(className)} ${className}`} />;
export const Select = ({ className = '', ...p }: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={`${fieldCls} ${width(className)} pr-8 ${className}`} />;
export const Textarea = ({ className = '', ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={`${fieldCls} w-full h-auto py-2 ${className}`} />;

export function Checkbox({ label, ...p }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="inline-flex cursor-pointer select-none items-center gap-2 text-[11px] font-semibold tracking-[0.1em] text-ink-2">
      <input type="checkbox" {...p} className="h-4 w-4 rounded border-line accent-brand-600" />
      {label}
    </label>
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  if (!children) return null;
  return <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-800">{children}</p>;
}

// ---------- Dialog ----------

export function Modal({ open, onClose, title, description, children, footer, wide }: { open: boolean; onClose: () => void; title: string; description?: ReactNode; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', h);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="anim-fade fixed inset-0 z-50 flex items-end justify-center bg-[#0c1a12]/45 sm:items-center sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`anim-pop flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-surface shadow-[0_24px_64px_-12px_rgba(6,40,20,.35)] sm:rounded-xl ${wide ? 'sm:max-w-[640px]' : 'sm:max-w-[460px]'}`}>
        <div className="flex items-start justify-between gap-4 px-6 pb-2 pt-5">
          <div>
            <h2 className="text-[15px] font-extrabold tracking-[0.06em] text-brand-900">{title}</h2>
            {description && <p className="mt-1.5 text-[11px] font-medium leading-relaxed tracking-[0.05em] text-muted">{description}</p>}
          </div>
          <IconButton label="Close" onClick={onClose} className="-mr-2 -mt-1">
            <X />
          </IconButton>
        </div>
        <div className="overflow-y-auto px-6 pb-6 pt-3">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 rounded-b-xl border-t border-line-2 bg-canvas/60 px-6 py-3.5">{footer}</div>}
      </div>
    </div>
  );
}

// ---------- Small pieces ----------

type Tone = 'neutral' | 'green' | 'leaf' | 'red' | 'amber';
const tones: Record<Tone, [string, string]> = {
  neutral: ['bg-line-2 text-ink-2', 'bg-faint'],
  green: ['bg-brand-50 text-brand-800', 'bg-brand-600'],
  leaf: ['bg-leaf-50 text-leaf-700', 'bg-leaf-500'],
  red: ['bg-red-50 text-red-800', 'bg-red-500'],
  amber: ['bg-amber-50 text-amber-800', 'bg-amber-500'],
};
export function Badge({ children, tone = 'neutral', dot }: { children: ReactNode; tone?: Tone; dot?: boolean }) {
  const [cls, dotCls] = tones[tone];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-bold tracking-[0.1em] ${cls}`}>
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${dotCls}`} />}
      {children}
    </span>
  );
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <p className="text-[12px] font-bold tracking-[0.1em] text-ink">{title}</p>
      {children && <p className="mt-1.5 max-w-sm text-[11px] font-medium tracking-[0.05em] text-muted">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="no-print inline-flex h-10 items-center gap-0.5 rounded-[10px] border border-line bg-canvas p-1">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={`h-full rounded-[8px] px-3.5 text-[11px] font-bold tracking-[0.1em] transition-colors ${value === o.value ? 'bg-surface text-ink shadow-[0_1px_2px_rgba(22,33,27,.1)]' : 'text-muted hover:text-ink'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Underlined tabs for switching views within a page. */
export function Tabs<T extends string>({ value, onChange, tabs }: { value: T; onChange: (v: T) => void; tabs: { value: T; label: string; count?: number }[] }) {
  return (
    <div role="tablist" className="no-print -mx-4 mb-6 flex gap-1 overflow-x-auto border-b border-line px-4 sm:mx-0 sm:px-0">
      {tabs.map((t) => (
        <button
          key={t.value}
          role="tab"
          aria-selected={value === t.value}
          onClick={() => onChange(t.value)}
          className={`relative -mb-px whitespace-nowrap border-b-2 px-4 pb-3 pt-1 text-[11.5px] font-bold tracking-[0.12em] transition-colors ${value === t.value ? 'border-brand-600 text-ink' : 'border-transparent text-muted hover:text-ink'}`}
        >
          {t.label}
          {t.count !== undefined && <span className="num ml-1.5 text-xs text-faint">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

// ---------- Tables ----------

export const table = 'w-full border-collapse text-sm';
export const th = 'h-11 border-b border-line bg-line-2/60 px-4 text-left text-[10px] font-bold tracking-[0.14em] text-muted first:pl-6 last:pr-6';
export const td = 'h-[52px] border-b border-line-2 px-4 py-2.5 align-middle text-[12.5px] first:pl-6 last:pr-6';
export const tr = 'transition-colors hover:bg-brand-50/40';

// ---------- Actions and toasts ----------

/** Runs an action and shows its error message instead of throwing. */
export function useAction() {
  const [error, setError] = useState('');
  const run = (fn: () => void) => {
    try {
      setError('');
      fn();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That did not work. Try again.');
      return false;
    }
  };
  return { error, setError, run };
}

const ToastCtx = createContext<(msg: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<{ id: number; msg: string }[]>([]);
  const show = useCallback((msg: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, msg }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-5 z-[60] flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <div key={t.id} className="anim-toast pointer-events-auto flex items-center gap-2.5 rounded-xl bg-[#063f20] px-5 py-3 ring-1 ring-white/10 text-[11.5px] font-semibold tracking-[0.08em] text-white shadow-xl">
            <CheckCircle2 className="h-4 w-4 text-leaf-500" />
            {t.msg}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

// ---------- Theme switch ----------

const THEMES: { value: ThemeChoice; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'Match device', icon: Monitor },
];

/** Light, dark or follow the device. `onDark` styles it for a dark green background. */
export function ThemeSwitch({ onDark = false, className = '' }: { onDark?: boolean; className?: string }) {
  const { choice } = useTheme();
  return (
    <div role="radiogroup" aria-label="Colour theme" className={`inline-flex items-center gap-0.5 rounded-full p-0.5 ${onDark ? 'bg-white/[0.07] ring-1 ring-white/10' : 'bg-line-2 ring-1 ring-line'} ${className}`}>
      {THEMES.map(({ value, label, icon: Icon }) => {
        const on = choice === value;
        return (
          <button
            key={value}
            role="radio"
            aria-checked={on}
            aria-label={`${label} theme`}
            title={label}
            onClick={() => setTheme(value)}
            className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
              on ? (onDark ? 'bg-white/15 text-leaf-500' : 'bg-surface text-brand-700 shadow-[0_1px_2px_rgba(0,0,0,.12)]') : onDark ? 'text-white/45 hover:text-white' : 'text-faint hover:text-ink'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
          </button>
        );
      })}
    </div>
  );
}
