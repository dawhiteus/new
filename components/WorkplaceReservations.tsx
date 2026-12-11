import React, { useState } from 'react';
import { PageHeader } from './PageHeader';
import { ACTIVITY_TEAMS, dateRanges, shiftDeep, shiftText, longDate, monthLabels, reservationsByMonth } from './data/teltechActivity';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogBody } from './ui/dialog';
import { Calendar, ChevronDown, ChevronRight, Download } from 'lucide-react';
import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts';
import { toast } from './ui/toast';
import { confirmAction } from './ui/confirm';
import { T, axisTick, tooltipStyle, StatusBadge, Badge, Pager, FONT } from './wm/ds';
import { ActivityFilter, RowMenu, DownloadMenu, TableSearch, KV, usePaging } from './WorkplaceSearches';
import '../styles/wm-activity-v5.css';

// ─── Types ────────────────────────────────────────────────────────────────────

type ResTab = 'on-demand' | 'dedicated' | 'reports';
type MemberTab = 'profile' | 'permissions' | 'activity' | 'insights';
type AccessMode = 'Open' | 'Limited' | 'None';

interface OnDemandRes {
  id: string; date: string; member: string; team: string;
  location: string; venue: string; space: string; cost: string; status: string;
}
interface DedicatedRes {
  id: string; startDate: string; endDate: string; venue: string; workspace: string;
  booker: string; totalCost: string; setupFee: string; deposit: string;
  incidentals: string; paymentMethod: string; status: string;
}
interface Report {
  id: string; created: string; parameters: string; status: string;
}

// ─── Mock data ────────────────────────────────────────────────────────────────

// Same monthly totals as the Workplace Manager dashboard.
const CHART_DATA = reservationsByMonth().map(d => ({ ...d, totalSpend: d.onDemandSpend + d.dedicatedSpend }));

const ON_DEMAND: OnDemandRes[] = shiftDeep([
  { id:'1', date:'07/31/2026', member:'Jordan Meeker',    team:'Marketing',           location:'Los Angeles, CA', venue:'Abbot Kinney Studio',     space:'Desk',   cost:'$35',    status:'Future' },
  { id:'2', date:'07/31/2026', member:'Bo Yuan',          team:'Marketing',           location:'El Segundo, CA',  venue:'South Bay Workrooms',     space:'Office', cost:'$100',   status:'Future' },
  { id:'3', date:'07/31/2026', member:'Jose Alvarez',     team:'Sales',               location:'San Diego, CA',   venue:'Harbor Point Offices',    space:'Desk',   cost:'$25.88', status:'Future' },
  { id:'4', date:'07/30/2026', member:'Jose Alvarez',     team:'Sales',               location:'San Diego, CA',   venue:'Harbor Point Offices',    space:'Desk',   cost:'$25.88', status:'Future' },
  { id:'5', date:'07/29/2026', member:'Jose Alvarez',     team:'Sales',               location:'San Diego, CA',   venue:'Harbor Point Offices',    space:'Desk',   cost:'$25.88', status:'Future' },
  { id:'6', date:'07/27/2026', member:'Jose Alvarez',     team:'Sales',               location:'San Diego, CA',   venue:'Harbor Point Offices',    space:'Desk',   cost:'$34.50', status:'Future' },
  { id:'7', date:'07/27/2026', member:'Lorenzo Castillo', team:'Sales',               location:'Boca Raton, FL',  venue:'Mizner Park Commons',     space:'Desk',   cost:'$69',    status:'Future' },
  { id:'8', date:'07/26/2026', member:'Maria Chen',       team:'Finance & Risk',      location:'Chicago, IL',     venue:'Dearborn Exchange',       space:'Desk',   cost:'$45',    status:'Future' },
  { id:'9', date:'07/25/2026', member:'Tyler Brooks',     team:'Tel Tech Enterprise', location:'New York, NY',    venue:'Midtown Commons',         space:'Office', cost:'$185',   status:'Future' },
  { id:'10',date:'07/24/2026', member:'Priya Singh',      team:'Marketing',           location:'Culver City, CA', venue:'Playa Vista Studio',      space:'Desk',   cost:'$35',    status:'Future' },
]);

