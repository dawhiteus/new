import React, { useState, useRef } from 'react';
import { PageHeader } from './PageHeader';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogBody, DialogFooter, DialogClose } from './ui/dialog';
import { Settings, Plus, Download, Upload, Copy } from 'lucide-react';
import { toast } from './ui/toast';
import { confirmAction } from './ui/confirm';
import { StatusBadge, Pager } from './wm/ds';
import { RowMenu, KV, usePaging } from './WorkplaceSearches';
import '../styles/wm-activity-v5.css';

// ─── Types ────────────────────────────────────────────────────────────────────

type SetupSection = 'general' | 'admins' | 'enrollment' | 'integrations';

interface WorkplaceSetupProps {
  onAIAssistantOpen?: () => void;
  isAIDrawerOpen?: boolean;
}

interface Admin {
  id: string;
  name: string;
  email: string;
  created: string;
  role: string;
  status: 'Active' | 'Invited';
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const MOCK_ADMINS: Admin[] = [
  { id: '1',  name: 'Amanda Foley',   email: 'amanda.foley@teltech.com',  created: '03/12/2022', role: 'Admin', status: 'Active' },
  { id: '2',  name: 'Brian Calloway', email: 'brian.c@teltech.com',       created: '01/04/2021', role: 'Admin', status: 'Active' },
  { id: '3',  name: 'Carmen Diaz',    email: 'carmen.diaz@teltech.com',   created: '06/18/2022', role: 'Admin', status: 'Active' },
  { id: '4',  name: 'Derek Lam',      email: 'derek.lam@teltech.com',     created: '09/02/2022', role: 'Admin', status: 'Active' },
  { id: '5',  name: 'Elena Petrova',  email: 'elena.petrova@teltech.com', created: '11/29/2022', role: 'Admin', status: 'Active' },
  { id: '6',  name: 'Frank Osei',     email: 'frank.osei@teltech.com',    created: '02/14/2023', role: 'Admin', status: 'Active' },
  { id: '7',  name: 'Grace Kim',      email: 'grace.kim@teltech.com',     created: '04/07/2023', role: 'Admin', status: 'Active' },
  { id: '8',  name: 'Hannah Berg',    email: 'hannah.berg@teltech.com',   created: '07/21/2023', role: 'Admin', status: 'Active' },
  { id: '9',  name: 'Ivan Sokolov',   email: 'ivan.sokolov@teltech.com',  created: '10/03/2023', role: 'Admin', status: 'Active' },
  { id: '10', name: 'Julia Mendes',   email: 'julia.mendes@teltech.com',  created: '01/16/2024', role: 'Admin', status: 'Active' },
  { id: '11', name: 'Kevin Wright',   email: 'kevin.wright@teltech.com',  created: '03/28/2024', role: 'Admin', status: 'Active' },
  { id: '12', name: 'Laura Chen',     email: 'laura.chen@teltech.com',    created: '06/09/2024', role: 'Admin', status: 'Active' },
  { id: '13', name: 'Marcus Hill',    email: 'marcus.hill@teltech.com',   created: '09/22/2024', role: 'Admin', status: 'Active' },
  { id: '14', name: 'Nina Rossi',     email: 'nina.rossi@teltech.com',    created: '12/05/2024', role: 'Admin', status: 'Active' },
  { id: '15', name: 'Oscar Vega',     email: 'oscar.vega@teltech.com',    created: '02/18/2025', role: 'Admin', status: 'Active' },
  { id: '16', name: 'Priya Nair',     email: 'priya.nair@teltech.com',    created: '05/30/2025', role: 'Admin', status: 'Invited' },
];

// ─── Shared sub-components ────────────────────────────────────────────────────

function Card({ title, sub, action, flush, children }: { title: string; sub?: string; action?: React.ReactNode; flush?: boolean; children: React.ReactNode }) {
  return (
    <section className="wma-card" style={{ marginBottom: 20, overflow: 'hidden' }}>
      <div className="wma-card__head" style={{ padding: '20px 24px 0', marginBottom: flush ? 16 : 0 }}>
        <div>
          <h2 className="wma-card__title">{title}</h2>
          {sub && <p className="wma-card__sub">{sub}</p>}
        </div>
        {action}
      </div>
      <div style={{ padding: flush ? 0 : '16px 24px 24px' }}>{children}</div>
    </section>
  );
}

function Toggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <div>
      <label className="wma-toggle">
        <input type="checkbox" role="switch" className="ls-toggle" checked={checked} onChange={e => onChange(e.target.checked)} />
        {label}
      </label>
      {hint && <span className="wma-toggle__hint" style={{ marginTop: 4 }}>{hint}</span>}
    </div>
  );
}

