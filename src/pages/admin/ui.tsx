import { useEffect, type ReactNode } from 'react';
import { ORDER_STATUSES, type OrderStatus } from '@/lib/shopConfig';

export const TONES: Record<string, string> = {
  gray: 'bg-stone-100 text-stone-600 ring-stone-200',
  blue: 'bg-sky-50 text-sky-700 ring-sky-200',
  amber: 'bg-amber-50 text-amber-700 ring-amber-200',
  violet: 'bg-violet-50 text-violet-700 ring-violet-200',
  indigo: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  red: 'bg-red-50 text-red-700 ring-red-200',
  brand: 'bg-brand-50 text-brand-600 ring-brand-200',
};

export function StatusBadge({ status, size = 'sm' }: { status: OrderStatus; size?: 'sm' | 'xs' }) {
  const s = ORDER_STATUSES.find((x) => x.id === status) ?? ORDER_STATUSES[0];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full ring-1 ring-inset font-medium whitespace-nowrap ${TONES[s.tone]} ${
        size === 'xs' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs'
      }`}
    >
      <i className={s.icon} /> {s.short}
    </span>
  );
}

export function Badge({ tone = 'gray', children }: { tone?: keyof typeof TONES; children: ReactNode }) {
  return <span className={`inline-flex items-center gap-1 rounded-full ring-1 ring-inset px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${TONES[tone]}`}>{children}</span>;
}

export function Panel({
  title,
  subtitle,
  action,
  children,
  className = '',
  bodyClassName = 'p-5',
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={`bg-white rounded-2xl border border-black/[0.06] shadow-[0_1px_2px_rgba(0,0,0,0.03)] ${className}`}>
      {(title || action) && (
        <header className="flex items-start justify-between gap-3 px-5 pt-4 pb-3 border-b border-black/[0.05]">
          <div className="min-w-0">
            {title && <h3 className="text-sm font-semibold text-plum-900">{title}</h3>}
            {subtitle && <p className="text-xs text-black/45 mt-0.5">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
      <div>
        <h1 className="text-2xl font-semibold text-plum-900 tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-black/50 mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
    </div>
  );
}

export function Btn({
  children,
  onClick,
  variant = 'secondary',
  icon,
  disabled,
  type = 'button',
  className = '',
  title,
}: {
  children?: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'brand';
  icon?: string;
  disabled?: boolean;
  type?: 'button' | 'submit';
  className?: string;
  title?: string;
}) {
  const styles = {
    primary: 'bg-plum-900 text-white hover:bg-black',
    brand: 'bg-brand-500 text-white hover:bg-brand-600',
    secondary: 'bg-white text-plum-900 ring-1 ring-inset ring-black/10 hover:bg-stone-50',
    ghost: 'text-black/60 hover:bg-black/5',
    danger: 'bg-white text-red-600 ring-1 ring-inset ring-red-200 hover:bg-red-50',
  }[variant];
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap ${styles} ${className}`}
    >
      {icon && <i className={icon} />}
      {children}
    </button>
  );
}

export function Drawer({ open, onClose, title, children, width = 'max-w-2xl', footer }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; width?: string; footer?: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[200]">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-[1px]" onClick={onClose} />
      <aside className={`absolute right-0 top-0 h-full w-full ${width} bg-[#FBFAF9] shadow-2xl flex flex-col animate-slideIn`}>
        <header className="flex items-center justify-between px-6 py-4 border-b border-black/[0.06] bg-white">
          <div className="min-w-0 flex-1">{title}</div>
          <button onClick={onClose} className="w-9 h-9 rounded-xl hover:bg-black/5 cursor-pointer shrink-0" aria-label="Fermer">
            <i className="ri-close-line text-xl" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto">{children}</div>
        {footer && <footer className="border-t border-black/[0.06] bg-white px-6 py-4">{footer}</footer>}
      </aside>
    </div>
  );
}

export function EmptyState({ icon, title, text, action }: { icon: string; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6">
      <div className="w-14 h-14 rounded-2xl bg-brand-50 flex items-center justify-center mb-3">
        <i className={`${icon} text-2xl text-brand-400`} />
      </div>
      <p className="font-medium text-plum-900">{title}</p>
      {text && <p className="text-sm text-black/50 mt-1 max-w-sm">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative w-10 h-6 rounded-full transition-colors shrink-0 cursor-pointer ${checked ? 'bg-emerald-500' : 'bg-stone-300'}`}
    >
      <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${checked ? 'translate-x-4' : ''}`} />
    </button>
  );
}

export const inputCls =
  'w-full px-3 py-2 rounded-xl border border-black/10 bg-white text-sm text-plum-900 focus:outline-none focus:ring-2 focus:ring-brand-200 focus:border-brand-300';

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="flex items-center justify-between mb-1">
        <span className="text-xs font-medium text-black/60">{label}</span>
        {hint && <span className="text-[11px] text-black/35">{hint}</span>}
      </span>
      {children}
    </label>
  );
}
