import React, { useState } from 'react';
import { Mail, Phone, Building2, Bot, Pencil, Trash2, Plus, AlertCircle } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogHeader, DialogBody, DialogFooter } from './ui/dialog';
import { confirmAction } from './ui/confirm';
import { toast } from './ui/toast';
import { selectStyle } from './wm/ds';
import type { TeamMember, MemberType } from './data/mvpRequirements';
import '../styles/tm-v5.css';

// Filter lists show the MVP enum values, humanized for reading.
const ROLE_FILTERS = [
  'Unknown', 'ServiceProvider', 'ClientContact', 'LegalCounsel', 'DealCoordinator', 'RequirementsLead',
  'MarketLead', 'Other', 'RequirementsAgent', 'MarketplaceSearchAgent', 'CollectionEvaluationAgent',
];
const TYPE_FILTERS: MemberType[] = ['Unknown', 'Internal', 'External', 'Agent'];

// Roles a person can be added with (humanized).
const FORM_ROLES = ['Service Provider', 'Client Contact', 'Legal Counsel', 'Deal Coordinator', 'Requirements Lead', 'Market Lead', 'Other', 'Unknown'];
const FORM_TYPES: MemberType[] = ['Internal', 'External', 'Unknown'];

const humanize = (v: string) => v.replace(/([a-z])([A-Z])/g, '$1 $2');
const toEnum = (v: string) => v.replace(/\s+/g, '');
const initials = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '?';

const TYPE_BADGE: Record<MemberType, string> = { Internal: 'ls-badge--info', External: 'ls-badge--stage', Agent: 'ls-badge--info', Unknown: 'ls-badge--stage' };

interface FormState { name: string; email: string; role: string; type: MemberType; organization: string; phone: string }
const EMPTY: FormState = { name: '', email: '', role: 'Service Provider', type: 'Internal', organization: '', phone: '' };

interface Props {
  team: TeamMember[];
  onChange: (team: TeamMember[]) => void;
}

