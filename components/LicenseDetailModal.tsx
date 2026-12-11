import React, { useState } from 'react';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import { Download, Upload } from 'lucide-react';
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './ui/dialog';
import { StatusBadge } from './wm/ds';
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

// v5.2 record modal: one shell (header / scrolling body / footer), underline tabs, compact tables.

interface LicenseDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (licenseData: any) => void;
  licenseData: any;
}

type FormKey =
  | 'licenseId' | 'operator' | 'address1' | 'address2' | 'city' | 'state' | 'zip' | 'country' | 'agreementType'
  | 'status' | 'size' | 'owner' | 'seats' | 'monthlyCost' | 'annualizedCost' | 'securityDeposit' | 'currency'
  | 'paidBy' | 'fundingSource' | 'contractType' | 'renewalMechanism' | 'termStart' | 'termEnd'
  | 'notificationPeriod' | 'primaryContact' | 'contactEmail' | 'notes';

type FieldDef = {
  key: FormKey;
  label: string;
  type?: 'text' | 'number' | 'date' | 'email';
  options?: readonly string[];
  placeholder?: string;
  wide?: boolean;
};

const SECTIONS: { title: string; fields: FieldDef[] }[] = [
  {
    title: 'Basic information',
    fields: [
      { key: 'licenseId', label: 'License ID' },
      { key: 'operator', label: 'Operator' },
      { key: 'address1', label: 'Address 1', wide: true },
      { key: 'address2', label: 'Address 2', wide: true },
      { key: 'city', label: 'City' },
      { key: 'state', label: 'State' },
      { key: 'zip', label: 'Zip' },
      { key: 'country', label: 'Country', options: COUNTRIES },
      { key: 'agreementType', label: 'Agreement type', options: AGREEMENT_TYPES },
      { key: 'status', label: 'Status', options: LICENSE_STATUS_OPTIONS },
      { key: 'size', label: 'Size' },
      { key: 'seats', label: 'Seats', type: 'number' },
      { key: 'owner', label: 'License owner' },
    ],
  },
  {
    title: 'Financial information',
    fields: [
      { key: 'monthlyCost', label: 'Monthly cost ($)', placeholder: '0.00' },
      { key: 'annualizedCost', label: 'Annualized cost ($)', placeholder: '0.00' },
      { key: 'securityDeposit', label: 'Security deposit ($)', placeholder: '0.00' },
      { key: 'currency', label: 'Currency', options: CURRENCIES },
      { key: 'paidBy', label: 'Paid by', options: PAID_BY_OPTIONS },
      { key: 'fundingSource', label: 'Funding source', options: FUNDING_SOURCES, placeholder: 'Select a funding source (optional)' },
    ],
  },
  {
    title: 'Contract details',
    fields: [
      { key: 'contractType', label: 'Contract type', options: CONTRACT_TYPES },
      { key: 'renewalMechanism', label: 'Renewal mechanism', options: RENEWAL_MECHANISMS },
      { key: 'termStart', label: 'Term start date', type: 'date' },
      { key: 'termEnd', label: 'Term end date', type: 'date' },
      { key: 'notificationPeriod', label: 'Notification period', options: NOTIFICATION_PERIODS },
    ],
  },
  {
    title: 'Contact information',
    fields: [
      { key: 'primaryContact', label: 'Primary contact name' },
      { key: 'contactEmail', label: 'Contact email', type: 'email' },
    ],
  },
];

