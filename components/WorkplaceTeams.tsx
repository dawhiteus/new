import React, { useState, useRef } from 'react';
import { PageHeader } from './PageHeader';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogBody, DialogFooter } from './ui/dialog';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from './ui/dropdown-menu';
import { Users, Search, MoreHorizontal, CreditCard, Building2, X, ChevronDown, ChevronRight, Plus, Upload, Download } from 'lucide-react';
import { toast } from './ui/toast';
import { confirmAction } from './ui/confirm';
import { T, btn, StatusBadge } from './wm/ds';
import '../styles/wm-core-v5.css';

// ─── Types ────────────────────────────────────────────────────────────────────

interface TeamMember {
  id: string;
  name: string;
  email: string;
  created: string;
  notes: string;
  homeBase: string;
  status: 'Active' | 'Inactive';
}

interface Team {
  id: string;
  name: string;
  owner: string;
  members: TeamMember[];
  /** Members not listed here (the team sizes on the Workplace Manager dashboard). */
  unlisted?: number;
}

type TabId = 'members' | 'general' | 'permissions' | 'communications' | 'reports';
type LocationPerm = 'Open' | 'Limited' | 'None';
type ModalState = 'none' | 'invite' | 'payment-choose' | 'credit-card' | 'bank-account' | 'new-team';

// ─── Mock data ────────────────────────────────────────────────────────────────

const MOCK_TEAMS: Team[] = [
  {
    id: '1',
    name: 'License Tracker – Admins',
    owner: 'darren.toshi@teltech.com',
    members: [
      { id: '1', name: 'Darren Toshi', email: 'darren.toshi@teltech.com', created: 'Jan 15, 2018', notes: 'Owns renewal decisions', homeBase: 'Chicago, IL', status: 'Active' },
      { id: '2', name: 'Drew Maclean', email: 'drew.maclean@teltech.com', created: 'Nov 20, 2025', notes: 'Owns payments and setup', homeBase: 'New York, NY', status: 'Active' },
    ],
  },
  {
    id: '2',
    name: 'Tel Tech Enterprise',
    owner: 'dana.ortiz@teltech.com',
    unlisted: 858,
    members: [
      { id: '3', name: 'Dana Ortiz', email: 'dana.ortiz@teltech.com', created: 'Jun 2, 2019', notes: '', homeBase: 'New York, NY', status: 'Active' },
      { id: '4', name: 'Jamie Chen', email: 'jamie.chen@teltech.com', created: 'Mar 18, 2021', notes: '', homeBase: 'Austin, TX', status: 'Active' },
    ],
  },
  {
    id: '3',
    name: 'Engineering',
    owner: 'raj.mehta@teltech.com',
    unlisted: 409,
    members: [
      { id: '5', name: 'Raj Mehta', email: 'raj.mehta@teltech.com', created: 'Feb 14, 2020', notes: 'Team owner', homeBase: 'Austin, TX', status: 'Active' },
      { id: '6', name: 'Alex Morgan', email: 'alex.morgan@teltech.com', created: 'Apr 30, 2022', notes: '', homeBase: 'Seattle, WA', status: 'Active' },
      { id: '7', name: 'Priya Sharma', email: 'priya.sharma@teltech.com', created: 'Nov 1, 2023', notes: '', homeBase: 'San Francisco, CA', status: 'Active' },
    ],
  },
  {
    id: '4',
    name: 'Finance & Risk',
    owner: 'casey.nguyen@teltech.com',
    unlisted: 169,
    members: [
      { id: '8', name: 'Casey Nguyen', email: 'casey.nguyen@teltech.com', created: 'Sep 12, 2021', notes: '', homeBase: 'Chicago, IL', status: 'Active' },
    ],
  },
  {
    id: '5',
    name: 'Legal & Compliance',
    owner: 'taylor.brooks@teltech.com',
    unlisted: 51,
    members: [
      { id: '9', name: 'Taylor Brooks', email: 'taylor.brooks@teltech.com', created: 'May 3, 2020', notes: '', homeBase: 'Washington, DC', status: 'Active' },
    ],
  },
  {
    id: '6',
    name: 'People & Culture',
    owner: 'maya.ellis@teltech.com',
    unlisted: 117,
    members: [
      { id: '10', name: 'Maya Ellis', email: 'maya.ellis@teltech.com', created: 'Aug 21, 2022', notes: '', homeBase: 'Atlanta, GA', status: 'Active' },
    ],
  },
  {
    id: '7',
    name: 'Marketing',
    owner: 'alex.rivera@teltech.com',
    unlisted: 144,
    members: [
      { id: '11', name: 'Alex Rivera', email: 'alex.rivera@teltech.com', created: 'Jan 9, 2023', notes: '', homeBase: 'Los Angeles, CA', status: 'Active' },
    ],
  },
  {
    id: '8',
    name: 'Sales',
    owner: 'james.walker@teltech.com',
    unlisted: 180,
    members: [
      { id: '12', name: 'James Walker', email: 'james.walker@teltech.com', created: 'Jul 15, 2021', notes: '', homeBase: 'Boston, MA', status: 'Active' },
      { id: '13', name: 'James Whitfield', email: 'james.whitfield@teltech.com', created: 'Mar 10, 2023', notes: '', homeBase: 'London, UK', status: 'Active' },
      { id: '14', name: 'Sam Patel', email: 'sam.patel@teltech.com', created: 'Feb 27, 2024', notes: '', homeBase: 'Dallas, TX', status: 'Active' },
    ],
  },
  {
    id: '9',
    name: 'Product & Design',
    owner: 'jordan.kim@teltech.com',
    unlisted: 99,
    members: [
      { id: '15', name: 'Jordan Kim', email: 'jordan.kim@teltech.com', created: 'Oct 4, 2022', notes: '', homeBase: 'San Francisco, CA', status: 'Active' },
    ],
  },
  {
    id: '10',
    name: 'Domain Unassigned',
    owner: '',
    members: [],
  },
];

