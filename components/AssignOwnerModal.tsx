import React, { useState } from 'react';
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './ui/dialog';

interface AssignOwnerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAssign: (email: string) => void;
  taskName?: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Assign an owner by email: v5.2 small modal (480), error shown under the field. */
export function AssignOwnerModal({ isOpen, onClose, onAssign, taskName }: AssignOwnerModalProps) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  const reset = () => { setEmail(''); setError(''); };

  const handleAssign = () => {
    const v = email.trim();
    if (!v) { setError('Enter an email address'); return; }
    if (!EMAIL.test(v)) { setError('Enter an email address, like name@company.com'); return; }
    onAssign(v);
    reset();
    onClose();
  };

  const handleCancel = () => { reset(); onClose(); };

  return (
    <Dialog open={isOpen} onOpenChange={(o) => { if (!o) handleCancel(); }}>
      <DialogContent size="sm" className="p-0">
        <DialogHeader>
          <DialogTitle>Assign owner</DialogTitle>
          <DialogDescription>
            {taskName ? `Assign "${taskName}" to a team member.` : 'Assign this to a team member.'}
          </DialogDescription>
        </DialogHeader>

        <DialogBody>
          <form id="assign-owner-form" noValidate onSubmit={(e) => { e.preventDefault(); handleAssign(); }}>
            <div className="ls-field">
              <label htmlFor="assignee-email">Email address</label>
              <input
                id="assignee-email"
                className="ls-input"
                type="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); if (error) setError(''); }}
                placeholder="name@northwindlabs.com"
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? 'assignee-email-err' : undefined}
                autoFocus
              />
              {error && <span id="assignee-email-err" className="ls-error">{error}</span>}
            </div>
          </form>
        </DialogBody>

        <DialogFooter>
          <button type="button" className="ls-btn ls-btn--secondary" onClick={handleCancel}>Cancel</button>
          <button type="submit" form="assign-owner-form" className="ls-btn ls-btn--primary">Assign</button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