const DEDICATED: DedicatedRes[] = shiftDeep([
  { id:'1', startDate:'07/17/2026', endDate:'07/31/2026', venue:'Woodfield Coworking',      workspace:'Dedicated desk, Schaumburg', booker:'Andrez Aguayo',    totalCost:'$260', setupFee:'$35', deposit:'$0', incidentals:'$0', paymentMethod:'Marketplace account', status:'Active' },
  { id:'2', startDate:'07/01/2026', endDate:'07/31/2026', venue:'Common Thread Studio',     workspace:'Coworking membership',       booker:'Timothy Saputo',   totalCost:'$325', setupFee:'$0',  deposit:'$0', incidentals:'$0', paymentMethod:'Marketplace account', status:'Active' },
  { id:'3', startDate:'07/01/2026', endDate:'07/31/2026', venue:'Wasatch Works',            workspace:'Resident desk',              booker:'Stanley Yeo',      totalCost:'$535', setupFee:'$0',  deposit:'$0', incidentals:'$0', paymentMethod:'Marketplace account', status:'Active' },
  { id:'4', startDate:'07/01/2026', endDate:'07/31/2026', venue:'Common Thread Studio',     workspace:'Coworking membership',       booker:'Lauren Vigliotta', totalCost:'$325', setupFee:'$0',  deposit:'$0', incidentals:'$0', paymentMethod:'Marketplace account', status:'Active' },
  { id:'5', startDate:'07/01/2026', endDate:'07/31/2026', venue:'Common Thread Studio',     workspace:'Coworking membership',       booker:"Laura O'Quin",     totalCost:'$325', setupFee:'$0',  deposit:'$0', incidentals:'$0', paymentMethod:'Marketplace account', status:'Active' },
  { id:'6', startDate:'07/01/2026', endDate:'07/31/2026', venue:'Pearl District Workrooms', workspace:'Small office (2 to 4 people)', booker:'Julia Herrington', totalCost:'$800', setupFee:'$0',  deposit:'$0', incidentals:'$0', paymentMethod:'Marketplace account', status:'Active' },
  { id:'7', startDate:'07/01/2026', endDate:'07/31/2026', venue:'Fairway Workclub',         workspace:'Coworking desk',             booker:'Marcus Webb',      totalCost:'$475', setupFee:'$0',  deposit:'$0', incidentals:'$0', paymentMethod:'Marketplace account', status:'Active' },
]);

const REPORTS: Report[] = shiftDeep([
  { id:'1', created:'07/09/2026', parameters:'Hourly, StartDate: 6/1/2026, EndDate: 6/30/2026, CSV',   status:'Completed (100%)' },
  { id:'2', created:'07/06/2026', parameters:'Hourly, StartDate: 6/1/2026, EndDate: 6/30/2026, CSV',   status:'Completed (100%)' },
  { id:'3', created:'07/02/2026', parameters:'Monthly, StartDate: 4/1/2023, EndDate: 6/30/2026, XLSX', status:'Completed (100%)' },
  { id:'4', created:'07/02/2026', parameters:'Hourly, StartDate: 4/1/2023, EndDate: 6/30/2026, XLSX',  status:'Completed (100%)' },
  { id:'5', created:'06/30/2026', parameters:'Monthly, StartDate: 4/1/2026, EndDate: 6/30/2026, CSV',  status:'Completed (100%)' },
  { id:'6', created:'06/15/2026', parameters:'Hourly, StartDate: 5/1/2026, EndDate: 5/31/2026, CSV',   status:'Completed (100%)' },
]);

const TEAMS = ACTIVITY_TEAMS;
const DATE_RANGES = dateRanges();

const initials = (name: string) => name.split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase();
const statusOf = (s: string) => <StatusBadge label={s} />;

// Restrained series colours: Ocean blues only, spend as lines over reservation bars.
const SERIES = {
  onDemandRes: T.ls500, dedicatedRes: T.ls200,
  totalSpend: T.ls900, onDemandSpend: T.ls400, dedicatedSpend: T.ls300,
};
const CHART_LEGEND = [
  { label: 'On-demand reservations', color: SERIES.onDemandRes, line: false },
  { label: 'Dedicated reservations', color: SERIES.dedicatedRes, line: false },
  { label: 'Total spend', color: SERIES.totalSpend, line: true },
  { label: 'On-demand spend', color: SERIES.onDemandSpend, line: true },
  { label: 'Dedicated spend', color: SERIES.dedicatedSpend, line: true },
];

// ─── Chart tooltip ────────────────────────────────────────────────────────────

function ResChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const fmt = (v: number) => v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`;
  return (
    <div style={{ ...tooltipStyle, background: '#fff', padding: '10px 14px', fontSize: 12, fontVariantNumeric: 'tabular-nums' }}>
      <p style={{ fontWeight: 600, margin: '0 0 6px', color: T.heading }}>{label}</p>
      {payload.map((p: any) => (
        <div key={p.dataKey} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
          <span style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: p.color, display: 'inline-block' }} />
          <span style={{ color: T.muted }}>{p.name}:</span>
          <span style={{ fontWeight: 600, color: T.heading }}>{p.dataKey.includes('Spend') ? fmt(p.value) : p.value.toLocaleString()}</span>
        </div>
      ))}
    </div>
  );
}

// ─── Small gauge ──────────────────────────────────────────────────────────────

function Gauge({ pct, half = false, size = 120, children }: { pct: number; half?: boolean; size?: number; children: React.ReactNode }) {
  const h = half ? Math.round(size * 0.55) : size;
  return (
    <div className="wma-gauge" style={{ width: size, height: h }}>
      <PieChart width={size} height={h}>
        <Pie
          data={[{ v: pct }, { v: 100 - pct }]} cx={size / 2} cy={half ? h - 4 : size / 2}
          startAngle={half ? 180 : 90} endAngle={half ? 0 : -270}
          innerRadius={size * (half ? 0.35 : 0.32)} outerRadius={size * (half ? 0.45 : 0.43)}
          dataKey="v" strokeWidth={0} isAnimationActive={false}
        >
          <Cell fill={T.ls500} /><Cell fill={T.hairline} />
        </Pie>
      </PieChart>
      <div className="wma-gauge__mid" style={half ? { bottom: 0 } : { top: '50%', transform: 'translateY(-50%)' }}>{children}</div>
    </div>
  );
}

// ─── Member profile modal ─────────────────────────────────────────────────────

function MemberProfileModal({ name, onClose }: { name: string | null; onClose: () => void }) {
  const [tab, setTab] = useState<MemberTab>('profile');
  const [access, setAccess] = useState<AccessMode>('Limited');
  const [proOnly, setProOnly] = useState(true);
  const [payEnabled, setPayEnabled] = useState(true);
  const [open, setOpen] = useState({ hourly: true, dedicated: true, enhanced: false });

  const tabs: { id: MemberTab; label: string }[] = [
    { id: 'profile', label: 'Profile' },
    { id: 'permissions', label: 'Permissions' },
    { id: 'activity', label: 'Activity' },
    { id: 'insights', label: 'Insights' },
  ];

  const events: { date: string; text: React.ReactNode }[] = [
    { date: 'Jul 17', text: <>Favourited <a href="#" onClick={e => e.preventDefault()}>hot desk</a> and now following <a href="#" onClick={e => e.preventDefault()}>Fern House</a></> },
    { date: 'Jul 17', text: <>Favourited <a href="#" onClick={e => e.preventDefault()}>WorkCafé</a> and now following <a href="#" onClick={e => e.preventDefault()}>Abbot Kinney Studio</a></> },
    { date: 'Jul 17', text: 'Active' },
    { date: 'Jul 17', text: 'Accepted' },
    { date: 'Jul 14', text: 'Proposed' },
    { date: 'Jul 14', text: 'Created' },
  ];

  const currentRes = [
    { date: '07/17/2026', time: '9:00 AM', status: 'Future', space: 'Desk for 1', venue: 'Abbot Kinney Studio', cost: '$35' },
    { date: '07/24/2026', time: '9:00 AM', status: 'Future', space: 'Desk for 1', venue: 'Abbot Kinney Studio', cost: '$35' },
    { date: '07/31/2026', time: '9:00 AM', status: 'Future', space: 'Desk for 1', venue: 'Abbot Kinney Studio', cost: '$35' },
  ];
  const pastRes = [
    { date: '07/18/2025', time: '9:00 AM', status: 'Completed', space: 'Desk for 1', venue: 'Abbot Kinney Studio', cost: '$35' },
  ];
  const soon = () => toast.info('Opens in product.');

  return (
    <Dialog open={!!name} onOpenChange={o => { if (!o) { onClose(); setTab('profile'); } }}>
      <DialogContent size="lg" className="p-0 wma-dlg">
        {name && (
          <>
            <DialogHeader>
              <div className="wma-rec">
                <div className="wma-avatar" aria-hidden="true">{initials(name)}</div>
                <div style={{ minWidth: 0 }}>
                  <DialogTitle>{name}</DialogTitle>
                  <DialogDescription asChild>
                    <div className="wma-rec__meta"><Badge tone="slate">Marketing</Badge><StatusBadge label="Active" /></div>
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="ls-tabs" role="tablist" aria-label="Member">
              {tabs.map(t => (
                <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</button>
              ))}
            </div>

            <DialogBody>
              {tab === 'profile' && (
                <div className="wma-grid-2">
                  <section className="wma-sub">
                    <div className="wma-card__head" style={{ marginBottom: 8 }}>
                      <h3 className="wma-sub__title" style={{ margin: 0 }}>Status</h3>
                      <RowMenu label="Status actions" items={[{ label: 'Resend invite', onSelect: soon }, { label: 'Deactivate', danger: true, onSelect: soon }]} />
                    </div>
                    <KV rows={[
                      ['Created', shiftText('July 14, 2025')],
                      ['Joined', shiftText('July 17, 2025')],
                      ['Last active', '2 days ago'],
                    ]} />
                  </section>
                  <section className="wma-sub">
                    <div className="wma-card__head" style={{ marginBottom: 8 }}>
                      <div>
                        <h3 className="wma-sub__title" style={{ margin: 0 }}>Spend this month</h3>
                        <p className="wma-meta">13% of budget</p>
                      </div>
                      <button type="button" className="ls-btn ls-btn--ghost" style={{ height: 32, color: T.ls500 }} onClick={() => setTab('permissions')}>Manage</button>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'center' }}>
                      <Gauge pct={13} half size={160}><b>$105</b><span>of $800</span></Gauge>
                    </div>
                  </section>
                  <section className="wma-sub is-full">
                    <div className="wma-card__head" style={{ marginBottom: 8 }}>
                      <h3 className="wma-sub__title" style={{ margin: 0 }}>Details</h3>
                      <RowMenu label="Details actions" items={[{ label: 'Edit details', onSelect: soon }]} />
                    </div>
                    <KV rows={[
                      ['Name', name], ['Title', ''], ['Email', `${name.toLowerCase().replace(/\s+/g, '.')}@teltech.com`],
                      ['Phone', '+1 301-555-0169'], ['Location', ''], ['Account ID', ''], ['Cost centre', ''], ['Notes', ''],
                    ]} />
                  </section>
                </div>
              )}

              {tab === 'permissions' && (
                <div className="wma-stack" style={{ gap: 16 }}>
                  <section className="wma-sub" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                    <div>
                      <p className="wma-meta">Team</p>
                      <p style={{ margin: 0, fontSize: 14, color: T.heading, fontWeight: 600 }}>Marketing</p>
                    </div>
                    <button type="button" className="ls-btn ls-btn--secondary" onClick={soon}>Edit</button>
                  </section>

                  <section className="wma-sub">
                    <h3 className="wma-sub__title">Access to Marketplace</h3>
                    <div className="ls-segmented" role="group" aria-label="Access to Marketplace" style={{ marginBottom: 16 }}>
                      {(['Open', 'Limited', 'None'] as AccessMode[]).map(m => (
                        <button key={m} type="button" aria-pressed={access === m} onClick={() => setAccess(m)}>{m}</button>
                      ))}
                    </div>
                    {access === 'Limited' && (
                      <div className="wma-fields">
                        <p className="wma-eyebrow" style={{ margin: 0 }}>Search options</p>
                        <div className="wma-row" style={{ marginBottom: 0 }}>
                          <span className="wma-row__label">Booking type</span>
                          <div className="wma-readout">Hourly</div>
                        </div>
                        <div className="wma-row" style={{ marginBottom: 0 }}>
                          <span className="wma-row__label">Space type</span>
                          <div className="wma-readout">Meeting space, office, desk</div>
                        </div>
                        <div className="wma-row" style={{ marginBottom: 0 }}>
                          <span className="wma-row__label">LiquidSpace PRO</span>
                          <label className="wma-toggle">
                            <input type="checkbox" role="switch" className="ls-toggle" checked={proOnly} onChange={e => setProOnly(e.target.checked)} />
                            Only LiquidSpace PRO workspaces are discoverable
                          </label>
                        </div>
                      </div>
                    )}
                  </section>

                  <section className="wma-sub">
                    <h3 className="wma-sub__title">Budget</h3>
                    {([
                      { key: 'hourly', label: 'Hourly and daily limits', rows: [['Member limit per day', '150'], ['Member limit per month', '800']] },
                      { key: 'dedicated', label: 'Dedicated limits', rows: [['Member limit per month', '800']] },
                      { key: 'enhanced', label: 'Enhanced limits', rows: [] },
                    ] as const).map(sec => {
                      const isOpen = open[sec.key];
                      return (
                        <div key={sec.key} style={{ marginBottom: 12 }}>
                          <button type="button" className="wma-disclosure" aria-expanded={isOpen} onClick={() => setOpen(o => ({ ...o, [sec.key]: !o[sec.key] }))}>
                            {isOpen ? <ChevronDown aria-hidden="true" /> : <ChevronRight aria-hidden="true" />}{sec.label}
                          </button>
                          {isOpen && sec.rows.length === 0 && <p className="wma-muted" style={{ marginLeft: 22 }}>No enhanced limits set.</p>}
                          {isOpen && sec.rows.map(([label, val]) => (
                            <div key={label} className="wma-limit">
                              <span>{label}</span>
                              <span className="wma-money"><span>$</span><input defaultValue={val} inputMode="decimal" aria-label={label} /></span>
                            </div>
                          ))}
                        </div>
                      );
                    })}
                    <div className="wma-limit" style={{ marginTop: 8 }}>
                      <label htmlFor="wma-exceed">Allow member to exceed budget limits</label>
                      <select id="wma-exceed" className="ls-select" defaultValue="inherit" style={{ width: 'auto' }}>
                        <option value="inherit">Inherit from team (disallow)</option>
                        <option value="allow">Allow</option>
                        <option value="disallow">Disallow</option>
                      </select>
                    </div>
                    <div className="wma-actions" style={{ marginTop: 12 }}>
                      <button type="button" className="ls-btn ls-btn--primary" onClick={() => toast.success('Budget saved')}>Save budget</button>
                    </div>
                  </section>

                  <section className="wma-sub">
                    <h3 className="wma-sub__title">Payment</h3>
                    <label className="wma-toggle">
                      <input type="checkbox" role="switch" className="ls-toggle" checked={payEnabled} onChange={e => setPayEnabled(e.target.checked)} />
                      Enable payment type
                    </label>
                    <div style={{ marginTop: 12 }}>
                      <button type="button" className="ls-btn ls-btn--secondary" onClick={soon}>Add payment method</button>
                    </div>
                  </section>
                </div>
              )}

              {tab === 'activity' && (
                <div className="wma-stack" style={{ gap: 16 }}>
                  {[
                    { title: 'Current reservations', rows: currentRes },
                    { title: 'Past reservations', rows: pastRes },
                  ].map(section => (
                    <section key={section.title} className="wma-sub">
                      <h3 className="wma-sub__title">{section.title}</h3>
                      <div className="wma-list">
                        {section.rows.map((r, i) => (
                          <div key={i} className="wma-list__row">
                            <span>{r.date.slice(0, 5)}</span>
                            <span className="is-hide-sm" style={{ color: T.muted }}>{r.time}</span>
                            {statusOf(r.status)}
                            <span className="is-trunc" title={`${r.space}, ${r.venue}`}>{r.space}, {r.venue}</span>
                            <span className="is-num is-hide-sm">{r.cost}</span>
                            <RowMenu label="Reservation actions" items={[
                              { label: 'View details', onSelect: () => toast.info('Opening reservation details') },
                              { label: 'View receipt', onSelect: () => toast.info('Opening receipt') },
                            ]} />
                          </div>
                        ))}
                      </div>
                      <button type="button" className="ls-btn ls-btn--ghost" style={{ height: 32, marginTop: 8, color: T.ls500, padding: 0 }} onClick={soon}>See more</button>
                    </section>
                  ))}
                  <section className="wma-sub">
                    <h3 className="wma-sub__title">Events</h3>
                    <ul className="wma-events">
                      {events.map((ev, i) => <li key={i}><time>{ev.date}</time><i aria-hidden="true" /><span>{ev.text}</span></li>)}
                    </ul>
                  </section>
                </div>
              )}

              {tab === 'insights' && (
                <div className="wma-stack" style={{ gap: 16 }}>
                  <div className="wma-grid-3">
                    <section className="wma-sub wma-stat">
                      <span className="wma-stat__label">Reservations</span>
                      <span className="wma-stat__value">4</span>
                      <span className="wma-meta">4 active, 5 in total</span>
                    </section>
                    <section className="wma-sub wma-stat">
                      <span className="wma-stat__label">Reviews</span>
                      <span className="wma-muted">No reviews yet</span>
                    </section>
                    <section className="wma-sub wma-stat">
                      <span className="wma-stat__label">Total spend</span>
                      <Gauge pct={13} size={112}><span>{monthLabels(1, -1)[0].split(' ')[0]}</span><b>$105</b><span>13%</span></Gauge>
                    </section>
                  </div>
                  <section className="wma-sub">
                    <h3 className="wma-sub__title">Reservations in the last 12 months</h3>
                    <div className="wma-map">
                      <iframe title="Map of member reservations" src="https://www.openstreetmap.org/export/embed.html?bbox=-118.6500%2C33.9000%2C-118.2000%2C34.1500&layer=mapnik&marker=33.9850%2C-118.4695" />
                    </div>
                  </section>
                </div>
              )}
            </DialogBody>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ─── Reservation details modal ────────────────────────────────────────────────

function ReservationDetailsModal({ res, onClose }: { res: OnDemandRes | null; onClose: () => void }) {
  return (
    <Dialog open={!!res} onOpenChange={o => { if (!o) onClose(); }}>
      <DialogContent size="lg" className="p-0 wma-dlg">
        {res && (
          <>
            <DialogHeader>
              <DialogTitle>{res.venue}</DialogTitle>
              <DialogDescription asChild>
                <div className="wma-rec__meta" style={{ marginTop: 0 }}>
                  <span>{res.member}</span><span aria-hidden="true">·</span>
                  <span>{longDate(res.date)}, 9:00 AM to 5:00 PM</span>
                  {statusOf(res.status)}
                </div>
              </DialogDescription>
            </DialogHeader>
            <DialogBody>
              <div className="wma-stack" style={{ gap: 16 }}>
                <div className="wma-media">
                  <div><img src="https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=600&h=300&q=80" alt="Venue interior" /></div>
                  <div><iframe title="Venue map" src="https://www.openstreetmap.org/export/embed.html?bbox=-118.4795%2C33.9750%2C-118.4595%2C33.9950&layer=mapnik&marker=33.9850%2C-118.4695" /></div>
                </div>
                <section className="wma-sub">
                  <div className="wma-card__head" style={{ marginBottom: 4 }}>
                    <h3 className="wma-sub__title" style={{ margin: 0 }}>Reservation</h3>
                    <RowMenu label="Reservation actions" items={[
                      { label: 'View receipt', onSelect: () => toast.info('Opens in product.') },
                      { label: 'View summary', onSelect: () => toast.info('Opens in product.') },
                    ]} />
                  </div>
                  <KV rows={[
                    ['Location', `WorkCafé at ${res.venue}, desk for 1\n606 Venice Boulevard, Los Angeles, CA 90291`],
                    ['Date', `${shiftText('Fr, Jul 31, 2026').replace(/^Fr,\s*/, '')}, 9:00 AM to 5:00 PM`],
                    ['Total cost', res.cost],
                    ['Title', res.member],
                    ['Amenities', 'TV or monitor, whiteboard, wifi, accessible, bike rack, coffee and tea, filtered water, hosted reception, kitchen, on-site restaurant, pet friendly'],
                    ['Venue host', `Front desk, ${res.venue}`],
                  ]} />
                </section>
                <section className="wma-sub">
                  <h3 className="wma-sub__title">Payment</h3>
                  <KV rows={[
                    ['Sales price', res.cost], ['Sales tax', '$0'], ['Total', res.cost],
                    ['Amount paid', '$0'], ['Payment method', 'Marketplace account'],
                  ]} />
                </section>
                <section className="wma-sub" style={{ padding: 0, overflow: 'hidden' }}>
                  <div className="wma-scroll">
                    <table className="ls-table wma-table">
                      <thead><tr><th>Date</th><th>Transaction ID</th><th>Payment</th><th className="is-num">Amount</th><th>Status</th></tr></thead>
                      <tbody><tr><td colSpan={5} className="is-empty">No transactions yet.</td></tr></tbody>
                    </table>
                  </div>
                </section>
              </div>
            </DialogBody>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

interface WorkplaceReservationsProps {
  onAIAssistantOpen?: () => void;
  isAIDrawerOpen?: boolean;
}

const TAB_LABEL: Record<ResTab, string> = { 'on-demand': 'On-demand', dedicated: 'Dedicated', reports: 'Reports' };
const OD_PAGES = ['1', '2', '3', '4', '…', '36'];

export function WorkplaceReservations({ onAIAssistantOpen = () => {}, isAIDrawerOpen = false }: WorkplaceReservationsProps) {
  const [activeTab, setActiveTab] = useState<ResTab>('on-demand');
  const [selectedTeam, setSelectedTeam] = useState('All Teams');
  const [selectedDate, setSelectedDate] = useState(DATE_RANGES[0]);
  const [searchValue, setSearchValue] = useState('');
  const [viewDetailsRes, setViewDetailsRes] = useState<OnDemandRes | null>(null);
  const [memberName, setMemberName] = useState<string | null>(null);
  const [onDemand, setOnDemand] = useState<OnDemandRes[]>(ON_DEMAND);
  const [reports, setReports] = useState<Report[]>(REPORTS);
  const [odPage, setOdPage] = useState(1);

  const q = searchValue.toLowerCase();
  const filteredOnDemand = onDemand.filter(r => !q || r.member.toLowerCase().includes(q) || r.venue.toLowerCase().includes(q) || r.location.toLowerCase().includes(q));
  const filteredDedicated = DEDICATED.filter(r => !q || r.venue.toLowerCase().includes(q) || r.booker.toLowerCase().includes(q));
  const filteredReports = reports.filter(r => !q || r.parameters.toLowerCase().includes(q) || r.created.includes(q));
  const ded = usePaging(filteredDedicated);
  const rep = usePaging(filteredReports);

  const cancelReservation = async (r: OnDemandRes) => {
    const ok = await confirmAction({
      title: 'Cancel this reservation?',
      body: `${r.member}'s ${r.space.toLowerCase()} at ${r.venue} on ${longDate(r.date)} will be cancelled and the venue told. The venue's cancellation policy applies.`,
      confirmLabel: 'Cancel reservation',
      cancelLabel: 'Keep it',
    });
    if (!ok) return;
    const prev = r.status;
    setOnDemand(list => list.map(x => x.id === r.id ? { ...x, status: 'Cancelled' } : x));
    toast.success('Reservation cancelled', { action: { label: 'Undo', onClick: () => setOnDemand(list => list.map(x => x.id === r.id ? { ...x, status: prev } : x)) } });
  };

  const deleteReport = async (r: Report) => {
    const ok = await confirmAction({ title: 'Delete this report?', body: `The ${r.created} export (${r.parameters}) will be removed from this list.`, confirmLabel: 'Delete report' });
    if (!ok) return;
    const index = reports.findIndex(x => x.id === r.id);
    setReports(list => list.filter(x => x.id !== r.id));
    toast.success('Report deleted', { action: { label: 'Undo', onClick: () => setReports(list => { const next = [...list]; next.splice(index, 0, r); return next; }) } });
  };

  const search = (placeholder: string) => (
    <TableSearch value={searchValue} onChange={v => { setSearchValue(v); ded.pager.onPage(1); rep.pager.onPage(1); }} placeholder={placeholder} />
  );

  return (
    <div className="wma">
      <PageHeader
        variant="light"
        breadcrumb={["Workplace Manager", "Activity"]}
        icon={<Calendar className="h-7 w-7" />}
        title="Reservations"
        subtitle="Track and report on reservation activity across your teams."
        onAIAssistantOpen={onAIAssistantOpen}
        isAIDrawerOpen={isAIDrawerOpen}
        hideAIButton
      >
        <ActivityFilter label="Team" value={selectedTeam} options={TEAMS} onChange={setSelectedTeam} />
        <ActivityFilter label="Dates" value={selectedDate} options={DATE_RANGES} onChange={setSelectedDate} />
      </PageHeader>

      <div className="wma-wrap">
        <section className="wma-card is-pad">
          <div className="wma-card__head">
            <div>
              <h2 className="wma-card__title">Reservations and spend</h2>
              <p className="wma-card__sub">Monthly reservations by booking type, with spend</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <ComposedChart data={CHART_DATA} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={T.hairline} vertical={false} />
              <XAxis dataKey="month" tick={axisTick} axisLine={false} tickLine={false} />
              <YAxis yAxisId="left" tick={axisTick} axisLine={false} tickLine={false} domain={[0, 400]} width={36} />
              <YAxis yAxisId="right" orientation="right" tick={axisTick} axisLine={false} tickLine={false} domain={[0, 80000]} tickFormatter={v => `$${(v / 1000).toFixed(0)}k`} width={44} />
              <Tooltip content={<ResChartTooltip />} />
              <Bar yAxisId="left" dataKey="onDemandRes" name="On-demand reservations" stackId="a" fill={SERIES.onDemandRes} />
              <Bar yAxisId="left" dataKey="dedicatedRes" name="Dedicated reservations" stackId="a" fill={SERIES.dedicatedRes} radius={[3, 3, 0, 0]} />
              <Line yAxisId="right" type="monotone" dataKey="totalSpend" name="Total spend" stroke={SERIES.totalSpend} strokeWidth={2} dot={{ r: 3, fill: SERIES.totalSpend, strokeWidth: 0 }} activeDot={{ r: 5 }} />
              <Line yAxisId="right" type="monotone" dataKey="onDemandSpend" name="On-demand spend" stroke={SERIES.onDemandSpend} strokeWidth={2} strokeDasharray="4 3" dot={false} activeDot={{ r: 4 }} />
              <Line yAxisId="right" type="monotone" dataKey="dedicatedSpend" name="Dedicated spend" stroke={SERIES.dedicatedSpend} strokeWidth={2} strokeDasharray="4 3" dot={false} activeDot={{ r: 4 }} />
            </ComposedChart>
          </ResponsiveContainer>
          <div className="wma-legend" style={{ fontFamily: FONT }}>
            {CHART_LEGEND.map(l => <span key={l.label}><i className={l.line ? 'is-line' : undefined} style={{ background: l.color }} />{l.label}</span>)}
          </div>
        </section>

        <section className="wma-card">
          <div className="ls-tabs wma-tabs" role="tablist" aria-label="Reservation type">
            {(['on-demand', 'dedicated', 'reports'] as ResTab[]).map(tab => (
              <button key={tab} type="button" role="tab" aria-selected={activeTab === tab} onClick={() => { setActiveTab(tab); setSearchValue(''); }}>
                {TAB_LABEL[tab]}
              </button>
            ))}
          </div>

          {activeTab === 'on-demand' && (
            <>
              <div className="wma-toolbar">
                <div className="wma-toolbar__left">{search('Search member, venue or city')}</div>
                <DownloadMenu />
              </div>
              <div className="wma-scroll">
                <table className="ls-table wma-table">
                  <thead>
                    <tr>
                      <th>Date</th><th>Member</th><th>Team</th><th>Location</th><th>Venue</th><th>Space</th>
                      <th className="is-num">Cost</th><th>Status</th><th className="is-act"><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOnDemand.map(r => (
                      <tr key={r.id}>
                        <td>{r.date}</td>
                        <td><button type="button" className="wma-linkcell" onClick={() => setMemberName(r.member)}>{r.member}</button></td>
                        <td className="is-trunc-sm is-muted" title={r.team}>{r.team}</td>
                        <td className="is-muted">{r.location}</td>
                        <td className="is-trunc" title={r.venue}>{r.venue}</td>
                        <td>{r.space}</td>
                        <td className="is-num is-strong">{r.cost}</td>
                        <td>{statusOf(r.status)}</td>
                        <td className="is-act">
                          <RowMenu label={`Actions for ${r.member}'s reservation`} items={[
                            { label: 'View details', onSelect: () => setViewDetailsRes(r) },
                            { label: 'View receipt', onSelect: () => toast.info('Opens in product.') },
                            { label: 'View summary', onSelect: () => toast.info('Opens in product.') },
                            ...(r.status === 'Cancelled' ? [] : [{ label: 'Cancel reservation', danger: true, onSelect: () => cancelReservation(r) }]),
                          ]} />
                        </td>
                      </tr>
                    ))}
                    {filteredOnDemand.length === 0 && <tr><td colSpan={9} className="is-empty">No reservations match “{searchValue}”.</td></tr>}
                  </tbody>
                </table>
              </div>
              <div className="wma-totals" aria-label="Totals for the period">
                <div>351<span>reservations</span></div><div>162<span>bookers</span></div><div>8<span>teams</span></div>
                <div>80<span>cities</span></div><div>139<span>venues</span></div><div>$29,589.25<span>spend</span></div>
              </div>
              <div className="wma-tablefoot">
                <span>{(odPage - 1) * 10 + 1}–{Math.min(odPage * 10, 351)} of 351</span>
                <nav className="wma-pager" aria-label="Pages">
                  <button type="button" disabled={odPage === 1} onClick={() => setOdPage(p => Math.max(1, p - 1))}>Previous</button>
                  {OD_PAGES.map(p => p === '…'
                    ? <button key={p} type="button" disabled>…</button>
                    : <button key={p} type="button" aria-current={odPage === Number(p) ? 'page' : undefined} onClick={() => setOdPage(Number(p))}>{p}</button>)}
                  <button type="button" disabled={odPage === 36} onClick={() => setOdPage(p => Math.min(36, p + 1))}>Next</button>
                </nav>
              </div>
            </>
          )}

          {activeTab === 'dedicated' && (
            <>
              <div className="wma-toolbar">
                <div className="wma-toolbar__left">{search('Search venue or booker')}</div>
                <DownloadMenu />
              </div>
              <div className="wma-scroll">
                <table className="ls-table wma-table">
                  <thead>
                    <tr>
                      <th>Start date</th><th>End date</th><th>Venue</th><th>Workspace</th><th>Booker</th>
                      <th className="is-num">Total cost</th><th className="is-num">Setup fee</th><th className="is-num">Deposit</th><th className="is-num">Incidentals</th>
                      <th>Payment method</th><th>Status</th><th className="is-act"><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {ded.slice.map(r => (
                      <tr key={r.id}>
                        <td>{r.startDate}</td>
                        <td>{r.endDate}</td>
                        <td className="is-trunc-sm" title={r.venue}>{r.venue}</td>
                        <td className="is-trunc-sm" title={r.workspace}>{r.workspace}</td>
                        <td>{r.booker}</td>
                        <td className="is-num is-strong">{r.totalCost}</td>
                        <td className="is-num">{r.setupFee}</td>
                        <td className="is-num">{r.deposit}</td>
                        <td className="is-num">{r.incidentals}</td>
                        <td className="is-muted">{r.paymentMethod}</td>
                        <td>{statusOf(r.status)}</td>
                        <td className="is-act">
                          <RowMenu label={`Actions for ${r.booker}'s membership`} items={[
                            { label: 'View details', onSelect: () => toast.info('Opens in product.') },
                            { label: 'View receipt', onSelect: () => toast.info('Opens in product.') },
                            { label: 'View summary', onSelect: () => toast.info('Opens in product.') },
                          ]} />
                        </td>
                      </tr>
                    ))}
                    {ded.slice.length === 0 && <tr><td colSpan={12} className="is-empty">No dedicated reservations match “{searchValue}”.</td></tr>}
                  </tbody>
                </table>
              </div>
              <Pager {...ded.pager} />
            </>
          )}

          {activeTab === 'reports' && (
            <>
              <div className="wma-toolbar">
                <div className="wma-toolbar__left">{search('Search reports')}</div>
              </div>
              <div className="wma-scroll">
                <table className="ls-table wma-table">
                  <thead><tr><th>Created</th><th>Parameters</th><th>Status</th><th className="is-num"><span className="sr-only">Actions</span></th></tr></thead>
                  <tbody>
                    {rep.slice.map(r => (
                      <tr key={r.id}>
                        <td>{r.created}</td>
                        <td className="is-trunc-lg is-muted" title={r.parameters}>{r.parameters}</td>
                        <td>{r.status.startsWith('Completed') ? <StatusBadge label="Completed" /> : r.status}</td>
                        <td className="is-num">
                          <div style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
                            <button type="button" className="ls-btn ls-btn--secondary ls-btn--sm" onClick={() => toast.success('Downloading report')}>
                              <Download aria-hidden="true" /> Download
                            </button>
                            <RowMenu label={`Actions for the ${r.created} report`} items={[{ label: 'Delete report', danger: true, onSelect: () => deleteReport(r) }]} />
                          </div>
                        </td>
                      </tr>
                    ))}
                    {rep.slice.length === 0 && <tr><td colSpan={4} className="is-empty">{reports.length === 0 ? 'No reports yet.' : `No reports match “${searchValue}”.`}</td></tr>}
                  </tbody>
                </table>
              </div>
              <Pager {...rep.pager} />
            </>
          )}
        </section>
      </div>

      <ReservationDetailsModal res={viewDetailsRes} onClose={() => setViewDetailsRes(null)} />
      <MemberProfileModal name={memberName} onClose={() => setMemberName(null)} />
    </div>
  );
}
