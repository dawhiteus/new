import React, { useState } from 'react';
import { PageHeader } from './PageHeader';
import { ACTIVITY_TEAMS, dateRanges, shiftDeep, longDate, monthLabels } from './data/teltechActivity';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogBody } from './ui/dialog';
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuCheckboxItem,
} from './ui/dropdown-menu';
import { ChevronDown, Download, MoreHorizontal, Search } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { toast } from './ui/toast';
import { T, axisTick, tooltipStyle, Pager } from './wm/ds';
import '../styles/wm-activity-v5.css';

// ─── Shared Activity parts (also used by Reservations and Reviews) ────────────

/** v5.2 filter: "Label: Value" button that opens a menu with a tick on the current value. */
export function ActivityFilter({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="ls-filter" aria-label={`${label}: ${value}`}>
          {label}: <b>{value}</b>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {options.map(o => (
          <DropdownMenuCheckboxItem key={o} checked={o === value} onSelect={() => onChange(o)}>{o}</DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export type RowMenuItem = { label: string; onSelect: () => void; danger?: boolean };

/** Row kebab menu. Destructive items sit last, after a separator. */
export function RowMenu({ items, label = 'Row actions' }: { items: RowMenuItem[]; label?: string }) {
  const safe = items.filter(i => !i.danger);
  const danger = items.filter(i => i.danger);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="wma-iconbtn" aria-label={label}><MoreHorizontal aria-hidden="true" /></button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {safe.map(i => <DropdownMenuItem key={i.label} onSelect={i.onSelect}>{i.label}</DropdownMenuItem>)}
        {danger.length > 0 && safe.length > 0 && <DropdownMenuSeparator />}
        {danger.map(i => <DropdownMenuItem key={i.label} variant="destructive" onSelect={i.onSelect}>{i.label}</DropdownMenuItem>)}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Download button with a format menu (CSV or Excel). */
export function DownloadMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="ls-btn ls-btn--secondary">
          <Download aria-hidden="true" /> Download <ChevronDown aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {['CSV', 'Excel'].map(fmt => (
          <DropdownMenuItem key={fmt} onSelect={() => toast.success(`Downloading ${fmt}`)}>{fmt}</DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function TableSearch({ value, onChange, placeholder = 'Search' }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="wma-search">
      <Search aria-hidden="true" />
      <input type="search" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
    </div>
  );
}

/** Key / value list for record modals. */
export function KV({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="wma-kv">
      {rows.map(([k, v]) => (
        <React.Fragment key={k}><dt>{k}</dt><dd>{v === '' || v == null ? '—' : v}</dd></React.Fragment>
      ))}
    </dl>
  );
}

/** Client-side paging for the ds Pager. */
export function usePaging<R>(rows: R[], initial = 10) {
  const [pageSize, setPageSize] = useState(initial);
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, totalPages);
  const start = (current - 1) * pageSize;
  const slice = rows.slice(start, start + pageSize);
  return {
    slice,
    pager: { pageSize, onPageSize: (n: number) => { setPageSize(n); setPage(1); }, page: current, totalPages, onPage: setPage, start, count: slice.length, total: rows.length },
  };
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const L = monthLabels(13);
const CHART_DATA = [2850, 3150, 5050, 3200, 3100, 3500, 3650, 3750, 3450, 3300, 2950, 4100, 1800].map((searches, i) => ({ month: L[i], searches }));

const SEARCHES = shiftDeep([
  { id:'1',  date:'07/01/2026', member:'Christina Silveira', team:'Marketing',           search:'Los Angeles, CA',     type:'Hourly', capacity:'', spaceType:'Space', results:1617 },
  { id:'2',  date:'07/01/2026', member:'Britte McBride',     team:'Sales',               search:'Lynnfield, MA 01940', type:'Hourly', capacity:'', spaceType:'Space', results:683  },
  { id:'3',  date:'07/01/2026', member:'Britte McBride',     team:'Sales',               search:'Lynnfield, MA 01940', type:'Hourly', capacity:'', spaceType:'Space', results:674  },
  { id:'4',  date:'07/01/2026', member:'Britte McBride',     team:'Sales',               search:'Lynnfield, MA 01940', type:'Hourly', capacity:'', spaceType:'Space', results:683  },
  { id:'5',  date:'07/01/2026', member:'Britte McBride',     team:'Sales',               search:'Lynnfield, MA 01940', type:'Hourly', capacity:'', spaceType:'Space', results:674  },
  { id:'6',  date:'07/01/2026', member:'Britte McBride',     team:'Sales',               search:'Boston, MA USA',      type:'Hourly', capacity:'', spaceType:'Space', results:729  },
  { id:'7',  date:'07/01/2026', member:'Dan Wu',             team:'Marketing',           search:'Los Angeles, CA',     type:'Hourly', capacity:'', spaceType:'Space', results:1617 },
  { id:'8',  date:'07/01/2026', member:'Priya Singh',        team:'Marketing',           search:'Santa Monica, CA',    type:'Hourly', capacity:'', spaceType:'Space', results:342  },
  { id:'9',  date:'07/01/2026', member:'Tyler Brooks',       team:'Tel Tech Enterprise', search:'New York, NY',        type:'Hourly', capacity:'', spaceType:'Space', results:2104 },
  { id:'10', date:'07/01/2026', member:'Maria Chen',         team:'Finance & Risk',      search:'Chicago, IL',         type:'Hourly', capacity:'', spaceType:'Space', results:887  },
]);

const TEAMS = ACTIVITY_TEAMS;
const DATE_RANGES = dateRanges();

// ─── Search details modal ─────────────────────────────────────────────────────

const FIRST_PAGE = [
  'Harbor Desk Co. (Los Angeles, CA)',
  'Harbor Desk Co. (Los Angeles, CA)',
  'Arts District Commons, Downtown (Los Angeles, CA)',
  'Fifth & Hill Workrooms (Los Angeles, CA)',
  'Arts District Commons, Downtown (Los Angeles, CA)',
  'The Exchange Rooms: monthly offices and events (Los Angeles, CA)',
  'Fern House (Los Angeles, CA)',
  'Quiet Quarter Coworking (Los Angeles, CA)',
  'Larkspur Flex Space (Los Angeles, CA)',
];

function SearchDetailsModal({ row, onClose }: { row: typeof SEARCHES[0] | null; onClose: () => void }) {
  return (
    <Dialog open={!!row} onOpenChange={o => { if (!o) onClose(); }}>
      <DialogContent size="md" className="p-0 wma-dlg">
        {row && (
          <>
            <DialogHeader>
              <DialogTitle>Search details</DialogTitle>
              <DialogDescription>{row.member} searched {row.search}</DialogDescription>
            </DialogHeader>
            <DialogBody>
              <div className="wma-stack" style={{ gap: 16 }}>
                <section className="wma-sub">
                  <KV rows={[
                    ['Date', `${new Date(longDate(row.date)).toLocaleDateString('en-US', { weekday: 'short' })}, ${longDate(row.date)}, 5:49 PM`],
                    ['Member email', `${row.member.toLowerCase().replace(' ', '.')}.ext@teltech.com`],
                    ['Member name', row.member],
                    ['Team', row.team],
                  ]} />
                </section>
                <section className="wma-sub">
                  <h3 className="wma-sub__title">Filter</h3>
                  <KV rows={[
                    ['Search string', <>{row.search}<span className="wma-note">Not stored for searches geocoded in the browser, so this is a best guess from reverse geocoding.</span></>],
                    ['Type', row.type],
                    ['Space type', row.spaceType],
                    ['Distance', '41,667'],
                    ['Specificity', 'City'],
                    ['Duration', 'An hour'],
                  ]} />
                </section>
                <section className="wma-sub">
                  <h3 className="wma-sub__title">Results ({row.results.toLocaleString()})</h3>
                  <p className="wma-meta" style={{ marginBottom: 8 }}>First page</p>
                  <ol className="wma-results">{FIRST_PAGE.map((r, i) => <li key={i}>{r}</li>)}</ol>
                </section>
                <section className="wma-sub">
                  <h3 className="wma-sub__title">Insights</h3>
                  <KV rows={[
                    ['IP', '172.56.127.238'],
                    ['Search from', '34.113, −118.1888'],
                    ['Device', 'API'],
                    ['User agent', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36'],
                    ['Source type', 'Saved search'],
                  ]} />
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

interface WorkplaceSearchesProps {
  onAIAssistantOpen?: () => void;
  isAIDrawerOpen?: boolean;
}

export function WorkplaceSearches({ onAIAssistantOpen = () => {}, isAIDrawerOpen = false }: WorkplaceSearchesProps) {
  const [selectedTeam, setSelectedTeam] = useState('All Teams');
  const [selectedDate, setSelectedDate] = useState(DATE_RANGES[0]);
  const [searchValue, setSearchValue] = useState('');
  const [showSystemSearches, setShowSystemSearches] = useState(false);
  const [detailRow, setDetailRow] = useState<typeof SEARCHES[0] | null>(null);

  const q = searchValue.toLowerCase();
  const filtered = SEARCHES.filter(r => !q || r.member.toLowerCase().includes(q) || r.search.toLowerCase().includes(q) || r.team.toLowerCase().includes(q));
  const { slice, pager } = usePaging(filtered);

  return (
    <div className="wma">
      <PageHeader
        variant="light"
        breadcrumb={["Workplace Manager", "Activity"]}
        icon={<Search className="h-7 w-7" />}
        title="Searches"
        subtitle="Track and report on search activity across your teams."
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
              <h2 className="wma-card__title">Searches over time</h2>
              <p className="wma-card__sub">Monthly searches by your members</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={CHART_DATA} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={T.hairline} vertical={false} />
              <XAxis dataKey="month" tick={axisTick} axisLine={false} tickLine={false} />
              <YAxis tick={axisTick} axisLine={false} tickLine={false} domain={[0, 6000]} tickFormatter={v => v.toLocaleString()} width={48} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [v.toLocaleString(), 'Searches']} />
              <Area type="monotone" dataKey="searches" stroke={T.ls500} strokeWidth={2} fill={T.ls500} fillOpacity={0.08} dot={{ r: 3, fill: T.ls500, strokeWidth: 0 }} activeDot={{ r: 5 }} />
            </AreaChart>
          </ResponsiveContainer>
        </section>

        <section className="wma-card" aria-label="Searches">
          <div className="wma-toolbar">
            <div className="wma-toolbar__left">
              <TableSearch value={searchValue} onChange={v => { setSearchValue(v); pager.onPage(1); }} placeholder="Search member, place or team" />
              <label className="ls-check" style={{ fontSize: 13 }}>
                <input type="checkbox" checked={showSystemSearches} onChange={e => setShowSystemSearches(e.target.checked)} />
                Show system searches
              </label>
            </div>
            <DownloadMenu />
          </div>
          <div className="wma-scroll">
            <table className="ls-table wma-table">
              <thead>
                <tr>
                  <th>Date</th><th>Member</th><th>Team</th><th>Search</th><th>Type</th><th>Capacity</th><th>Space type</th>
                  <th className="is-num">Results</th><th className="is-act"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {slice.map(r => (
                  <tr key={r.id}>
                    <td>{r.date}</td>
                    <td><button type="button" className="wma-linkcell" onClick={() => setDetailRow(r)}>{r.member}</button></td>
                    <td className="is-trunc-sm is-muted" title={r.team}>{r.team}</td>
                    <td className="is-trunc" title={r.search}>{r.search}</td>
                    <td>{r.type}</td>
                    <td className="is-muted">{r.capacity || '—'}</td>
                    <td>{r.spaceType}</td>
                    <td className="is-num is-strong">{r.results.toLocaleString()}</td>
                    <td className="is-act"><RowMenu label={`Actions for ${r.member}'s search`} items={[{ label: 'View details', onSelect: () => setDetailRow(r) }]} /></td>
                  </tr>
                ))}
                {slice.length === 0 && <tr><td colSpan={9} className="is-empty">No searches match “{searchValue}”.</td></tr>}
              </tbody>
            </table>
          </div>
          <Pager {...pager} />
        </section>
      </div>

      <SearchDetailsModal row={detailRow} onClose={() => setDetailRow(null)} />
    </div>
  );
}