export function RequirementTeamTab({ team, onChange }: Props) {
  const [roleFilter, setRoleFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [dialog, setDialog] = useState<{ editId: string | null } | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({});

  const shown = team.filter((m) => (!roleFilter || m.role === roleFilter) && (!typeFilter || m.type === typeFilter));

  const openAdd = () => { setForm(EMPTY); setErrors({}); setDialog({ editId: null }); };
  const openEdit = (m: TeamMember) => {
    setForm({ name: m.name, email: m.email, role: humanize(m.role), type: m.type, organization: m.organization, phone: m.phone });
    setErrors({});
    setDialog({ editId: m.id });
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dialog) return;
    const errs: typeof errors = {};
    if (!form.name.trim()) errs.name = 'Enter a name.';
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errs.email = 'Enter an email address like name@company.com.';
    setErrors(errs);
    if (errs.name || errs.email) { document.getElementById(errs.name ? 'tm-member-name' : 'tm-member-email')?.focus(); return; }
    const data = { name: form.name.trim(), email: form.email.trim(), role: toEnum(form.role), type: form.type, organization: form.organization.trim(), phone: form.phone.trim() };
    onChange(
      dialog.editId
        ? team.map((m) => (m.id === dialog.editId ? { ...m, ...data } : m))
        : [...team, { id: `m-${Date.now()}`, ...data }],
    );
    toast.success(dialog.editId ? 'Team member updated' : `${data.name} added to the team`);
    setDialog(null);
  };
  const remove = async (m: TeamMember) => {
    const ok = await confirmAction({ title: `Remove ${m.name} from the team?`, body: 'They stop seeing updates for this requirement.', confirmLabel: 'Remove' });
    if (!ok) return;
    onChange(team.filter((x) => x.id !== m.id));
    toast.success(`${m.name} removed from the team`);
  };

  const err = (k: 'name' | 'email') => errors[k] && <span id={`tm-member-${k}-err`} className="tm-error" role="alert"><AlertCircle aria-hidden="true" />{errors[k]}</span>;

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <select aria-label="Filter by role" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} style={selectStyle}>
            <option value="">All roles</option>
            {ROLE_FILTERS.map((o) => <option key={o} value={o}>{humanize(o)}</option>)}
          </select>
          <select aria-label="Filter by type" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} style={selectStyle}>
            <option value="">All types</option>
            {TYPE_FILTERS.map((o) => <option key={o}>{o}</option>)}
          </select>
        </div>
        <button type="button" className="ls-btn ls-btn--secondary" onClick={openAdd}><Plus aria-hidden="true" />Add member</button>
      </div>

      {shown.length === 0 && (
        <div className="ls-empty" style={{ padding: '40px 16px' }}>
          <p style={{ margin: 0 }}>{team.length ? 'No team members match these filters.' : 'No one is on this team yet.'}</p>
        </div>
      )}

      <div>
        {shown.map((m) => {
          const agent = m.type === 'Agent';
          return (
            <div key={m.id} className="tm-item">
              <span className="ls-avatar" aria-hidden="true" style={{ width: 40, height: 40, flex: 'none', display: 'grid', placeItems: 'center', borderRadius: '50%', background: 'var(--ls-ocean-100)', color: 'var(--ls-ocean-600)', font: '600 14px/1 var(--ls-font)' }}>
                {agent ? <Bot size={20} /> : initials(m.name)}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span className="tm-item__title">{m.name}</span>
                  <span className={`ls-badge ${TYPE_BADGE[m.type]}`}>{m.type}</span>
                </div>
                <div className="tm-item__desc" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                  <span style={{ color: 'var(--ls-text-heading)', fontWeight: 500 }}>{agent && m.taskLabel ? m.taskLabel : humanize(m.role)}</span>
                  {!agent && m.organization && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>· <Building2 size={13} aria-hidden="true" />{m.organization}</span>}
                </div>
                {(m.email || m.phone) && (
                  <div className="tm-item__meta">
                    {m.email && <span><Mail aria-hidden="true" /><a className="ls-link" href={`mailto:${m.email}`} style={{ color: 'var(--ls-text-link)' }}>{m.email}</a></span>}
                    {m.phone && <span><Phone aria-hidden="true" />{m.phone}</span>}
                  </div>
                )}
                {m.description && <div className="tm-item__desc" style={{ marginTop: 6 }}>{m.description}</div>}
              </div>
              {!agent && (
                <div style={{ display: 'flex', gap: 2 }}>
                  <button type="button" className="tm-kebab" aria-label={`Edit ${m.name}`} title="Edit" onClick={() => openEdit(m)}><Pencil aria-hidden="true" style={{ width: 16, height: 16 }} /></button>
                  <button type="button" className="tm-kebab is-danger" aria-label={`Remove ${m.name}`} title="Remove" onClick={() => void remove(m)}><Trash2 aria-hidden="true" style={{ width: 16, height: 16 }} /></button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <Dialog open={dialog !== null} onOpenChange={(o) => { if (!o) setDialog(null); }}>
        <DialogContent size="sm" className="p-0">
          <form onSubmit={submit} noValidate style={{ display: 'contents' }}>
            <DialogHeader>
              <DialogTitle>{dialog?.editId ? 'Edit team member' : 'Add team member'}</DialogTitle>
              <DialogDescription>People who work on this requirement, at LiquidSpace or the customer.</DialogDescription>
            </DialogHeader>
            <DialogBody className="tm-form">
              <div className="tm-field">
                <label htmlFor="tm-member-name">Name <span className="tm-req" aria-hidden="true">*</span></label>
                <input id="tm-member-name" className="ls-input" autoFocus value={form.name} aria-required="true" aria-invalid={errors.name ? true : undefined} aria-describedby={errors.name ? 'tm-member-name-err' : undefined}
                  onChange={(e) => { setForm({ ...form, name: e.target.value }); if (errors.name) setErrors({ ...errors, name: undefined }); }} />
                {err('name')}
              </div>
              <div className="tm-field">
                <label htmlFor="tm-member-email">Email</label>
                <input id="tm-member-email" type="email" className="ls-input" value={form.email} aria-invalid={errors.email ? true : undefined} aria-describedby={errors.email ? 'tm-member-email-err' : undefined}
                  onChange={(e) => { setForm({ ...form, email: e.target.value }); if (errors.email) setErrors({ ...errors, email: undefined }); }} />
                {err('email')}
              </div>
              <div className="tm-grid2">
                <div className="tm-field">
                  <label htmlFor="tm-member-role">Role</label>
                  <select id="tm-member-role" className="ls-select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                    {FORM_ROLES.map((o) => <option key={o}>{o}</option>)}
                  </select>
                </div>
                <div className="tm-field">
                  <label htmlFor="tm-member-type">Type</label>
                  <select id="tm-member-type" className="ls-select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as MemberType })}>
                    {FORM_TYPES.map((o) => <option key={o}>{o}</option>)}
                  </select>
                </div>
              </div>
              <div className="tm-grid2">
                <div className="tm-field">
                  <label htmlFor="tm-member-org">Organization</label>
                  <input id="tm-member-org" className="ls-input" value={form.organization} onChange={(e) => setForm({ ...form, organization: e.target.value })} />
                </div>
                <div className="tm-field">
                  <label htmlFor="tm-member-phone">Phone</label>
                  <input id="tm-member-phone" type="tel" className="ls-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
              </div>
            </DialogBody>
            <DialogFooter>
              <button type="button" className="ls-btn ls-btn--secondary" onClick={() => setDialog(null)}>Cancel</button>
              <button type="submit" className="ls-btn ls-btn--primary">{dialog?.editId ? 'Save changes' : 'Add member'}</button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
