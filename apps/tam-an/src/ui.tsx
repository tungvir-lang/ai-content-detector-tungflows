import { ChevronLeft, X } from 'lucide-react';
import { useEffect, useId, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

export function cx(...xs: (string | false | null | undefined)[]): string {
  return xs.filter(Boolean).join(' ');
}

export function Card({ children, className, onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  const base = 'rounded-3xl bg-white p-4 shadow-[0_1px_2px_rgba(16,40,36,0.06),0_8px_24px_-12px_rgba(16,40,36,0.12)] ring-1 ring-black/[0.04]';
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cx(base, 'block w-full text-left transition active:scale-[0.99]', className)}>
        {children}
      </button>
    );
  }
  return <div className={cx(base, className)}>{children}</div>;
}

export function Section({ title, action, children, className }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx('animate-rise', className)}>
      <div className="mb-2 flex items-end justify-between gap-3 px-1">
        <h2 className="text-[0.95rem] font-semibold text-slate-800">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

type Tone = 'brand' | 'calm' | 'amber' | 'rose' | 'slate' | 'green';
const TONES: Record<Tone, string> = {
  brand: 'bg-brand-50 text-brand-700 ring-brand-200',
  calm: 'bg-calm-50 text-calm-700 ring-calm-200',
  amber: 'bg-amber-50 text-amber-800 ring-amber-200',
  rose: 'bg-rose-50 text-rose-700 ring-rose-200',
  slate: 'bg-slate-50 text-slate-600 ring-slate-200',
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
};

export function Pill({ tone = 'slate', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset', TONES[tone], className)}>
      {children}
    </span>
  );
}

/** Thông tin bị làm mờ khi bật chế độ riêng tư. */
export function Sensitive({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx('sensitive', className)}>{children}</span>;
}

export function Button({
  children,
  onClick,
  variant = 'primary',
  className,
  disabled,
  type = 'button',
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'soft' | 'ghost' | 'calm';
  className?: string;
  disabled?: boolean;
  type?: 'button' | 'submit';
}) {
  const v = {
    primary: 'bg-brand-700 text-white hover:bg-brand-800 shadow-sm',
    soft: 'bg-brand-50 text-brand-800 hover:bg-brand-100',
    ghost: 'text-brand-700 hover:bg-brand-50',
    calm: 'bg-calm-600 text-white hover:bg-calm-700 shadow-sm',
  }[variant];
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cx(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50',
        v,
        className,
      )}
    >
      {children}
    </button>
  );
}

export function IconBadge({ children, tone = 'brand', size = 'md' }: { children: ReactNode; tone?: Tone; size?: 'sm' | 'md' | 'lg' }) {
  const s = { sm: 'h-8 w-8 rounded-xl', md: 'h-10 w-10 rounded-2xl', lg: 'h-12 w-12 rounded-2xl' }[size];
  return <span className={cx('inline-flex shrink-0 items-center justify-center ring-1 ring-inset', s, TONES[tone])}>{children}</span>;
}

/** Thanh tỉ lệ: phần chưa đầy là sắc nhạt hơn của cùng một màu. */
export function Meter({ value, label, tone = 'brand' }: { value: number; label: string; tone?: 'brand' | 'calm' | 'amber' }) {
  const pct = Math.max(0, Math.min(100, value));
  const track = { brand: 'bg-brand-100', calm: 'bg-calm-100', amber: 'bg-amber-100' }[tone];
  const fill = { brand: 'bg-brand-600', calm: 'bg-calm-600', amber: 'bg-amber-500' }[tone];
  return (
    <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} className={cx('h-2 w-full overflow-hidden rounded-full', track)}>
      <div className={cx('h-full rounded-full transition-[width] duration-700', fill)} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!open) return null;
  // Gắn thẳng vào body: tránh lề của khối cha (space-y) và ngữ cảnh xếp lớp.
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-labelledby={id}>
      <button type="button" aria-label="Đóng" className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className="animate-sheet pb-safe relative max-h-[92dvh] w-full max-w-[440px] overflow-y-auto rounded-t-[2rem] bg-sand-50 px-4 pt-3 shadow-2xl">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-300" />
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 id={id} className="text-lg font-semibold text-slate-900">
            {title}
          </h2>
          <button type="button" onClick={onClose} aria-label="Đóng" className="rounded-full p-2 text-slate-500 hover:bg-slate-200/60">
            <X size={20} />
          </button>
        </div>
        <div className="pb-4">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

export function SubHeader({ title, onBack, subtitle }: { title: string; onBack: () => void; subtitle?: string }) {
  return (
    <div className="mb-4 flex items-center gap-2">
      <button type="button" onClick={onBack} aria-label="Quay lại" className="-ml-2 rounded-full p-2 text-slate-600 hover:bg-white/70">
        <ChevronLeft size={24} />
      </button>
      <div className="min-w-0">
        <h1 className="text-xl font-semibold text-slate-900">{title}</h1>
        {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
      </div>
    </div>
  );
}

export function Empty({ icon, title, text }: { icon: ReactNode; title: string; text?: string }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-600">{icon}</div>
      <p className="font-medium text-slate-800">{title}</p>
      {text && <p className="mt-1 text-sm text-slate-500">{text}</p>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx('animate-pulse rounded-3xl bg-white/70', className)} />;
}

export function Row({ label, value, strong }: { label: ReactNode; value: ReactNode; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5">
      <span className="text-sm text-slate-500">{label}</span>
      <span className={cx('text-right text-sm', strong ? 'font-semibold text-slate-900' : 'text-slate-800')}>{value}</span>
    </div>
  );
}
