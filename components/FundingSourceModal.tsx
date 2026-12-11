import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogBody, DialogFooter, DialogTitle, DialogDescription } from './ui/dialog';

interface FundingSourceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: FundingSourceFormData) => void;
  initialData?: Partial<FundingSourceFormData>;
  isEditing?: boolean;
}

interface FundingSourceFormData {
  name: string;
  type: string;
  bankName: string;
  accountNumber: string;
  routingNumber: string;
  accountType: string;
}

export const FUNDING_TYPES: { value: string; label: string }[] = [
  { value: 'direct-billing', label: 'Direct Billing' },
  { value: 'corporate-card', label: 'Corporate Card' },
  { value: 'budget-allocation', label: 'Budget Allocation' },
  { value: 'purchase-order', label: 'Purchase Order' },
  { value: 'marketplace-account', label: 'Marketplace Account' },
];

export const ACCOUNT_TYPES: { value: string; label: string }[] = [
  { value: 'business-checking', label: 'Business Checking' },
  { value: 'business-savings', label: 'Business Savings' },
  { value: 'personal-checking', label: 'Personal Checking' },
  { value: 'personal-savings', label: 'Personal Savings' },
];

const blank = (d?: Partial<FundingSourceFormData>): FundingSourceFormData => ({
  name: d?.name || '',
  type: d?.type || '',
  bankName: d?.bankName || '',
  accountNumber: d?.accountNumber || '',
  routingNumber: d?.routingNumber || '',
  accountType: d?.accountType || '',
});

/** v5.2 form modal: header, scrolling body, sticky footer with Cancel then Save. Demo values only. */
export function FundingSourceModal({
  isOpen,
  onClose,
  onSave,
  initialData,
  isEditing = false
}: FundingSourceModalProps) {
  const [formData, setFormData] = useState<FundingSourceFormData>(blank(initialData));
  const [tried, setTried] = useState(false);

  // Load the source being edited (or a blank form) each time the modal opens.
  useEffect(() => {
    if (isOpen) { setFormData(blank(initialData)); setTried(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const handleInputChange = (field: keyof FundingSourceFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const errors: Partial<Record<keyof FundingSourceFormData, string>> = {
    ...(formData.name.trim() ? {} : { name: 'Enter a name.' }),
    ...(formData.type ? {} : { type: 'Choose a type.' }),
  };
  const show = (k: keyof FundingSourceFormData) => (tried ? errors[k] : undefined);

  const handleSave = () => {
    if (Object.keys(errors).length) { setTried(true); return; }
    onSave(formData);
    onClose();
  };

  const err = (k: keyof FundingSourceFormData) => show(k)
    ? <span className="ls-error" id={`fs-${k}-err`}>{show(k)}</span>
    : null;
  const invalid = (k: keyof FundingSourceFormData) => show(k)
    ? { 'aria-invalid': true as const, 'aria-describedby': `fs-${k}-err`, style: { borderColor: 'var(--ls-status-danger-text)' } }
    : {};

  return (
    <Dialog open={isOpen} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent size="md" className="p-0">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit funding source' : 'Add funding source'}</DialogTitle>
          <DialogDescription>Name the source and add the bank details used to pay for workspace licenses.</DialogDescription>
        </DialogHeader>

        <DialogBody>
          <form
            id="funding-source-form"
            onSubmit={(e) => { e.preventDefault(); handleSave(); }}
            className="grid grid-cols-1 sm:grid-cols-2"
            style={{ gap: 16 }}
            noValidate
          >
            <div className="ls-field">
              <label htmlFor="fs-name">Name</label>
              <input id="fs-name" className="ls-input" value={formData.name} placeholder="Austin operations"
                onChange={(e) => handleInputChange('name', e.target.value)} {...invalid('name')} />
              {err('name')}
            </div>
            <div className="ls-field">
              <label htmlFor="fs-type">Type</label>
              <select id="fs-type" className="ls-select" value={formData.type}
                onChange={(e) => handleInputChange('type', e.target.value)} {...invalid('type')}>
                <option value="" disabled>Select a type</option>
                {FUNDING_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
              {err('type')}
            </div>
            <div className="ls-field">
              <label htmlFor="fs-bank">Bank name</label>
              <input id="fs-bank" className="ls-input" value={formData.bankName} placeholder="Northwind Bank"
                onChange={(e) => handleInputChange('bankName', e.target.value)} />
            </div>
            <div className="ls-field">
              <label htmlFor="fs-acct-type">Account type</label>
              <select id="fs-acct-type" className="ls-select" value={formData.accountType}
                onChange={(e) => handleInputChange('accountType', e.target.value)}>
                <option value="" disabled>Select an account type</option>
                {ACCOUNT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div className="ls-field">
              <label htmlFor="fs-acct">Account number</label>
              <input id="fs-acct" className="ls-input" inputMode="numeric" autoComplete="off" value={formData.accountNumber} placeholder="00012345"
                onChange={(e) => handleInputChange('accountNumber', e.target.value)} />
              <span className="ls-hint">Demo data only.</span>
            </div>
            <div className="ls-field">
              <label htmlFor="fs-routing">Routing number</label>
              <input id="fs-routing" className="ls-input" inputMode="numeric" autoComplete="off" value={formData.routingNumber} placeholder="990000001"
                onChange={(e) => handleInputChange('routingNumber', e.target.value)} />
            </div>
          </form>
        </DialogBody>

        <DialogFooter>
          <button type="button" className="ls-btn ls-btn--secondary" onClick={onClose}>Cancel</button>
          <button type="submit" form="funding-source-form" className="ls-btn ls-btn--primary">
            {isEditing ? 'Save changes' : 'Add funding source'}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