type Tone = 'info' | 'success' | 'warning' | 'neutral';
const TIMELINE: { title: string; date: string; detail: string; tone: Tone }[] = [
  { title: 'License created', date: 'Dec 15, 2023', detail: 'When the record was added to the system', tone: 'info' },
  { title: 'Contract signed', date: 'Jan 1, 2024', detail: 'Date of execution by both parties', tone: 'success' },
  { title: 'Term start', date: 'Jan 31, 2024', detail: 'Access or service begins', tone: 'info' },
  { title: 'Payment start', date: 'Feb 1, 2024', detail: 'First payment cycle begins', tone: 'info' },
  { title: 'First payment received', date: 'Feb 5, 2024', detail: 'Initial payment successfully processed', tone: 'success' },
  { title: 'Mid-term review scheduled', date: 'Aug 15, 2024', detail: 'Date set for assessing space utilization or value', tone: 'warning' },
  { title: 'Most recent payment', date: 'Jan 1, 2025', detail: 'Latest monthly payment received', tone: 'success' },
  { title: 'Scenario planning started', date: 'Oct 1, 2024', detail: 'Initiation of scenario (renew, resize, relocate, terminate)', tone: 'info' },
  { title: 'Notice deadline', date: 'Nov 3, 2024', detail: 'Last date to send notice to terminate or change', tone: 'warning' },
  { title: 'Scenario decision finalized', date: 'Nov 15, 2024', detail: 'Internal decision reached', tone: 'success' },
  { title: 'Auto-renewal trigger', date: 'Dec 3, 2024', detail: 'Date auto-renew activates unless stopped', tone: 'info' },
  { title: 'Renewal submitted', date: 'Dec 15, 2024', detail: 'Date renewal or renegotiation was officially initiated', tone: 'success' },
  { title: 'Term end', date: 'Feb 1, 2025', detail: 'Scheduled license expiration', tone: 'warning' },
  { title: 'Final payment due', date: 'Feb 1, 2025', detail: 'Optional if license is ending', tone: 'warning' },
  { title: 'Move-out / deactivation', date: 'Feb 3, 2025', detail: 'Space access terminated and deactivation completed', tone: 'neutral' },
  { title: 'Security deposit returned', date: 'Feb 15, 2025', detail: 'Security deposit processed and returned to client', tone: 'success' },
  { title: 'License archived', date: 'Feb 28, 2025', detail: 'License record archived and moved to historical data', tone: 'neutral' },
];
const DOT: Record<Tone, string> = {
  info: 'var(--ls-ocean-500)',
  success: 'var(--ls-status-success-dot)',
  warning: 'var(--ls-status-warning-dot)',
  neutral: 'var(--ls-neutral-400)',
};

const PAYMENTS = [
  { date: 'Jan 1, 2025', amount: '$7,200.00', method: 'ACH transfer', ref: 'TXN-2025-001', status: 'Completed' },
  { date: 'Dec 1, 2024', amount: '$7,200.00', method: 'ACH transfer', ref: 'TXN-2024-012', status: 'Completed' },
  { date: 'Nov 1, 2024', amount: '$7,200.00', method: 'ACH transfer', ref: 'TXN-2024-011', status: 'Completed' },
  { date: 'Oct 1, 2024', amount: '$7,200.00', method: 'ACH transfer', ref: 'TXN-2024-010', status: 'Completed' },
  { date: 'Sep 1, 2024', amount: '$7,200.00', method: 'ACH transfer', ref: 'TXN-2024-009', status: 'Completed' },
];

const DOCUMENTS = [
  { name: 'Contoso Office Park - License Agreement.pdf', size: '2.4 MB', uploaded: 'Jan 1, 2024' },
  { name: 'Amendment 1 - Rate Adjustment.pdf', size: '850 KB', uploaded: 'Jul 15, 2024' },
  { name: 'Insurance Certificate 2024.pdf', size: '1.2 MB', uploaded: 'Dec 1, 2023' },
  { name: 'Security Deposit Receipt.pdf', size: '425 KB', uploaded: 'Jan 5, 2024' },
  { name: 'Suite 420 Floor Plan.pdf', size: '3.1 MB', uploaded: 'Dec 20, 2023' },
  { name: 'Parking Space Agreement.pdf', size: '680 KB', uploaded: 'Jan 10, 2024' },
  { name: 'Building Rules and Regulations.pdf', size: '1.8 MB', uploaded: 'Dec 15, 2023' },
];

const TABS = [
  { value: 'overview', label: 'Overview' },
  { value: 'timeline', label: 'Timeline' },
  { value: 'payments', label: 'Payments' },
  { value: 'documents', label: 'Documents' },
];

