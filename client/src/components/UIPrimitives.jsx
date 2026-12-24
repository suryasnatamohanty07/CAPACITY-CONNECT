import React from 'react';
import { Loader2, Star, X } from 'lucide-react';
import { resolveMediaUrl } from '../services/api';

export function LoadingState({ label = 'Loading data...' }) {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 text-slate-500">
      <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-12 text-center">
      {Icon && (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <h3 className="text-base font-bold text-slate-900">{title}</h3>
      {description && <p className="mt-1 max-w-md text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, sub, color = 'indigo' }) {
  const palettes = {
    indigo: 'bg-indigo-50 text-indigo-600',
    emerald: 'bg-emerald-50 text-[#2f9e73]',
    orange: 'bg-amber-50 text-[#f58a1f]',
    sky: 'bg-sky-50 text-[#3c7cb8]',
    rose: 'bg-rose-50 text-rose-600',
    navy: 'bg-slate-100 text-[#1d1e1b]',
  };
  return (
    <div className="dash-card flex items-start justify-between gap-4 transition hover:-translate-y-0.5 hover:shadow-card">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
        <p className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">{value}</p>
        {sub && <p className="mt-1 text-xs font-medium text-slate-500">{sub}</p>}
      </div>
      {Icon && (
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${palettes[color] || palettes.indigo}`}>
          <Icon className="h-5 w-5" />
        </div>
      )}
    </div>
  );
}

export function Badge({ children, tone = 'slate', className = '' }) {
  const styles = {
    slate: 'bg-slate-100 text-slate-700',
    indigo: 'bg-indigo-50 text-indigo-700',
    emerald: 'bg-emerald-50 text-emerald-700',
    orange: 'bg-amber-50 text-amber-800',
    rose: 'bg-rose-50 text-rose-700',
    sky: 'bg-sky-50 text-sky-700',
    dark: 'bg-[#1d1e1b] text-[#fff1ce]',
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles[tone] || styles.slate} ${className}`}>
      {children}
    </span>
  );
}

export function PageHeader({ title, description, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, children, maxWidth = 'max-w-2xl' }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className={`max-h-[90vh] w-full ${maxWidth} overflow-y-auto rounded-2xl bg-white shadow-2xl`}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4">
          <h2 className="text-lg font-bold text-slate-900">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export function Avatar({ name = 'User', src = '', size = 'md' }) {
  const sizes = {
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-14 w-14 text-lg',
    xl: 'h-20 w-20 text-2xl',
  };
  const initials = String(name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  if (src) {
    return (
      <img
        src={resolveMediaUrl(src)}
        alt={name}
        className={`${sizes[size] || sizes.md} rounded-full object-cover ring-2 ring-white`}
      />
    );
  }
  return (
    <div
      className={`${sizes[size] || sizes.md} flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#3aa17e] to-indigo-600 font-bold text-white ring-2 ring-white`}
    >
      {initials || 'U'}
    </div>
  );
}

export function StarRating({ value = 0, onChange, size = 'sm' }) {
  const iconClass = size === 'lg' ? 'h-6 w-6' : 'h-4 w-4';
  return (
    <div className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={!onChange}
          onClick={() => onChange && onChange(star)}
          className={onChange ? 'cursor-pointer transition hover:scale-110' : 'cursor-default'}
          aria-label={`Rate ${star} stars`}
        >
          <Star
            className={`${iconClass} ${
              star <= value ? 'fill-[#f9b932] text-[#f58a1f]' : 'fill-slate-100 text-slate-300'
            }`}
          />
        </button>
      ))}
    </div>
  );
}