function FieldRow({ label, htmlFor, children }: { label: string; htmlFor?: string; children: React.ReactNode }) {
  return (
    <div className="wma-row">
      {htmlFor ? <label htmlFor={htmlFor}>{label}</label> : <span className="wma-row__label">{label}</span>}
      <div style={{ minWidth: 0 }}>{children}</div>
    </div>
  );
}

const SaveBtn = ({ onClick, label = 'Save' }: { onClick: () => void; label?: string }) => (
  <div className="wma-actions"><button type="button" className="ls-btn ls-btn--primary" onClick={onClick}>{label}</button></div>
);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ─── Section: General ─────────────────────────────────────────────────────────

function GeneralSection() {
  const [form, setForm] = useState({
    name: 'Tel Tech',
    description: 'Tel Tech coworking support programme. Gives employees who live far from a Tel Tech office on-demand workspace near home.',
    contactName: 'Amanda Foley',
    contactEmail: 'coworkingspace@teltech.com',
    address1: '525 Market St',
    address2: '',
    city: 'San Francisco',
    state: 'CA',
    zip: '94103',
    country: 'United States',
    salesRep: 'Matthew Weiner',
    accountManager: 'Sarah Chen',
    accountStatus: 'Active',
  });
  const [tried, setTried] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));
  const errs = {
    name: !form.name.trim() ? 'Enter a name.' : '',
    contactEmail: !EMAIL_RE.test(form.contactEmail.trim()) ? 'Enter an email like name@company.com.' : '',
  };
  const save = () => {
    setTried(true);
    if (errs.name || errs.contactEmail) return;
    toast.success('General settings saved');
  };

  return (
    <Card title="General">
      <div className="wma-form">
        <FieldRow label="Name" htmlFor="su-name">
          <input id="su-name" className="ls-input" value={form.name} onChange={set('name')} aria-invalid={tried && !!errs.name} />
          {tried && errs.name && <p className="wma-error" style={{ marginTop: 6 }}>{errs.name}</p>}
        </FieldRow>
        <FieldRow label="Description" htmlFor="su-desc">
          <textarea id="su-desc" className="ls-input" value={form.description} onChange={set('description')} />
        </FieldRow>
        <FieldRow label="Contact name" htmlFor="su-cname">
          <input id="su-cname" className="ls-input" value={form.contactName} onChange={set('contactName')} />
        </FieldRow>
        <FieldRow label="Contact email" htmlFor="su-cemail">
          <input id="su-cemail" type="email" className="ls-input" value={form.contactEmail} onChange={set('contactEmail')} aria-invalid={tried && !!errs.contactEmail} />
          {tried && errs.contactEmail && <p className="wma-error" style={{ marginTop: 6 }}>{errs.contactEmail}</p>}
        </FieldRow>
        <FieldRow label="Location">
          <div className="wma-addr">
            <input className="ls-input" placeholder="Address line 1" aria-label="Address line 1" value={form.address1} onChange={set('address1')} />
            <input className="ls-input" placeholder="Address line 2" aria-label="Address line 2" value={form.address2} onChange={set('address2')} />
            <div className="wma-addr__city">
              <input className="ls-input" placeholder="City" aria-label="City" value={form.city} onChange={set('city')} />
              <input className="ls-input" placeholder="State" aria-label="State" value={form.state} onChange={set('state')} />
              <input className="ls-input" placeholder="Zip" aria-label="Zip" value={form.zip} onChange={set('zip')} />
            </div>
            <select className="ls-select" aria-label="Country" value={form.country} onChange={set('country')}>
              {['United States', 'Canada', 'United Kingdom', 'Ireland', 'Germany', 'France', 'India', 'Australia'].map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
        </FieldRow>
        <FieldRow label="Primary sales rep" htmlFor="su-rep">
          <select id="su-rep" className="ls-select" value={form.salesRep} onChange={set('salesRep')}>
            <option>Matthew Weiner</option><option>Sarah Chen</option><option>Michael Torres</option>
          </select>
        </FieldRow>
        <FieldRow label="Account manager" htmlFor="su-am">
          <select id="su-am" className="ls-select" value={form.accountManager} onChange={set('accountManager')}>
            <option>Sarah Chen</option><option>Matthew Weiner</option><option>Michael Torres</option>
          </select>
        </FieldRow>
        <FieldRow label="Account status" htmlFor="su-status">
          <select id="su-status" className="ls-select" value={form.accountStatus} onChange={set('accountStatus')}>
            <option>Active</option><option>Trial</option><option>Suspended</option><option>Churned</option>
          </select>
        </FieldRow>
        <SaveBtn onClick={save} />
      </div>
    </Card>
  );
}

