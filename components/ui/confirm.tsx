// v5.2 confirm: a small modal that asks before anything destructive or hard to undo.
// Replaces window.confirm and silent removes. One host is mounted in AppLayout.
//
//   if (await confirmAction({ title: 'Remove Austin?', body: 'Its collection and tasks go too.', confirmLabel: 'Remove' })) remove();
//
// Danger is the default tone: red primary, warning icon. Use tone 'info' for reversible but notable actions.
import React, { useEffect, useState } from 'react';
import { AlertTriangle, Info } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from './dialog';

export interface ConfirmOptions {
  title: string;
  body?: React.ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'danger' | 'info';
}

type Pending = ConfirmOptions & { resolve: (ok: boolean) => void };
let open: ((p: Pending) => void) | null = null;

/** Ask before a destructive action. Resolves true when the person confirms. */
export function confirmAction(opts: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    if (!open) { resolve(window.confirm(opts.title)); return; }
    open({ ...opts, resolve });
  });
}

export function ConfirmHost() {
  const [p, setP] = useState<Pending | null>(null);
  useEffect(() => { open = setP; return () => { open = null; }; }, []);
  const done = (ok: boolean) => { p?.resolve(ok); setP(null); };
  const danger = (p?.tone ?? 'danger') === 'danger';
  return (
    <Dialog open={!!p} onOpenChange={(o) => { if (!o) done(false); }}>
      {p && (
        <DialogContent size="sm" className="ls-confirm" onOpenAutoFocus={(e) => {
          // Focus Cancel, not the destructive button, so Enter never removes by accident.
          e.preventDefault();
          (e.currentTarget as HTMLElement).querySelector<HTMLButtonElement>('[data-cancel]')?.focus();
        }}>
          <div className="ls-confirm__row">
            <span className={`ls-confirm__icon${danger ? '' : ' is-info'}`} aria-hidden="true">{danger ? <AlertTriangle /> : <Info />}</span>
            <div style={{ display: 'grid', gap: 6, paddingRight: 24 }}>
              <DialogTitle>{p.title}</DialogTitle>
              {p.body ? <DialogDescription asChild><div>{p.body}</div></DialogDescription> : <DialogDescription className="sr-only">Confirm this action</DialogDescription>}
            </div>
          </div>
          <DialogFooter>
            <button type="button" data-cancel className="ls-btn ls-btn--secondary" onClick={() => done(false)}>{p.cancelLabel ?? 'Cancel'}</button>
            <button type="button" className={`ls-btn ${danger ? 'ls-btn--danger' : 'ls-btn--primary'}`} onClick={() => done(true)}>{p.confirmLabel}</button>
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  );
}
