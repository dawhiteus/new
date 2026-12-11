// v5.2 toasts (styles: .ls-toast in marketplace/v5/components.css).
// Bottom right, at most 3 at once. Success closes after 4s, info after 6s, a toast with an action (Undo) after 8s;
// warnings and errors stay until closed. No Provider: import { toast } and call it from anywhere.
//
//   toast.success('Requirement removed', { action: { label: 'Undo', onClick: restore } });
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';
export interface ToastOptions {
  /** A second line in smaller type. */
  detail?: string;
  /** One action, such as Undo. Keeps the toast up for 8s. */
  action?: { label: string; onClick: () => void };
  /** Milliseconds; 0 keeps it until closed. Defaults by variant. */
  duration?: number;
}

interface ToastItem extends ToastOptions { id: string; message: string; variant: ToastVariant }

type AddFn = (item: ToastItem) => void;
let _add: AddFn | null = null;

function emit(message: string, variant: ToastVariant, opts?: number | ToastOptions) {
  if (!_add) return;
  const o: ToastOptions = typeof opts === 'number' ? { duration: opts } : opts ?? {};
  _add({ id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, message, variant, ...o });
}

export const toast = {
  success: (msg: string, opts?: number | ToastOptions) => emit(msg, 'success', opts),
  error: (msg: string, opts?: number | ToastOptions) => emit(msg, 'error', opts),
  warning: (msg: string, opts?: number | ToastOptions) => emit(msg, 'warning', opts),
  info: (msg: string, opts?: number | ToastOptions) => emit(msg, 'info', opts),
};

const ICON = { success: CheckCircle2, error: XCircle, warning: AlertTriangle, info: Info };
const TONE = { success: 'ls-toast--success', error: 'ls-toast--danger', warning: 'ls-toast--warning', info: 'ls-toast--info' };
const defaultDuration = (t: ToastItem) => t.duration ?? (t.action ? 8000 : t.variant === 'success' ? 4000 : t.variant === 'info' ? 6000 : 0);

function ToastCard({ item, onRemove }: { item: ToastItem; onRemove: (id: string) => void }) {
  const [shown, setShown] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const Icon = ICON[item.variant];
  const close = useCallback(() => { setShown(false); setTimeout(() => onRemove(item.id), 200); }, [item.id, onRemove]);
  const start = useCallback(() => { const d = defaultDuration(item); if (d > 0) timer.current = setTimeout(close, d); }, [item, close]);
  const stop = () => { if (timer.current) clearTimeout(timer.current); };
  useEffect(() => { const t = setTimeout(() => setShown(true), 16); start(); return () => { clearTimeout(t); stop(); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const urgent = item.variant === 'error' || item.variant === 'warning';
  return (
    <div className={`ls-toast ${TONE[item.variant]}`} role={urgent ? 'alert' : 'status'}
      onMouseEnter={stop} onMouseLeave={start} onFocus={stop} onBlur={start}
      style={{ opacity: shown ? 1 : 0, transform: shown ? 'none' : 'translateY(8px)', transition: 'opacity 180ms ease, transform 180ms ease' }}>
      <Icon aria-hidden="true" />
      <div className="ls-toast__text">{item.message}{item.detail && <small>{item.detail}</small>}</div>
      {item.action && <button type="button" className="ls-toast__action" onClick={() => { item.action!.onClick(); close(); }}>{item.action.label}</button>}
      <button type="button" className="ls-toast__x" aria-label="Dismiss" onClick={close}><X aria-hidden="true" /></button>
    </div>
  );
}

export function Toaster() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  useEffect(() => {
    _add = (item) => setToasts((prev) => [...prev.slice(-2), item]); // at most 3
    return () => { _add = null; };
  }, []);
  const remove = useCallback((id: string) => setToasts((prev) => prev.filter((t) => t.id !== id)), []);
  return (
    <div className="ls-toasts" aria-live="polite">
      {toasts.map((t) => <ToastCard key={t.id} item={t} onRemove={remove} />)}
    </div>
  );
}