const BANK_LIST = [
  { name: 'Chase', domain: 'chase.com', initials: 'C' },
  { name: 'Bank of America', domain: 'bankofamerica.com', initials: 'BoA' },
  { name: 'Wells Fargo', domain: 'wellsfargo.com', initials: 'WF' },
  { name: 'US Bank', domain: 'usbank.com', initials: 'US' },
  { name: 'Capital One', domain: 'capitalone.com', initials: 'CO' },
  { name: 'Navy Federal Credit Union', domain: 'navyfederal.org', initials: 'NF' },
];

// ─── Shared parts (v5.2) ──────────────────────────────────────────────────────

const fmtDate = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

function ToggleRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="wmc-switch">
      <input type="checkbox" role="switch" className="ls-toggle" checked={checked} onChange={e => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

function SaveBtn({ onClick, label = 'Save' }: { onClick: () => void; label?: string }) {
  return <button type="button" className="ls-btn ls-btn--primary" style={{ marginTop: 18 }} onClick={onClick}>{label}</button>;
}

function FormRow({ label, htmlFor, children }: { label: string; htmlFor?: string; children: React.ReactNode }) {
  return (
    <div className="wmc-formrow">
      <label className="wmc-label" htmlFor={htmlFor} style={{ margin: 0 }}>{label}</label>
      <div>{children}</div>
    </div>
  );
}

function Field({ label, required, error, children }: { label: string; required?: boolean; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="wmc-label">{label}{required && <span className="wmc-req" aria-hidden> *</span>}{children}</label>
      {error && <p className="wmc-error" role="alert">{error}</p>}
    </div>
  );
}

function BudgetSection({ title, open, onToggle, children }: { title: string; open: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <div className="wmc-collapse">
      <button type="button" className="wmc-collapse__head" aria-expanded={open} onClick={onToggle}>
        {open ? <ChevronDown aria-hidden /> : <ChevronRight aria-hidden />}
        {title}
      </button>
      {open && <div className="wmc-collapse__body">{children}</div>}
    </div>
  );
}

function BudgetField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="wmc-moneyrow">
      <span>{label}</span>
      <div className="wmc-money"><span>$</span><input type="number" inputMode="decimal" value={value} onChange={e => onChange(e.target.value)} aria-label={label} /></div>
    </label>
  );
}

function EmailChips({ items, onRemove }: { items: string[]; onRemove: (v: string) => void }) {
  if (!items.length) return null;
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
      {items.map(email => (
        <span key={email} className="wmc-chip">
          {email}
          <button type="button" aria-label={`Remove ${email}`} onClick={() => onRemove(email)}><X aria-hidden /></button>
        </span>
      ))}
    </div>
  );
}

