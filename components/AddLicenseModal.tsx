import React, { useState } from 'react';
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './ui/dialog';
import {
  AGREEMENT_TYPES,
  LICENSE_STATUS_OPTIONS,
  CONTRACT_TYPES,
  RENEWAL_MECHANISMS,
  NOTIFICATION_PERIODS,
  CURRENCIES,
  COUNTRIES,
  PAID_BY_OPTIONS,
  FUNDING_SOURCES,
} from './licenseFieldOptions';
import '../styles/license-v5.css';

interface AddLicenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (licenseData: any) => void;
}

const EMPTY_FORM = {
  licenseId: '',
  operator: '',
  address1: '',
  address2: '',
  city: '',
  state: '',
  zip: '',
  country: 'UNITED STATES',
  agreementType: 'Dedicated (External License)',
  status: 'Active',
  size: '',
  seats: '',
  contractType: 'Fixed-Term',
  renewalMechanism: 'Not Specified',
  termStart: '',
  termEnd: '',
  notificationPeriod: 'None',
  currency: 'USD - US Dollar',
  monthlyCost: '',
  securityDeposit: '',
  paidBy: 'Customer',
  owner: '',
  fundingSource: '',
};
type Form = typeof EMPTY_FORM;
type Errors = Partial<Record<keyof Form, string>>;

const sectionTitle: React.CSSProperties = { margin: '0 0 12px', font: '600 16px/1.3 var(--ls-font)', color: 'var(--ls-text-heading)' };
const grid3: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 };
const full: React.CSSProperties = { gridColumn: '1 / -1' };

function validate(f: Form): Errors {
  const e: Errors = {};
  if (!f.licenseId.trim()) e.licenseId = 'Enter a license ID';
  if (!f.operator.trim()) e.operator = 'Enter the operator';
  if (f.owner.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.owner.trim())) e.owner = 'Enter an email address, like name@company.com';
  if (f.termStart && f.termEnd && f.termEnd < f.termStart) e.termEnd = 'Term end must be after term start';
  return e;
}

/** Add external license: v5.2 modal shell, three sections, sticky footer, errors shown by the field. */
export function AddLicenseModal({ isOpen, onClose, onSave }: AddLicenseModalProps) {
  const [formData, setFormData] = useState<Form>({ ...EMPTY_FORM });
  const [errors, setErrors] = useState<Errors>({});
  const [tried, setTried] = useState(false);

  const set = (field: keyof Form, value: string) => {
    const next = { ...formData, [field]: value };
    setFormData(next);
    if (tried) setErrors(validate(next));
  };

  const reset = () => { setFormData({ ...EMPTY_FORM }); setErrors({}); setTried(false); };

  const handleSave = () => {
    const e = validate(formData);
    setTried(true);
    setErrors(e);
    if (Object.keys(e).length) {
      document.getElementById(`al-${Object.keys(e)[0]}`)?.focus();
      return;
    }
    onSave?.(formData);
    onClose();
    reset();
  };

  const handleCancel = () => { onClose(); reset(); };

  const text = (k: keyof Form, l: string, opts: { type?: string; placeholder?: string; style?: React.CSSProperties; prefix?: string; optional?: boolean } = {}) => (
    <div className="ls-field" style={opts.style}>
      <label htmlFor={`al-${k}`}>{l}{opts.optional && <span style={{ fontWeight: 400, color: 'var(--ls-text-muted)' }}> (optional)</span>}</label>
      <div style={{ position: 'relative' }}>
        {opts.prefix && <span aria-hidden="true" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--ls-text-muted)' }}>{opts.prefix}</span>}
        <input id={`al-${k}`} className="ls-input" type={opts.type ?? 'text'} value={formData[k]} placeholder={opts.placeholder}
          onChange={(e) => set(k, e.target.value)} aria-invalid={errors[k] ? true : undefined} aria-describedby={errors[k] ? `al-${k}-err` : undefined}
          style={opts.prefix ? { paddingLeft: 26 } : undefined} />
      </div>
      {errors[k] && <span id={`al-${k}-err`} className="ls-error">{errors[k]}</span>}
    </div>
  );
  const select = (k: keyof Form, l: string, options: readonly string[], opts: { style?: React.CSSProperties; placeholder?: string } = {}) => (
    <div className="ls-field" style={opts.style}>
      <label htmlFor={`al-${k}`}>{l}</label>
      <select id={`al-${k}`} className="ls-select" value={formData[k]} onChange={(e) => set(k, e.target.value)}>
        {opts.placeholder && <option value="">{opts.placeholder}</option>}
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );

  return (
    <Dialog open={isOpen} onOpenChange={(o) => { if (!o) handleCancel(); }}>
      <DialogContent size="lg" className="p-0">
        <DialogHeader>
          <DialogTitle>Add external license</DialogTitle>
          <DialogDescription>A lease or license held outside LiquidSpace, tracked here for dates and cost.</DialogDescription>
        </DialogHeader>

        <DialogBody>
          <form id="add-license-form" noValidate onSubmit={(e) => { e.preventDefault(); handleSave(); }} style={{ display: 'grid', gap: 28 }}>
            <section>
              <h3 style={sectionTitle}>Basic information</h3>
              <div style={grid3}>
                {text('licenseId', 'License ID')}
                {text('operator', 'Operator')}
                {select('agreementType', 'Agreement type', AGREEMENT_TYPES)}
                {text('address1', 'Address line 1', { style: full })}
                {text('address2', 'Address line 2', { style: full, optional: true })}
                {text('city', 'City')}
                {text('state', 'State')}
                {text('zip', 'ZIP code')}
                {select('country', 'Country', COUNTRIES)}
                {select('status', 'Status', LICENSE_STATUS_OPTIONS)}
                {text('size', 'Size', { placeholder: 'e.g. 1,023 RSF' })}
                {text('seats', 'Seats', { type: 'number' })}
                {text('owner', 'License owner', { type: 'email', placeholder: 'name@northwindlabs.com', style: full, optional: true })}
              </div>
            </section>

            <section>
              <h3 style={sectionTitle}>Financial information</h3>
              <div style={grid3}>
                {select('currency', 'Currency', CURRENCIES)}
                {text('monthlyCost', 'Monthly cost', { type: 'number', prefix: '$' })}
                {text('securityDeposit', 'Security deposit', { type: 'number', prefix: '$', optional: true })}
                {select('paidBy', 'Paid by', PAID_BY_OPTIONS)}
                {select('fundingSource', 'Funding source (optional)', FUNDING_SOURCES, { placeholder: 'None', style: full })}
              </div>
            </section>

            <section>
              <h3 style={sectionTitle}>Contract details</h3>
              <div style={grid3}>
                {select('contractType', 'Contract type', CONTRACT_TYPES)}
                {select('renewalMechanism', 'Renewal mechanism', RENEWAL_MECHANISMS)}
                {select('notificationPeriod', 'Notice period', NOTIFICATION_PERIODS)}
                {text('termStart', 'Term start', { type: 'date' })}
                {text('termEnd', 'Term end', { type: 'date' })}
              </div>
            </section>
          </form>
        </DialogBody>

        <DialogFooter>
          <button type="button" className="ls-btn ls-btn--secondary" onClick={handleCancel}>Cancel</button>
          <button type="submit" form="add-license-form" className="ls-btn ls-btn--primary">Add license</button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