const sectionTitle: React.CSSProperties = { fontSize: 16, fontWeight: 600, color: 'var(--ls-text-heading)', margin: '0 0 16px' };
const section: React.CSSProperties = { paddingBottom: 24, marginBottom: 24, borderBottom: '1px solid var(--ls-border-hairline)' };
const panel: React.CSSProperties = { outline: 'none' };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LicenseDetailModal({ isOpen, onClose, onSave, licenseData }: LicenseDetailModalProps) {
  const [formData, setFormData] = useState<Record<FormKey, string>>({
    licenseId: licenseData?.licenseId || 'SLA-2024-014',
    operator: licenseData?.operator || 'Contoso Office Properties',
    address1: licenseData?.address1 || '100 Contoso Office Park',
    address2: licenseData ? (licenseData.address2 ?? '') : 'Suite 420',
    city: licenseData?.city || 'Minneapolis',
    state: licenseData?.state || 'MN',
    zip: licenseData ? (licenseData.zip ?? '') : '55401',
    country: licenseData?.country || 'UNITED STATES',
    agreementType: licenseData?.agreementType || 'Dedicated (External License)',
    status: licenseData?.status || 'Active',
    size: licenseData?.size || '4,200 RSF',
    owner: licenseData ? (licenseData.owner ?? '') : 'Jennifer Li',
    seats: licenseData?.seats || '28',
    monthlyCost: licenseData?.monthlyCost || '7,200',
    annualizedCost: licenseData?.annualizedCost || '86,400',
    securityDeposit: licenseData ? (licenseData.securityDeposit ?? '') : '14,400',
    currency: licenseData?.currency || 'USD - US Dollar',
    paidBy: licenseData?.paidBy || 'Customer',
    fundingSource: licenseData?.fundingSource || '',
    contractType: licenseData?.contractType || 'Fixed-Term',
    renewalMechanism: licenseData?.renewalMechanism || 'Auto-Renewal',
    termStart: licenseData?.termStart || '2024-01-31',
    termEnd: licenseData ? (licenseData.termEnd ?? '') : '2025-02-01',
    notificationPeriod: licenseData?.notificationPeriod || '30 Days',
    primaryContact: licenseData ? (licenseData.primaryContact ?? '') : 'Sarah Johnson',
    contactEmail: licenseData ? (licenseData.contactEmail ?? '') : 'sarah@contoso-office.com',
    notes: licenseData?.notes || '',
  });
  const [tab, setTab] = useState('overview');
  const [errors, setErrors] = useState<Partial<Record<FormKey, string>>>({});

  const handleInputChange = (field: FormKey, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: undefined }));
  };

  // Inline validation: errors show under the field; Save jumps back to Overview where the fields live.
  const validate = () => {
    const next: Partial<Record<FormKey, string>> = {};
    if (!String(formData.licenseId).trim()) next.licenseId = 'Enter a license ID';
    if (!String(formData.operator).trim()) next.operator = 'Enter the operator';
    if (formData.contactEmail && !EMAIL_RE.test(formData.contactEmail)) next.contactEmail = 'Enter a valid email address';
    if (formData.termStart && formData.termEnd && formData.termEnd < formData.termStart) next.termEnd = 'End date must be after the start date';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = () => {
    if (!validate()) { setTab('overview'); return; }
    onSave(formData);
  };

  const renderField = (f: FieldDef) => {
    const id = `ldm-${f.key}`;
    const err = errors[f.key];
    return (
      <div key={f.key} className={`ls-field${f.wide ? ' is-wide' : ''}`}>
        <label htmlFor={id}>{f.label}</label>
        {f.options ? (
          <select
            id={id}
            className="ls-select"
            value={formData[f.key]}
            onChange={e => handleInputChange(f.key, e.target.value)}
          >
            {f.placeholder && <option value="">{f.placeholder}</option>}
            {f.options.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        ) : (
          <input
            id={id}
            className="ls-input"
            type={f.type ?? 'text'}
            value={formData[f.key]}
            placeholder={f.placeholder}
            onChange={e => handleInputChange(f.key, e.target.value)}
            aria-invalid={err ? true : undefined}
            aria-describedby={err ? `${id}-err` : undefined}
          />
        )}
        {err && <p id={`${id}-err`} className="ls-error" style={{ margin: 0 }}>{err}</p>}
      </div>
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent size="lg" className="p-0" style={{ height: 'min(90vh, 860px)' }}>
        <DialogHeader>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <DialogTitle>License details</DialogTitle>
            <StatusBadge label={licenseData?.status || formData.status} />
          </div>
          <DialogDescription>{formData.licenseId} · Last updated Aug 15 by jli@techco.com</DialogDescription>
        </DialogHeader>

        <TabsPrimitive.Root value={tab} onValueChange={setTab} style={{ display: 'flex', flexDirection: 'column', flex: '1 1 auto', minHeight: 0 }}>
          <TabsPrimitive.List className="ls-tabs" aria-label="License sections" style={{ padding: '0 24px', flex: 'none', overflowX: 'auto' }}>
            {TABS.map(t => (
              <TabsPrimitive.Trigger key={t.value} value={t.value} style={{ whiteSpace: 'nowrap', fontSize: 14 }}>{t.label}</TabsPrimitive.Trigger>
            ))}
          </TabsPrimitive.List>

          <DialogBody>
            {/* Overview */}
            <TabsPrimitive.Content value="overview" style={panel}>
              {SECTIONS.map(s => (
                <section key={s.title} style={section}>
                  <h3 style={sectionTitle}>{s.title}</h3>
                  <div className="ls-form-grid">{s.fields.map(renderField)}</div>
                </section>
              ))}
              <section>
                <h3 style={sectionTitle}>Notes</h3>
                <div className="ls-field">
                  <label htmlFor="ldm-notes">Additional notes</label>
                  <textarea
                    id="ldm-notes"
                    className="ls-input"
                    value={formData.notes}
                    onChange={e => handleInputChange('notes', e.target.value)}
                    placeholder="Add any notes about this license"
                  />
                </div>
              </section>
            </TabsPrimitive.Content>

            {/* Timeline */}
            <TabsPrimitive.Content value="timeline" style={panel}>
              <h3 style={sectionTitle}>License lifecycle</h3>
              <ol style={{ listStyle: 'none', margin: 0, padding: 0, position: 'relative' }}>
                <span aria-hidden="true" style={{ position: 'absolute', left: 5, top: 14, bottom: 14, width: 2, background: 'var(--ls-neutral-200)' }} />
                {TIMELINE.map(e => (
                  <li key={e.title} style={{ position: 'relative', display: 'grid', gridTemplateColumns: '12px minmax(0, 1fr) auto', columnGap: 16, padding: '10px 0' }}>
                    <span aria-hidden="true" style={{ width: 12, height: 12, marginTop: 4, borderRadius: '50%', background: DOT[e.tone], boxShadow: '0 0 0 2px var(--ls-surface-card)', zIndex: 1 }} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--ls-text-heading)' }}>{e.title}</div>
                      <div style={{ fontSize: 13, color: 'var(--ls-text-secondary)', marginTop: 2 }}>{e.detail}</div>
                    </div>
                    <span style={{ fontSize: 13, color: 'var(--ls-text-muted)', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{e.date}</span>
                  </li>
                ))}
              </ol>
            </TabsPrimitive.Content>

            {/* Payments */}
            <TabsPrimitive.Content value="payments" style={panel}>
              <section style={section}>
                <h3 style={sectionTitle}>Payment summary</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 16 }}>
                  {[
                    { label: 'Total paid', value: '$86,400' },
                    { label: 'Outstanding balance', value: '$0.00' },
                    { label: 'Next payment', value: 'Feb 1, 2025' },
                  ].map(s => (
                    <div key={s.label} className="ls-card" style={{ padding: 16 }}>
                      <div className="ls-stat">
                        <span className="ls-stat__label">{s.label}</span>
                        <span className="ls-figure" style={{ fontSize: 20 }}>{s.value}</span>
                      </div>
                    </div>
                  ))}
                  <div className="ls-card" style={{ padding: 16 }}>
                    <div className="ls-stat">
                      <span className="ls-stat__label">Payment status</span>
                      <span><StatusBadge label="Current" tone="green" /></span>
                    </div>
                  </div>
                </div>
              </section>

              <section style={section}>
                <h3 style={sectionTitle}>Payment history</h3>
                <div className="ls-table-wrap">
                  <table className="ls-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th className="ls-num">Amount</th>
                        <th>Method</th>
                        <th>Reference</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {PAYMENTS.map(p => (
                        <tr key={p.ref}>
                          <td>{p.date}</td>
                          <td className="ls-num"><strong>{p.amount}</strong></td>
                          <td>{p.method}</td>
                          <td>{p.ref}</td>
                          <td><StatusBadge label={p.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="ls-table-foot" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 13, color: 'var(--ls-text-secondary)' }}>Showing 5 of 12 payments</span>
                    <button type="button" className="ls-btn ls-btn--secondary ls-btn--sm">View all payments</button>
                  </div>
                </div>
              </section>

              <section>
                <h3 style={sectionTitle}>Payment settings</h3>
                <dl className="ls-kv ls-kv--tight" style={{ maxWidth: 560 }}>
                  <dt>Payment method</dt><dd>ACH transfer, account ending 4567</dd>
                  <dt>Billing frequency</dt><dd>Monthly, 1st of each month</dd>
                  <dt>Auto-pay</dt><dd><StatusBadge label="Enabled" tone="green" /><span style={{ fontWeight: 400, color: 'var(--ls-text-secondary)' }}>since Jan 1, 2024</span></dd>
                  <dt>Billing contact</dt><dd>finance@techco.com</dd>
                </dl>
              </section>
            </TabsPrimitive.Content>

            {/* Documents */}
            <TabsPrimitive.Content value="documents" style={panel}>
              <section style={section}>
                <div style={{ border: '1px dashed var(--ls-border-control)', borderRadius: 'var(--ls-radius-md)', padding: 24, textAlign: 'center', display: 'grid', justifyItems: 'center', gap: 8 }}>
                  <h3 style={{ ...sectionTitle, margin: 0 }}>Upload documents</h3>
                  <p style={{ margin: 0, fontSize: 14, color: 'var(--ls-text-secondary)' }}>Drag and drop files here, or choose files</p>
                  <button type="button" className="ls-btn ls-btn--secondary" style={{ marginTop: 4 }}><Upload aria-hidden="true" />Choose files</button>
                  <p style={{ margin: 0, fontSize: 12, color: 'var(--ls-text-muted)' }}>PDF, DOC or DOCX, up to 10 MB</p>
                </div>
              </section>

              <section>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, marginBottom: 12 }}>
                  <h3 style={{ ...sectionTitle, margin: 0 }}>Document library</h3>
                  <span style={{ fontSize: 13, color: 'var(--ls-text-muted)' }}>{DOCUMENTS.length} documents</span>
                </div>
                <div className="ls-table-wrap">
                  <table className="ls-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th className="ls-num">Size</th>
                        <th>Uploaded</th>
                        <th><span className="sr-only">Actions</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {DOCUMENTS.map(d => (
                        <tr key={d.name}>
                          <td className="is-truncate" title={d.name} style={{ maxWidth: 360 }}><strong>{d.name}</strong></td>
                          <td className="ls-num">{d.size}</td>
                          <td>{d.uploaded}</td>
                          <td style={{ textAlign: 'right', width: 1 }}>
                            <button type="button" className="ls-btn ls-btn--ghost ls-btn--sm" aria-label={`Download ${d.name}`} style={{ color: 'var(--ls-text-link)' }}>
                              <Download aria-hidden="true" />Download
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </TabsPrimitive.Content>
          </DialogBody>
        </TabsPrimitive.Root>

        <DialogFooter>
          <button type="button" className="ls-btn ls-btn--secondary" onClick={onClose}>Cancel</button>
          <button type="button" className="ls-btn ls-btn--primary" onClick={handleSave}>Save changes</button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