/** Row actions: v5.2 menu panel. Remove sits last, after a separator, and asks first. */
function RowMenu({ name, onRemove }: { name: string; onRemove: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="wmc-kebab" aria-label={`Actions for ${name}`}><MoreHorizontal aria-hidden /></button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => toast.info(`Invite resent to ${name}`)}>Resend invite</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={onRemove}>Remove from team</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

interface WorkplaceTeamsProps {
  onAIAssistantOpen?: () => void;
  isAIDrawerOpen?: boolean;
}

export function WorkplaceTeams({ onAIAssistantOpen = () => {}, isAIDrawerOpen = false }: WorkplaceTeamsProps) {
  const [teams, setTeams] = useState<Team[]>(MOCK_TEAMS);
  const [selectedId, setSelectedId] = useState(MOCK_TEAMS[0].id);
  const [teamSearch, setTeamSearch] = useState('');
  const [activeTab, setActiveTab] = useState<TabId>('members');

  // Members tab
  const [memberSearch, setMemberSearch] = useState('');

  // General tab
  const [genName, setGenName] = useState(MOCK_TEAMS[0].name);
  const [genOwner, setGenOwner] = useState(MOCK_TEAMS[0].owner);
  const [genAdminInput, setGenAdminInput] = useState('');
  const [genNotifInput, setGenNotifInput] = useState('');
  const [genAdmins, setGenAdmins] = useState<string[]>([]);
  const [genNotifEmails, setGenNotifEmails] = useState<string[]>([]);

  // Permissions tab
  const [locationPerm, setLocationPerm] = useState<LocationPerm>('Open');
  const [bookingHourly, setBookingHourly] = useState(true);
  const [bookingMonthly, setBookingMonthly] = useState(true);
  const [spaceTypes, setSpaceTypes] = useState({ meeting: true, offices: true, desks: true, events: true });
  const [proOnly, setProOnly] = useState(false);
  const [preferredVenues, setPreferredVenues] = useState('Default');
  const [budgetOpen, setBudgetOpen] = useState({ hourly: true, dedicated: true, enhanced: false });
  const [budget, setBudget] = useState({ teamMonthly: '', memberDay: '', memberMonth: '', teamDedicated: '', memberDedicated: '', coworking: '', meeting: '', office: '', event: '' });
  const [disableCreditCard, setDisableCreditCard] = useState(false);
  const [requireReason, setRequireReason] = useState(false);
  const [paymentMethods, setPaymentMethods] = useState<string[]>([]);

  // Communications tab
  const [overrideBanner, setOverrideBanner] = useState(false);

  // Modals
  const [modal, setModal] = useState<ModalState>('none');
  const [inviteForm, setInviteForm] = useState({ name: '', email: '', title: '', company: '', geoCity: '', geoCountry: '', phone: '', accountId: '', costCenter: '', notes: '' });
  const [ccForm, setCcForm] = useState({ cardholder: '', address: '', city: '', country: 'United States', state: '', zip: '', cardNumber: '', expDate: '', cvv: '', captcha: false });
  const [bankSearch, setBankSearch] = useState('');
  const [newTeamForm, setNewTeamForm] = useState({ name: '', owner: '' });
  const [newTeamError, setNewTeamError] = useState('');
  const [inviteErrors, setInviteErrors] = useState<Partial<Record<keyof typeof inviteForm, string>>>({});
  const [ccErrors, setCcErrors] = useState<{ cardholder?: string; cardNumber?: string; captcha?: string }>({});
  const importFileRef = useRef<HTMLInputElement>(null);

  const selectedTeam = teams.find(t => t.id === selectedId) ?? teams[0];

  const handleSelectTeam = (id: string) => {
    const team = teams.find(t => t.id === id);
    if (!team) return;
    setSelectedId(id);
    setGenName(team.name);
    setGenOwner(team.owner);
    setActiveTab('members');
    setMemberSearch('');
  };

  const filteredTeams = teams.filter(t => t.name.toLowerCase().includes(teamSearch.toLowerCase()));
  const visibleMembers = selectedTeam.members.filter(m =>
    m.name.toLowerCase().includes(memberSearch.toLowerCase()) ||
    m.email.toLowerCase().includes(memberSearch.toLowerCase())
  );

  const handleSaveGeneral = () => {
    setTeams(prev => prev.map(t => t.id === selectedId ? { ...t, name: genName, owner: genOwner } : t));
    toast.success('Team settings saved');
  };

  const handleInvite = () => {
    const errs: typeof inviteErrors = {};
    if (!inviteForm.name.trim()) errs.name = 'Enter the member’s full name.';
    if (!inviteForm.email.trim()) errs.email = 'Enter an email address.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inviteForm.email.trim())) errs.email = 'Enter a valid email address, like name@company.com.';
    setInviteErrors(errs);
    if (Object.keys(errs).length) return;
    const member: TeamMember = {
      id: String(Date.now()),
      name: inviteForm.name,
      email: inviteForm.email,
      created: fmtDate(new Date()),
      notes: inviteForm.notes,
      homeBase: inviteForm.geoCity ? `${inviteForm.geoCity}${inviteForm.geoCountry ? ', ' + inviteForm.geoCountry : ''}` : '',
      status: 'Active',
    };
    setTeams(prev => prev.map(t => t.id === selectedId ? { ...t, members: [...t.members, member] } : t));
    setInviteForm({ name: '', email: '', title: '', company: '', geoCity: '', geoCountry: '', phone: '', accountId: '', costCenter: '', notes: '' });
    setModal('none');
    toast.success(`Invite sent to ${member.email}`);
  };

  const handleRemoveMember = async (memberId: string) => {
    const teamId = selectedId;
    const team = teams.find(t => t.id === teamId);
    const index = team?.members.findIndex(m => m.id === memberId) ?? -1;
    const member = team?.members[index];
    if (!team || !member) return;
    if (!(await confirmAction({ title: `Remove ${member.name} from ${team.name}?`, body: 'They lose this team’s booking permissions and budgets. You can add them again later.', confirmLabel: 'Remove' }))) return;
    setTeams(prev => prev.map(t => t.id === teamId ? { ...t, members: t.members.filter(m => m.id !== memberId) } : t));
    toast.success(`${member.name} removed`, {
      action: { label: 'Undo', onClick: () => setTeams(prev => prev.map(t => {
        if (t.id !== teamId || t.members.some(m => m.id === memberId)) return t;
        const members = [...t.members]; members.splice(Math.min(index, members.length), 0, member); return { ...t, members };
      })) },
    });
  };

  const handleRemovePayment = async (i: number) => {
    const pm = paymentMethods[i];
    if (!pm) return;
    if (!(await confirmAction({ title: `Remove ${pm.charAt(0).toLowerCase() + pm.slice(1)}?`, body: 'This team can no longer pay with it.', confirmLabel: 'Remove' }))) return;
    setPaymentMethods(prev => prev.filter((_, j) => j !== i));
    toast.success('Payment method removed', { action: { label: 'Undo', onClick: () => setPaymentMethods(prev => { const n = [...prev]; n.splice(Math.min(i, n.length), 0, pm); return n; }) } });
  };

  const handleCreateTeam = () => {
    const name = newTeamForm.name.trim();
    if (!name) { setNewTeamError('Enter a team name.'); return; }
    const team: Team = { id: String(Date.now()), name, owner: newTeamForm.owner.trim(), members: [] };
    setTeams(prev => [...prev, team]);
    setNewTeamForm({ name: '', owner: '' });
    setModal('none');
    setSelectedId(team.id);
    setGenName(team.name);
    setGenOwner(team.owner);
    setActiveTab('members');
    toast.success(`${team.name} created`);
  };

  const IMPORT_SAMPLES: Omit<TeamMember, 'id' | 'created'>[] = [
    { name: 'Ravi Patel',    email: 'ravi.patel@teltech.com',    notes: '', homeBase: 'Austin, TX',   status: 'Active' },
    { name: 'Anna Lindqvist', email: 'anna.lindqvist@teltech.com', notes: '', homeBase: 'Stockholm, SE', status: 'Active' },
    { name: 'Tom Okafor',    email: 'tom.okafor@teltech.com',    notes: '', homeBase: 'Denver, CO',   status: 'Active' },
  ];

  const handleImportFile = (file: File) => {
    const created = fmtDate(new Date());
    const existing = new Set(selectedTeam.members.map(m => m.email));
    const imported = IMPORT_SAMPLES
      .filter(s => !existing.has(s.email))
      .map((s, i) => ({ ...s, id: `${Date.now()}-${i}`, created }));
    if (!imported.length) { toast.info('Everyone in the file is already on this team'); return; }
    setTeams(prev => prev.map(t => t.id === selectedId ? { ...t, members: [...t.members, ...imported] } : t));
    toast.success(`${imported.length} members imported from ${file.name}`);
  };

  const handleAddCreditCard = () => {
    const errs: typeof ccErrors = {};
    if (!ccForm.cardholder.trim()) errs.cardholder = 'Enter the name on the card.';
    if (!ccForm.cardNumber.trim()) errs.cardNumber = 'Enter the card number.';
    if (!ccForm.captcha) errs.captcha = 'Confirm the check before saving.';
    setCcErrors(errs);
    if (Object.keys(errs).length) return;
    const last4 = ccForm.cardNumber.replace(/\s/g, '').slice(-4);
    setPaymentMethods(prev => [...prev, `Card ending in ${last4}`]);
    setCcForm({ cardholder: '', address: '', city: '', country: 'United States', state: '', zip: '', cardNumber: '', expDate: '', cvv: '', captcha: false });
    setModal('none');
    toast.success('Credit card added');
  };

  const filteredBanks = BANK_LIST.filter(b => !bankSearch || b.name.toLowerCase().includes(bankSearch.toLowerCase()));

  const TABS: { id: TabId; label: string }[] = [
    { id: 'members', label: 'Members' },
    { id: 'general', label: 'General' },
    { id: 'permissions', label: 'Permissions' },
    { id: 'communications', label: 'Communications' },
    { id: 'reports', label: 'Reports' },
  ];


  const totalMembers = selectedTeam.members.length + (selectedTeam.unlisted ?? 0);

  return (
    <div className="min-h-screen" style={{ backgroundColor: T.page }}>
      <PageHeader
        variant="light"
        breadcrumb={["Workplace Manager"]}
        icon={<Users className="h-6 w-6" />}
        title="Teams"
        subtitle="Manage team membership, permissions, budgets and communication settings."
        onAIAssistantOpen={onAIAssistantOpen}
        isAIDrawerOpen={isAIDrawerOpen}
        hideAIButton
      />

      <div className="wmc-body" style={{ paddingTop: 16 }}>
        <div className="wmc-layout">

        {/* ── Left: team list ─────────────────────────────────────────────── */}
        <nav className="ls-card wmc-side" aria-label="Teams" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '14px 14px 10px' }}>
            <label className="wmc-search">
              <Search aria-hidden />
              <input className="ls-input" value={teamSearch} onChange={e => setTeamSearch(e.target.value)} placeholder="Search teams" aria-label="Search teams" />
            </label>
          </div>

          <div>
            {filteredTeams.map(team => (
              <button key={team.id} type="button" className="wmc-side__item" aria-current={team.id === selectedId} onClick={() => handleSelectTeam(team.id)}>
                <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={team.name}>{team.name}</span>
                <span className="wmc-count">{(team.members.length + (team.unlisted ?? 0)).toLocaleString()}</span>
              </button>
            ))}
            {filteredTeams.length === 0 && <p className="ls-meta" style={{ padding: '8px 14px 12px', margin: 0 }}>No teams match “{teamSearch}”.</p>}
          </div>

          <div style={{ padding: '10px 14px 14px', borderTop: `1px solid ${T.hairline}` }}>
            <button type="button" style={btn.link} onClick={() => setModal('new-team')}>
              <Plus size={16} aria-hidden /> New team
            </button>
          </div>
        </nav>

        {/* ── Right: team detail ──────────────────────────────────────────── */}
        <div style={{ flex: 1, minWidth: 0, width: '100%' }}>
          <div className="ls-card" style={{ padding: 0, overflow: 'hidden' }}>

            <div style={{ padding: '16px 24px 0' }}>
              <h2 className="wmc-h3">{selectedTeam.name}</h2>
              <p className="wmc-sub" style={{ marginBottom: 4 }}>{selectedTeam.owner ? `Owner ${selectedTeam.owner}` : 'No owner'} · {totalMembers.toLocaleString()} member{totalMembers !== 1 ? 's' : ''}</p>
              <div className="ls-tabs" role="tablist" aria-label="Team settings" style={{ marginTop: 8, overflowX: 'auto' }}>
                {TABS.map(tab => (
                  <button key={tab.id} type="button" role="tab" id={`team-tab-${tab.id}`} aria-selected={activeTab === tab.id} aria-controls="team-panel" onClick={() => setActiveTab(tab.id)} style={{ whiteSpace: 'nowrap' }}>
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div id="team-panel" role="tabpanel" aria-labelledby={`team-tab-${activeTab}`} style={{ padding: 24 }}>

              {/* ── Members ──────────────────────────────────────────── */}
              {activeTab === 'members' && (
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, gap: 12, flexWrap: 'wrap' }}>
                    <label className="wmc-search" style={{ flex: '1 1 220px', maxWidth: 280 }}>
                      <Search aria-hidden />
                      <input className="ls-input" value={memberSearch} onChange={e => setMemberSearch(e.target.value)} placeholder="Search members" aria-label="Search members" />
                    </label>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <input
                        ref={importFileRef}
                        type="file"
                        accept=".csv"
                        style={{ display: 'none' }}
                        onChange={e => { const f = e.target.files?.[0]; if (f) handleImportFile(f); e.target.value = ''; }}
                      />
                      <button type="button" className="ls-btn ls-btn--secondary" onClick={() => toast.info('Invites resent')}>Resend invites</button>
                      <button type="button" className="ls-btn ls-btn--secondary" onClick={() => toast.info('CSV download starting')}><Download aria-hidden /> Download CSV</button>
                      <button type="button" className="ls-btn ls-btn--secondary" onClick={() => importFileRef.current?.click()}><Upload aria-hidden /> Import</button>
                      <button type="button" className="ls-btn ls-btn--primary" onClick={() => { setInviteErrors({}); setModal('invite'); }}><Plus aria-hidden /> Add member</button>
                    </div>
                  </div>

                  <div className="ls-table-wrap" style={{ borderRadius: 10 }}>
                    <table className="ls-table" style={{ minWidth: 640 }}>
                      <thead>
                        <tr>
                          <th>Name</th><th>Email</th><th>Created</th><th>Home base</th><th>Status</th><th style={{ width: 48 }}><span className="sr-only">Actions</span></th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibleMembers.length === 0 ? (
                          <tr><td colSpan={6} style={{ height: 'auto', padding: 0 }}>
                            <div className="ls-empty" style={{ padding: '36px 24px' }}>
                              <strong style={{ color: T.heading }}>No members found</strong>
                              <span>{memberSearch ? 'No members match the current search.' : 'Add a member or import a CSV to get started.'}</span>
                            </div>
                          </td></tr>
                        ) : visibleMembers.map(m => (
                          <tr key={m.id}>
                            <td><strong>{m.name}</strong></td>
                            <td className="is-truncate" title={m.email} style={{ color: T.secondary }}>{m.email}</td>
                            <td style={{ color: T.secondary }}>{m.created}</td>
                            <td style={{ color: T.secondary }}>{m.homeBase || '—'}</td>
                            <td><StatusBadge label={m.status} /></td>
                            <td style={{ textAlign: 'right' }}><RowMenu name={m.name} onRemove={() => handleRemoveMember(m.id)} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <p className="ls-meta" style={{ marginTop: 12 }}>
                    Showing {visibleMembers.length} of {totalMembers.toLocaleString()} member{totalMembers !== 1 ? 's' : ''}
                  </p>
                </div>
              )}

              {/* ── General ──────────────────────────────────────────── */}
              {activeTab === 'general' && (
                <div style={{ maxWidth: 620 }}>
                  <div className="wmc-subcard">
                    <h3 className="wmc-h3" style={{ marginBottom: 16 }}>General</h3>
                    <FormRow label="Name" htmlFor="team-gen-name">
                      <input id="team-gen-name" className="ls-input" value={genName} onChange={e => setGenName(e.target.value)} />
                    </FormRow>
                    <FormRow label="Owner" htmlFor="team-gen-owner">
                      <input id="team-gen-owner" className="ls-input" value={genOwner} onChange={e => setGenOwner(e.target.value)} placeholder="owner@company.com" />
                    </FormRow>
                    <FormRow label="Admins" htmlFor="team-gen-admin">
                      <div style={{ display: 'flex', gap: 8 }}>
                        <input id="team-gen-admin" className="ls-input" value={genAdminInput} onChange={e => setGenAdminInput(e.target.value)} placeholder="email@company.com" />
                        <button type="button" className="ls-btn ls-btn--secondary" onClick={() => { const v = genAdminInput.trim(); if (v && !genAdmins.includes(v)) { setGenAdmins(a => [...a, v]); setGenAdminInput(''); toast.success('Admin added'); } }}>Add</button>
                      </div>
                      <EmailChips items={genAdmins} onRemove={v => setGenAdmins(a => a.filter(x => x !== v))} />
                    </FormRow>
                    <FormRow label="Notification emails" htmlFor="team-gen-notif">
                      <div style={{ display: 'flex', gap: 8 }}>
                        <input id="team-gen-notif" className="ls-input" value={genNotifInput} onChange={e => setGenNotifInput(e.target.value)} placeholder="email@company.com" />
                        <button type="button" className="ls-btn ls-btn--secondary" onClick={() => { const v = genNotifInput.trim(); if (v && !genNotifEmails.includes(v)) { setGenNotifEmails(a => [...a, v]); setGenNotifInput(''); toast.success('Email added'); } }}>Add</button>
                      </div>
                      <EmailChips items={genNotifEmails} onRemove={v => setGenNotifEmails(a => a.filter(x => x !== v))} />
                    </FormRow>
                    <SaveBtn onClick={handleSaveGeneral} />
                  </div>
                </div>
              )}

              {/* ── Permissions ──────────────────────────────────────── */}
              {activeTab === 'permissions' && (
                <div>
                  <section className="wmc-subcard">
                    <h3 className="wmc-h3">Location permissions</h3>
                    <p className="wmc-sub" style={{ margin: '6px 0 16px' }}>
                      Give your team access to workspace locations in the LiquidSpace Marketplace. Choose Limited to curate by space type, or None to show only HQ and preferred locations.
                    </p>
                    <div className="ls-segmented" role="group" aria-label="Location access">
                      {(['Open', 'Limited', 'None'] as LocationPerm[]).map(perm => (
                        <button key={perm} type="button" aria-pressed={locationPerm === perm} onClick={() => setLocationPerm(perm)}>{perm}</button>
                      ))}
                    </div>

                    {locationPerm === 'Limited' && (
                      <div style={{ marginTop: 20, display: 'grid', gap: 18 }}>
                        <div>
                          <p className="wmc-label" style={{ marginBottom: 10 }}>Booking type</p>
                          <ToggleRow label="Hourly spaces" checked={bookingHourly} onChange={setBookingHourly} />
                          <ToggleRow label="Monthly spaces" checked={bookingMonthly} onChange={setBookingMonthly} />
                        </div>
                        <div>
                          <p className="wmc-label" style={{ marginBottom: 10 }}>Space type</p>
                          <ToggleRow label="Meeting spaces" checked={spaceTypes.meeting} onChange={v => setSpaceTypes(s => ({ ...s, meeting: v }))} />
                          <ToggleRow label="Offices" checked={spaceTypes.offices} onChange={v => setSpaceTypes(s => ({ ...s, offices: v }))} />
                          <ToggleRow label="Desks" checked={spaceTypes.desks} onChange={v => setSpaceTypes(s => ({ ...s, desks: v }))} />
                          <ToggleRow label="Event spaces" checked={spaceTypes.events} onChange={v => setSpaceTypes(s => ({ ...s, events: v }))} />
                        </div>
                        <div>
                          <p className="wmc-label" style={{ marginBottom: 10 }}>LiquidSpace PRO</p>
                          <ToggleRow label="Only show LiquidSpace PRO locations" checked={proOnly} onChange={setProOnly} />
                        </div>
                      </div>
                    )}

                    {locationPerm === 'None' && (
                      <div style={{ marginTop: 16, maxWidth: 340 }}>
                        <label className="wmc-label" htmlFor="team-pref-venues">Show only preferred venues</label>
                        <select id="team-pref-venues" className="ls-select" value={preferredVenues} onChange={e => setPreferredVenues(e.target.value)}>
                          <option value="Default">Default</option>
                          <option value="HQ Only">HQ only</option>
                          <option value="Preferred Only">Preferred only</option>
                        </select>
                      </div>
                    )}

                    <SaveBtn onClick={() => toast.success('Location permissions saved')} />
                  </section>

                  <section className="wmc-subcard">
                    <h3 className="wmc-h3" style={{ marginBottom: 16 }}>Budget limits</h3>
                    <BudgetSection title="Hourly and daily budgets" open={budgetOpen.hourly} onToggle={() => setBudgetOpen(b => ({ ...b, hourly: !b.hourly }))}>
                      <BudgetField label="Team budget (per month)" value={budget.teamMonthly} onChange={v => setBudget(b => ({ ...b, teamMonthly: v }))} />
                      <BudgetField label="Member limit (per day)" value={budget.memberDay} onChange={v => setBudget(b => ({ ...b, memberDay: v }))} />
                      <BudgetField label="Member limit (per month)" value={budget.memberMonth} onChange={v => setBudget(b => ({ ...b, memberMonth: v }))} />
                    </BudgetSection>
                    <BudgetSection title="Dedicated budgets" open={budgetOpen.dedicated} onToggle={() => setBudgetOpen(b => ({ ...b, dedicated: !b.dedicated }))}>
                      <BudgetField label="Team dedicated budget (per month)" value={budget.teamDedicated} onChange={v => setBudget(b => ({ ...b, teamDedicated: v }))} />
                      <BudgetField label="Member dedicated budget (per month)" value={budget.memberDedicated} onChange={v => setBudget(b => ({ ...b, memberDedicated: v }))} />
                    </BudgetSection>
                    <BudgetSection title="Enhanced budgets" open={budgetOpen.enhanced} onToggle={() => setBudgetOpen(b => ({ ...b, enhanced: !b.enhanced }))}>
                      <BudgetField label="Coworking desk (per reservation)" value={budget.coworking} onChange={v => setBudget(b => ({ ...b, coworking: v }))} />
                      <BudgetField label="Meeting room (per reservation)" value={budget.meeting} onChange={v => setBudget(b => ({ ...b, meeting: v }))} />
                      <BudgetField label="Office space (per reservation)" value={budget.office} onChange={v => setBudget(b => ({ ...b, office: v }))} />
                      <BudgetField label="Event space (per reservation)" value={budget.event} onChange={v => setBudget(b => ({ ...b, event: v }))} />
                      <ToggleRow label="Stop team members entering a credit card" checked={disableCreditCard} onChange={setDisableCreditCard} />
                    </BudgetSection>
                    <SaveBtn onClick={() => toast.success('Budget limits saved')} />
                  </section>

                  <section className="wmc-subcard">
                    <h3 className="wmc-h3" style={{ marginBottom: 14 }}>Booking details</h3>
                    <ToggleRow label="Require a reason for booking" checked={requireReason} onChange={setRequireReason} />
                    <SaveBtn onClick={() => toast.success('Booking details saved')} />
                  </section>

                  <section className="wmc-subcard">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
                      <h3 className="wmc-h3">Payment methods</h3>
                      <button type="button" className="ls-btn ls-btn--secondary" onClick={() => setModal('payment-choose')}><Plus aria-hidden /> Add payment method</button>
                    </div>
                    {paymentMethods.length === 0 ? (
                      <div className="wmc-emptybox">No payment methods on file.</div>
                    ) : (
                      <div style={{ display: 'grid', gap: 8 }}>
                        {paymentMethods.map((pm, i) => (
                          <div key={pm + i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '8px 8px 8px 14px', border: `1px solid ${T.border}`, borderRadius: 10 }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, color: T.text }}>
                              <CreditCard size={16} color={T.secondary} aria-hidden />{pm}
                            </span>
                            <button type="button" className="wmc-kebab" aria-label={`Remove ${pm}`} onClick={() => handleRemovePayment(i)}><X aria-hidden /></button>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </div>
              )}

              {/* ── Communications ────────────────────────────────────── */}
              {activeTab === 'communications' && (
                <section className="wmc-subcard">
                  <h3 className="wmc-h3" style={{ marginBottom: 14 }}>Banner and pop-up</h3>
                  <ToggleRow label="Override the default banner and pop-up settings for this team" checked={overrideBanner} onChange={setOverrideBanner} />
                  <SaveBtn onClick={() => toast.success('Communication settings saved')} />
                </section>
              )}

              {/* ── Reports ──────────────────────────────────────────── */}
              {activeTab === 'reports' && (
                <div className="ls-table-wrap" style={{ borderRadius: 10 }}>
                  <table className="ls-table">
                    <thead><tr><th>Created</th><th>Parameters</th><th>Status</th></tr></thead>
                    <tbody>
                      <tr><td colSpan={3} style={{ height: 'auto', padding: 0 }}>
                        <div className="ls-empty" style={{ padding: '40px 24px' }}>
                          <strong style={{ color: T.heading }}>No reports yet</strong>
                          <span>Reports you generate for this team appear here.</span>
                        </div>
                      </td></tr>
                    </tbody>
                  </table>
                </div>
              )}

            </div>
          </div>
        </div>
        </div>
      </div>

      {/* ── New team modal ───────────────────────────────────────────────── */}
      <Dialog open={modal === 'new-team'} onOpenChange={open => { if (!open) setModal('none'); }}>
        <DialogContent size="sm" className="p-0">
          <DialogHeader>
            <DialogTitle>New team</DialogTitle>
            <DialogDescription>Create a team to group members, permissions and budgets.</DialogDescription>
          </DialogHeader>
          <form onSubmit={e => { e.preventDefault(); handleCreateTeam(); }} style={{ display: 'contents' }}>
            <DialogBody>
              <div className="wmc-stack">
                <Field label="Team name" required error={newTeamError}>
                  <input
                    className="ls-input"
                    style={{ marginTop: 6 }}
                    value={newTeamForm.name}
                    aria-invalid={!!newTeamError}
                    onChange={e => { setNewTeamForm(f => ({ ...f, name: e.target.value })); setNewTeamError(''); }}
                    placeholder="For example, West Coast Sales"
                    autoFocus
                  />
                </Field>
                <Field label="Owner">
                  <input className="ls-input" style={{ marginTop: 6 }} value={newTeamForm.owner} onChange={e => setNewTeamForm(f => ({ ...f, owner: e.target.value }))} placeholder="owner@company.com" />
                </Field>
              </div>
            </DialogBody>
            <DialogFooter>
              <button type="button" className="ls-btn ls-btn--secondary" onClick={() => setModal('none')}>Cancel</button>
              <button type="submit" className="ls-btn ls-btn--primary">Create team</button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Add member modal ─────────────────────────────────────────────── */}
      <Dialog open={modal === 'invite'} onOpenChange={open => { if (!open) setModal('none'); }}>
        <DialogContent size="md" className="p-0">
          <DialogHeader>
            <DialogTitle>Add member</DialogTitle>
            <DialogDescription>Invite someone to {selectedTeam.name}. Fields marked * are required.</DialogDescription>
          </DialogHeader>
          <form onSubmit={e => { e.preventDefault(); handleInvite(); }} style={{ display: 'contents' }}>
            <DialogBody>
              <div className="wmc-form2">
                {([
                  ['name', 'Full name', true, 'text'], ['email', 'Email', true, 'email'], ['title', 'Job title', false, 'text'], ['company', 'Company', false, 'text'],
                  ['geoCity', 'City', false, 'text'], ['geoCountry', 'Country', false, 'text'], ['phone', 'Phone', false, 'tel'], ['accountId', 'Account ID', false, 'text'],
                ] as const).map(([key, label, required, type]) => (
                  <Field key={key} label={label} required={required} error={inviteErrors[key]}>
                    <input
                      className="ls-input"
                      style={{ marginTop: 6 }}
                      type={type}
                      aria-invalid={!!inviteErrors[key]}
                      value={inviteForm[key]}
                      onChange={e => { const v = e.target.value; setInviteForm(f => ({ ...f, [key]: v })); setInviteErrors(er => ({ ...er, [key]: undefined })); }}
                    />
                  </Field>
                ))}
              </div>
              <div className="wmc-stack" style={{ marginTop: 16 }}>
                <Field label="Cost centre">
                  <input className="ls-input" style={{ marginTop: 6 }} value={inviteForm.costCenter} onChange={e => setInviteForm(f => ({ ...f, costCenter: e.target.value }))} />
                </Field>
                <Field label="Notes">
                  <textarea className="ls-input" style={{ marginTop: 6, minHeight: 72 }} value={inviteForm.notes} onChange={e => setInviteForm(f => ({ ...f, notes: e.target.value }))} />
                </Field>
              </div>
            </DialogBody>
            <DialogFooter>
              <button type="button" className="ls-btn ls-btn--secondary" onClick={() => setModal('none')}>Cancel</button>
              <button type="submit" className="ls-btn ls-btn--primary">Send invite</button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Add payment method: choose ───────────────────────────────────── */}
      <Dialog open={modal === 'payment-choose'} onOpenChange={open => { if (!open) setModal('none'); }}>
        <DialogContent size="sm" className="p-0">
          <DialogHeader>
            <DialogTitle>Add payment method</DialogTitle>
            <DialogDescription>Choose how this team pays for bookings.</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <div style={{ display: 'flex', gap: 12 }}>
              <button type="button" className="wmc-optcard" onClick={() => setModal('credit-card')}><CreditCard aria-hidden />Credit card</button>
              <button type="button" className="wmc-optcard" onClick={() => { setBankSearch(''); setModal('bank-account'); }}><Building2 aria-hidden />Bank account</button>
            </div>
          </DialogBody>
          <DialogFooter>
            <button type="button" className="ls-btn ls-btn--secondary" onClick={() => setModal('none')}>Cancel</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Add credit card ──────────────────────────────────────────────── */}
      <Dialog open={modal === 'credit-card'} onOpenChange={open => { if (!open) setModal('none'); }}>
        <DialogContent size="md" className="p-0">
          <DialogHeader>
            <DialogTitle>Add credit card</DialogTitle>
            <DialogDescription>Billing details for this team’s card.</DialogDescription>
          </DialogHeader>
          <form onSubmit={e => { e.preventDefault(); handleAddCreditCard(); }} style={{ display: 'contents' }}>
            <DialogBody>
              <div className="wmc-form2">
                <Field label="Cardholder name" required error={ccErrors.cardholder}>
                  <input className="ls-input" style={{ marginTop: 6 }} aria-invalid={!!ccErrors.cardholder} value={ccForm.cardholder} onChange={e => { setCcForm(f => ({ ...f, cardholder: e.target.value })); setCcErrors(er => ({ ...er, cardholder: undefined })); }} />
                </Field>
                <Field label="Address">
                  <input className="ls-input" style={{ marginTop: 6 }} value={ccForm.address} onChange={e => setCcForm(f => ({ ...f, address: e.target.value }))} />
                </Field>
                <Field label="City">
                  <input className="ls-input" style={{ marginTop: 6 }} value={ccForm.city} onChange={e => setCcForm(f => ({ ...f, city: e.target.value }))} />
                </Field>
                <Field label="Country">
                  <select className="ls-select" style={{ marginTop: 6 }} value={ccForm.country} onChange={e => setCcForm(f => ({ ...f, country: e.target.value }))}>
                    {['United States', 'Canada', 'United Kingdom', 'Germany', 'France', 'Australia'].map(c => <option key={c}>{c}</option>)}
                  </select>
                </Field>
                <Field label="State">
                  <select className="ls-select" style={{ marginTop: 6 }} value={ccForm.state} onChange={e => setCcForm(f => ({ ...f, state: e.target.value }))}>
                    <option value="">Select state</option>
                    {['AL','AK','AZ','CA','CO','CT','FL','GA','IL','MA','MI','MN','NY','NC','OH','PA','TX','VA','WA'].map(s => <option key={s}>{s}</option>)}
                  </select>
                </Field>
                <Field label="ZIP or postal code">
                  <input className="ls-input" style={{ marginTop: 6 }} value={ccForm.zip} onChange={e => setCcForm(f => ({ ...f, zip: e.target.value }))} />
                </Field>
              </div>
              <div style={{ marginTop: 16 }}>
                <Field label="Card number" required error={ccErrors.cardNumber}>
                  <input className="ls-input" style={{ marginTop: 6 }} inputMode="numeric" autoComplete="off" aria-invalid={!!ccErrors.cardNumber} value={ccForm.cardNumber} onChange={e => { setCcForm(f => ({ ...f, cardNumber: e.target.value })); setCcErrors(er => ({ ...er, cardNumber: undefined })); }} placeholder="•••• •••• •••• ••••" />
                </Field>
              </div>
              <div className="wmc-form2" style={{ marginTop: 16 }}>
                <Field label="Expiry date">
                  <input className="ls-input" style={{ marginTop: 6 }} value={ccForm.expDate} onChange={e => setCcForm(f => ({ ...f, expDate: e.target.value }))} placeholder="MM / YY" />
                </Field>
                <Field label="CVV">
                  <input className="ls-input" style={{ marginTop: 6 }} inputMode="numeric" autoComplete="off" value={ccForm.cvv} onChange={e => setCcForm(f => ({ ...f, cvv: e.target.value }))} placeholder="•••" />
                </Field>
              </div>
              {/* Demo stand-in for the provider's bot check */}
              <div style={{ marginTop: 16 }}>
                <label className="ls-check" style={{ padding: '10px 14px', border: `1px solid ${T.border}`, borderRadius: 6, background: T.page }}>
                  <input type="checkbox" checked={ccForm.captcha} onChange={e => { setCcForm(f => ({ ...f, captcha: e.target.checked })); setCcErrors(er => ({ ...er, captcha: undefined })); }} />
                  <span style={{ fontSize: 14 }}>I’m not a robot</span>
                  <span className="ls-meta" style={{ marginLeft: 8 }}>reCAPTCHA</span>
                </label>
                {ccErrors.captcha && <p className="wmc-error" role="alert">{ccErrors.captcha}</p>}
              </div>
            </DialogBody>
            <DialogFooter>
              <button type="button" className="ls-btn ls-btn--secondary" onClick={() => setModal('payment-choose')}>Back</button>
              <button type="submit" className="ls-btn ls-btn--primary">Save card</button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Add bank account (Plaid-style picker) ────────────────────────── */}
      <Dialog open={modal === 'bank-account'} onOpenChange={open => { if (!open) setModal('none'); }}>
        <DialogContent size="sm" className="p-0">
          <DialogHeader>
            <DialogTitle>Add bank account</DialogTitle>
            <DialogDescription>Select your financial institution to connect it.</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <label className="wmc-search" style={{ display: 'block', marginBottom: 12 }}>
              <Search aria-hidden />
              <input className="ls-input" value={bankSearch} onChange={e => setBankSearch(e.target.value)} placeholder="Search institutions" aria-label="Search institutions" />
            </label>
            <div className="wmc-list">
              {filteredBanks.map(bank => (
                <button key={bank.name} type="button" className="wmc-list__row" onClick={() => { setModal('none'); toast.success(`${bank.name} connected`); }}>
                  <span className="wmc-mono" aria-hidden>{bank.initials}</span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', fontSize: 14, fontWeight: 600, color: T.heading }}>{bank.name}</span>
                    <span className="ls-meta">{bank.domain}</span>
                  </span>
                  <ChevronRight size={16} color={T.muted} aria-hidden />
                </button>
              ))}
              {filteredBanks.length === 0 && <div className="ls-empty" style={{ padding: 24 }}>No institutions match “{bankSearch}”.</div>}
            </div>
          </DialogBody>
          <DialogFooter>
            <button type="button" className="ls-btn ls-btn--secondary" onClick={() => setModal('payment-choose')}>Back</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}