// ─── Section: Admins ──────────────────────────────────────────────────────────

function AdminsSection() {
  const [admins, setAdmins] = useState<Admin[]>(MOCK_ADMINS);
  const [addOpen, setAddOpen] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const { slice, pager } = usePaging(admins);

  const openAdd = () => { setNewEmail(''); setEmailError(''); setAddOpen(true); };

  const handleAdd = () => {
    const email = newEmail.trim();
    if (!email) { setEmailError('Enter an email address.'); return; }
    if (!EMAIL_RE.test(email)) { setEmailError('Enter an email like name@teltech.com.'); return; }
    if (admins.some(a => a.email.toLowerCase() === email.toLowerCase())) { setEmailError('This person is already an admin.'); return; }
    const name = email.split('@')[0].split(/[._-]/).map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ');
    setAdmins(a => [...a, {
      id: String(Date.now()), name, email,
      created: new Date().toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }),
      role: 'Admin', status: 'Invited',
    }]);
    setAddOpen(false);
    toast.success(`Invite sent to ${email}`);
  };

  const removeAdmin = async (a: Admin) => {
    const ok = await confirmAction({ title: `Remove ${a.name}?`, body: `${a.name} loses admin access to Workplace Manager straight away.`, confirmLabel: 'Remove admin' });
    if (!ok) return;
    const index = admins.findIndex(x => x.id === a.id);
    setAdmins(list => list.filter(x => x.id !== a.id));
    toast.success(`${a.name} removed`, { action: { label: 'Undo', onClick: () => setAdmins(list => { const next = [...list]; next.splice(index, 0, a); return next; }) } });
  };

  return (
    <>
      <Card
        title="Admins"
        sub="People who can manage this Workplace Manager account."
        flush
        action={<button type="button" className="ls-btn ls-btn--primary" onClick={openAdd}><Plus aria-hidden="true" /> Add admin</button>}
      >
        <div className="wma-scroll">
          <table className="ls-table wma-table">
            <thead>
              <tr><th>Name</th><th>Email</th><th>Created</th><th>Role</th><th>Status</th><th className="is-act"><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody>
              {slice.map(a => (
                <tr key={a.id}>
                  <td className="is-strong">{a.name}</td>
                  <td className="is-trunc is-muted" title={a.email}>{a.email}</td>
                  <td>{a.created}</td>
                  <td>{a.role}</td>
                  <td><StatusBadge label={a.status} tone={a.status === 'Active' ? 'green' : 'amber'} /></td>
                  <td className="is-act">
                    <RowMenu label={`Actions for ${a.name}`} items={[
                      ...(a.status === 'Invited' ? [{ label: 'Resend invite', onSelect: () => toast.success(`Invite resent to ${a.email}`) }] : []),
                      { label: 'Remove admin', danger: true, onSelect: () => removeAdmin(a) },
                    ]} />
                  </td>
                </tr>
              ))}
              {slice.length === 0 && <tr><td colSpan={6} className="is-empty">No admins yet. Add one to share the work.</td></tr>}
            </tbody>
          </table>
        </div>
        <Pager {...pager} />
      </Card>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent size="sm" className="p-0 wma-dlg">
          <DialogHeader>
            <DialogTitle>Add admin</DialogTitle>
            <DialogDescription>We will email them an invite to Workplace Manager.</DialogDescription>
          </DialogHeader>
          <form onSubmit={e => { e.preventDefault(); handleAdd(); }} style={{ display: 'contents' }}>
            <DialogBody>
              <div className="wma-field">
                <label htmlFor="su-admin-email">Email</label>
                <input
                  id="su-admin-email" type="email" className="ls-input" placeholder="name@teltech.com" autoFocus
                  value={newEmail} onChange={e => { setNewEmail(e.target.value); if (emailError) setEmailError(''); }}
                  aria-invalid={!!emailError} aria-describedby={emailError ? 'su-admin-email-err' : undefined}
                />
                {emailError && <p id="su-admin-email-err" className="wma-error">{emailError}</p>}
              </div>
            </DialogBody>
            <DialogFooter>
              <DialogClose asChild><button type="button" className="ls-btn ls-btn--secondary">Cancel</button></DialogClose>
              <button type="submit" className="ls-btn ls-btn--primary">Send invite</button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ─── Section: Enrollment & SSO ────────────────────────────────────────────────

function EnrollmentSection() {
  const [autoEnroll, setAutoEnroll] = useState(true);
  const [ssoEnabled, setSsoEnabled] = useState(true);
  const [emailDomains, setEmailDomains] = useState('teltech.com');
  const [idpTarget, setIdpTarget] = useState('https://teltech.okta.com/app/liquidspace/exk8colwbmiQPU3BY357/sso/saml');
  const [idpLogout, setIdpLogout] = useState('https://teltech.okta.com/login/signout');
  const [sessionExp, setSessionExp] = useState('480');
  const [authContext, setAuthContext] = useState('PasswordProtectedTransport');
  const [authComparison, setAuthComparison] = useState('exact');
  const [signRequests, setSignRequests] = useState(true);
  const [forceAuthn, setForceAuthn] = useState(false);
  const [allowUnsolicited, setAllowUnsolicited] = useState(true);
  const [scimEnabled, setScimEnabled] = useState(true);
  const [scimSyncProfile, setScimSyncProfile] = useState(true);
  const [scimDeactivate, setScimDeactivate] = useState(true);
  const [scimGroups, setScimGroups] = useState(false);
  const certFileRef = useRef<HTMLInputElement>(null);
  const acs = 'https://liquidspace.com/auth/saml/callback?org=teltech';
  const sessionBad = !/^\d+$/.test(sessionExp.trim()) || Number(sessionExp) < 5;

  const regenerate = async (what: 'client secret' | 'token') => {
    const ok = await confirmAction({
      title: `Generate a new ${what}?`,
      body: `The current ${what} stops working at once. Update your identity provider with the new one or provisioning will fail.`,
      confirmLabel: `Generate new ${what}`,
    });
    if (ok) toast.success(`New ${what} generated`);
  };

  return (
    <>
      <Card title="Enrolment">
        <div className="wma-toggles" style={{ marginTop: 0 }}>
          <Toggle label="Enrol people automatically" checked={autoEnroll} onChange={setAutoEnroll}
            hint="People with a verified email on an approved domain join on their first sign-in." />
        </div>
        <SaveBtn onClick={() => toast.success('Enrolment saved')} />
      </Card>

      <Card title="Single sign-on" sub="Basic settings">
        <div className="wma-form">
          <div className="wma-toggles"><Toggle label="Enable SSO" checked={ssoEnabled} onChange={setSsoEnabled} /></div>
          <FieldRow label="Email domains" htmlFor="su-domains">
            <input id="su-domains" className="ls-input" value={emailDomains} onChange={e => setEmailDomains(e.target.value)} placeholder="example.com, example.org" />
          </FieldRow>
          <FieldRow label="Assertion consumer endpoint" htmlFor="su-acs">
            <div className="wma-inline">
              <input id="su-acs" className="ls-input" readOnly value={acs} />
              <button type="button" className="ls-btn ls-btn--secondary ls-btn--icon" aria-label="Copy endpoint" title="Copy"
                onClick={() => { navigator.clipboard?.writeText(acs); toast.success('Copied'); }}>
                <Copy aria-hidden="true" />
              </button>
            </div>
          </FieldRow>
          <div className="wma-actions" style={{ marginTop: 4 }}>
            <button type="button" className="ls-btn ls-btn--secondary" onClick={() => toast.info('Downloading federation metadata')}>
              <Download aria-hidden="true" /> Download federation metadata
            </button>
          </div>
        </div>
      </Card>

      <Card title="Single sign-on" sub="Advanced settings">
        <div className="wma-form">
          <FieldRow label="IdP SSO target URL" htmlFor="su-idp">
            <input id="su-idp" className="ls-input" value={idpTarget} onChange={e => setIdpTarget(e.target.value)} />
          </FieldRow>
          <FieldRow label="IdP logout URL" htmlFor="su-logout">
            <input id="su-logout" className="ls-input" value={idpLogout} onChange={e => setIdpLogout(e.target.value)} />
          </FieldRow>
          <FieldRow label="Session length (minutes)" htmlFor="su-session">
            <input id="su-session" className="ls-input" inputMode="numeric" style={{ maxWidth: 160 }} value={sessionExp} onChange={e => setSessionExp(e.target.value)} aria-invalid={sessionBad} />
            {sessionBad && <p className="wma-error" style={{ marginTop: 6 }}>Enter a whole number of minutes, 5 or more.</p>}
          </FieldRow>
          <FieldRow label="IdP x509 certificate">
            <button type="button" className="wma-drop" onClick={() => certFileRef.current?.click()}>
              <Upload aria-hidden="true" />
              <span>Drop your certificate here, or <b>browse</b></span>
              <span className="wma-meta">Current: teltech-okta-2026.pem, expires Mar 2027</span>
            </button>
            <input ref={certFileRef} type="file" hidden onChange={() => toast.success('Certificate uploaded')} />
          </FieldRow>
          <FieldRow label="Authentication context" htmlFor="su-ctx">
            <select id="su-ctx" className="ls-select" value={authContext} onChange={e => setAuthContext(e.target.value)}>
              {['PasswordProtectedTransport', 'Password', 'X509', 'Kerberos', 'unspecified'].map(v => <option key={v} value={v}>{v}</option>)}
            </select>
          </FieldRow>
          <FieldRow label="Context comparison" htmlFor="su-cmp">
            <select id="su-cmp" className="ls-select" value={authComparison} onChange={e => setAuthComparison(e.target.value)}>
              {['exact', 'minimum', 'maximum', 'better'].map(v => <option key={v} value={v}>{v}</option>)}
            </select>
          </FieldRow>
          <div className="wma-toggles" style={{ marginTop: 18 }}>
            <Toggle label="Sign AuthN requests" checked={signRequests} onChange={setSignRequests} />
            <Toggle label="Force re-authentication" checked={forceAuthn} onChange={setForceAuthn} />
            <Toggle label="Allow unsolicited (IdP-initiated) responses" checked={allowUnsolicited} onChange={setAllowUnsolicited} />
          </div>
          <SaveBtn onClick={() => { if (sessionBad) return; toast.success('SSO settings saved'); }} />
        </div>
      </Card>

      <Card title="SCIM provisioning">
        <div className="wma-form">
          <FieldRow label="Client ID" htmlFor="su-scim-id">
            <input id="su-scim-id" className="ls-input" readOnly value="scim-teltech-8f4c21b0" />
          </FieldRow>
          <FieldRow label="Client secret" htmlFor="su-scim-secret">
            <div className="wma-inline">
              <input id="su-scim-secret" className="ls-input" readOnly value="••••••••••••••••••••••••" />
              <button type="button" className="ls-btn ls-btn--secondary" style={{ flex: 'none' }} onClick={() => regenerate('client secret')}>New secret</button>
            </div>
          </FieldRow>
          <FieldRow label="Token" htmlFor="su-scim-token">
            <div className="wma-inline">
              <input id="su-scim-token" className="ls-input" readOnly value="••••••••••••••••••••••••••••••••" />
              <button type="button" className="ls-btn ls-btn--secondary" style={{ flex: 'none' }} onClick={() => regenerate('token')}>New token</button>
            </div>
          </FieldRow>
          <div className="wma-toggles" style={{ marginTop: 18 }}>
            <Toggle label="Enable SCIM provisioning" checked={scimEnabled} onChange={setScimEnabled} />
            <Toggle label="Sync profile updates" checked={scimSyncProfile} onChange={setScimSyncProfile} />
            <Toggle label="Deactivate removed users" checked={scimDeactivate} onChange={setScimDeactivate} />
            <Toggle label="Sync group membership" checked={scimGroups} onChange={setScimGroups} />
          </div>
          <div className="wma-actions">
            <button type="button" className="ls-btn ls-btn--secondary" onClick={() => toast.info('SCIM data set from LiquidSpace')}>Set SCIM data from LiquidSpace</button>
            <button type="button" className="ls-btn ls-btn--primary" onClick={() => toast.success('SCIM settings saved')}>Save</button>
          </div>
        </div>
      </Card>
    </>
  );
}

// ─── Section: Integrations ────────────────────────────────────────────────────

interface ApiClient {
  id: string;
  name: string;
  grantTypes: string;
  scopes: string;
  impersonationScopes: string;
}

const INITIAL_API_CLIENTS: ApiClient[] = [
  {
    id: 'teltech-workplace-prod-4d92',
    name: 'Tel Tech Workplace Integration',
    grantTypes: 'client_credentials, authorization_code',
    scopes: 'reservations:read, reservations:write, members:read, reporting:read',
    impersonationScopes: 'members:impersonate',
  },
];

const ASSIGNABLE_CLIENTS: Record<string, Omit<ApiClient, 'impersonationScopes'>> = {
  'teltech-workplace-prod-4d92': INITIAL_API_CLIENTS[0],
  'teltech-workplace-staging-77e1': {
    id: 'teltech-workplace-staging-77e1',
    name: 'Tel Tech Workplace Integration (Staging)',
    grantTypes: 'client_credentials',
    scopes: 'reservations:read, members:read',
  },
};

function IntegrationsSection() {
  const [clients, setClients] = useState<ApiClient[]>(INITIAL_API_CLIENTS);
  const [assignOpen, setAssignOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [assignClient, setAssignClient] = useState('');
  const [assignScopes, setAssignScopes] = useState('');
  const [clientError, setClientError] = useState('');

  const openAssign = () => { setEditing(false); setAssignClient(''); setAssignScopes(''); setClientError(''); setAssignOpen(true); };

  const handleAssign = () => {
    if (!assignClient) { setClientError('Choose an API client.'); return; }
    const base = ASSIGNABLE_CLIENTS[assignClient];
    const existing = clients.find(c => c.id === assignClient);
    if (existing) {
      setClients(prev => prev.map(c => c.id === assignClient ? { ...c, impersonationScopes: assignScopes || 'None' } : c));
      toast.success('API client updated');
    } else {
      setClients(prev => [...prev, { ...base, impersonationScopes: assignScopes || 'None' }]);
      toast.success('API client assigned');
    }
    setAssignOpen(false);
  };

  const handleRevoke = async (client: ApiClient) => {
    const ok = await confirmAction({
      title: `Revoke ${client.name}?`,
      body: 'Integrations using this client lose access to this account straight away.',
      confirmLabel: 'Revoke access',
    });
    if (!ok) return;
    const index = clients.findIndex(c => c.id === client.id);
    setClients(prev => prev.filter(c => c.id !== client.id));
    toast.success('API client revoked', { action: { label: 'Undo', onClick: () => setClients(prev => { const next = [...prev]; next.splice(index, 0, client); return next; }) } });
  };

  return (
    <>
      <Card
        title="API clients"
        sub="Contact your LiquidSpace admin to create new API clients."
        action={<button type="button" className="ls-btn ls-btn--primary" onClick={openAssign}><Plus aria-hidden="true" /> Assign client</button>}
      >
        {clients.length === 0 && (
          <div className="ls-empty" style={{ padding: '32px 16px' }}>
            <p style={{ margin: 0 }}>No API clients assigned.</p>
            <button type="button" className="ls-btn ls-btn--secondary" onClick={openAssign}>Assign client</button>
          </div>
        )}
        {clients.map(client => (
          <div key={client.id} className="wma-client">
            <KV rows={[
              ['Client ID', client.id],
              ['Client secret', '••••••••••••••••••••••••'],
              ['Subscription key', '••••••••••••••••'],
              ['Name', client.name],
              ['Grant types', client.grantTypes],
              ['Scopes', client.scopes],
              ['Impersonation scopes', client.impersonationScopes],
            ]} />
            <RowMenu label={`Actions for ${client.name}`} items={[
              { label: 'Edit scopes', onSelect: () => { setEditing(true); setAssignClient(client.id); setAssignScopes(client.impersonationScopes === 'None' ? '' : client.impersonationScopes); setClientError(''); setAssignOpen(true); } },
              { label: 'Revoke access', danger: true, onSelect: () => handleRevoke(client) },
            ]} />
          </div>
        ))}
      </Card>

      <Card title="Slack" sub="Send booking notifications to your Slack workspace and help teams plan days together.">
        <button type="button" className="ls-btn ls-btn--secondary" onClick={() => toast.info('Redirecting to Slack')}>
          <svg width="18" height="18" viewBox="0 0 122.8 122.8" aria-hidden="true">
            <path d="M25.8 77.6c0 7.1-5.8 12.9-12.9 12.9S0 84.7 0 77.6s5.8-12.9 12.9-12.9h12.9v12.9zm6.5 0c0-7.1 5.8-12.9 12.9-12.9s12.9 5.8 12.9 12.9v32.3c0 7.1-5.8 12.9-12.9 12.9s-12.9-5.8-12.9-12.9V77.6z" fill="#e01e5a"/>
            <path d="M45.2 25.8c-7.1 0-12.9-5.8-12.9-12.9S38.1 0 45.2 0s12.9 5.8 12.9 12.9v12.9H45.2zm0 6.5c7.1 0 12.9 5.8 12.9 12.9s-5.8 12.9-12.9 12.9H12.9C5.8 58.1 0 52.3 0 45.2s5.8-12.9 12.9-12.9h32.3z" fill="#36c5f0"/>
            <path d="M97 45.2c0-7.1 5.8-12.9 12.9-12.9s12.9 5.8 12.9 12.9-5.8 12.9-12.9 12.9H97V45.2zm-6.5 0c0 7.1-5.8 12.9-12.9 12.9s-12.9-5.8-12.9-12.9V12.9C64.7 5.8 70.5 0 77.6 0s12.9 5.8 12.9 12.9v32.3z" fill="#2eb67d"/>
            <path d="M77.6 97c7.1 0 12.9 5.8 12.9 12.9s-5.8 12.9-12.9 12.9-12.9-5.8-12.9-12.9V97h12.9zm0-6.5c-7.1 0-12.9-5.8-12.9-12.9s5.8-12.9 12.9-12.9h32.3c7.1 0 12.9 5.8 12.9 12.9s-5.8 12.9-12.9 12.9H77.6z" fill="#ecb22e"/>
          </svg>
          Add to Slack
        </button>
      </Card>

      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent size="sm" className="p-0 wma-dlg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit scopes' : 'Assign API client'}</DialogTitle>
            <DialogDescription>{editing ? 'Change what this client may do on behalf of people.' : 'Attach an existing API client to this account.'}</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <div className="wma-fields">
              <div className="wma-field">
                <label htmlFor="su-client">API client</label>
                <select id="su-client" className="ls-select" value={assignClient} disabled={editing}
                  onChange={e => { setAssignClient(e.target.value); setClientError(''); }} aria-invalid={!!clientError}>
                  <option value="">Choose an API client</option>
                  {Object.keys(ASSIGNABLE_CLIENTS).map(id => <option key={id} value={id}>{id}</option>)}
                </select>
                {clientError && <p className="wma-error">{clientError}</p>}
              </div>
              <div className="wma-field">
                <label htmlFor="su-scopes">Impersonation scopes</label>
                <select id="su-scopes" className="ls-select" value={assignScopes} onChange={e => setAssignScopes(e.target.value)}>
                  <option value="">None</option>
                  <option value="members:impersonate">members:impersonate</option>
                  <option value="admins:impersonate">admins:impersonate</option>
                </select>
              </div>
            </div>
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild><button type="button" className="ls-btn ls-btn--secondary">Cancel</button></DialogClose>
            <button type="button" className="ls-btn ls-btn--primary" onClick={handleAssign}>{editing ? 'Save scopes' : 'Assign client'}</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

const TABS: { id: SetupSection; label: string }[] = [
  { id: 'general',      label: 'General' },
  { id: 'admins',       label: 'Admins' },
  { id: 'enrollment',   label: 'Enrolment and SSO' },
  { id: 'integrations', label: 'Integrations' },
];

export function WorkplaceSetup({ onAIAssistantOpen, isAIDrawerOpen }: WorkplaceSetupProps) {
  const [tab, setTab] = useState<SetupSection>('general');

  return (
    <div className="wma">
      <PageHeader
        variant="light"
        breadcrumb={["Workplace Manager"]} maxWidth={1080}
        icon={<Settings className="h-6 w-6" />}
        title="Setup"
        subtitle="Manage account details, admins, enrolment and integrations."
        onAIAssistantOpen={onAIAssistantOpen}
        isAIDrawerOpen={isAIDrawerOpen}
        hideAIButton
      />
      <div className="wma-wrap is-narrow">
        <div className="ls-tabs wma-tabs is-page" role="tablist" aria-label="Setup sections">
          {TABS.map(t => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</button>
          ))}
        </div>

        {tab === 'general'      && <GeneralSection />}
        {tab === 'admins'       && <AdminsSection />}
        {tab === 'enrollment'   && <EnrollmentSection />}
        {tab === 'integrations' && <IntegrationsSection />}
      </div>
    </div>
  );
}
