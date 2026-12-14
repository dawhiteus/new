import { PageHeader } from './PageHeader';
import { SelectFilter, Pager, StatusBadge, StageBadge, thList, tdList } from './wm/ds';
import React, { useMemo, useRef, useState, useEffect } from 'react';
import { FileText, MoreHorizontal, ArrowUp, ArrowUpDown, Plus } from 'lucide-react';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuLabel } from './ui/dropdown-menu';
import { confirmAction } from './ui/confirm';
import '../styles/tm-v5.css';
import { NewRequirementModal, type NewRequirementData } from './NewRequirementModal';
import { toast } from './ui/toast';
import { AGENT_NAME, AGENT_EMAIL, DEMO_LICENSES, missingDetailsMessage } from './data/intakeAgent';
import { capacityBand } from './data/collectionAgent';
import { realCollectionFor } from './data/collectionAgent';
import { quickStatus, addSpace, applyUpdate, ensureBasis, shortlistCount, assess as assessReq } from './data/assessmentAgent';
import { RequirementDetailsModal } from './RequirementDetailsModal';
import { useSearchParams } from 'react-router-dom';
import { readHubOrigin, formatVerdict, formatPurpose, formatUsd, originToolLabel, isLeaseEventOrigin } from './hubOrigin';
import { useRequirements } from './data/requirementsStore';
import { useCollectionFlow, CollectionPill, withRealCollectionUrl } from './collections/CollectionFlow';
import { TrackerSummary, ViewTabs, StageBoard, DatesTimeline, attentionOf, VIEW_FRAME_H, type Attention, type TrackerView } from './requirements/RequirementViews';
import { ACTIVE_REQUIRED, type FieldProvenance, EMPTY_DETAILS, defaultTasks, defaultTeam, CURRENT_USER_EMAIL, type MvpRequirement } from './data/mvpRequirements';

type SortKey = 'name' | 'company' | 'status' | 'stage' | 'budget' | 'collection' | 'lastUpdated';

const COLUMNS: { key: SortKey; label: string; num?: boolean }[] = [
  { key: 'name', label: 'Requirement' },
  { key: 'company', label: 'Company' },
  { key: 'status', label: 'Status' },
  { key: 'stage', label: 'Stage' },
  { key: 'budget', label: 'Budget', num: true },
  { key: 'collection', label: 'Collection' },
  { key: 'lastUpdated', label: 'Last updated' },
];

const money = (n: number) => `$${n.toLocaleString('en-US')}`;
const NotProvided = () => <span className="tm-muted">Not provided</span>;
/** "Nov 8", with the year only when it isn't this year. */
const fmtDate = (iso: string) => {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00');
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString('en-US', sameYear ? { month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' });
};

type RowAction = 'view' | 'remove' | 'viewCollection' | 'assess' | 'add' | 'update' | 'removeCollection' | 'create';

function RowMenu({ name, onAction, hasCollection }: { name: string; onAction: (a: RowAction) => void; hasCollection: boolean }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="tm-kebab" aria-label={`Actions for ${name}`}><MoreHorizontal aria-hidden="true" /></button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => onAction('view')}>View requirement</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>Collection</DropdownMenuLabel>
        {hasCollection ? (
          <>
            <DropdownMenuItem onSelect={() => onAction('viewCollection')}>View collection</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onAction('assess')}>Assess collection</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onAction('add')}>Add space</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onAction('update')}>Update collection</DropdownMenuItem>
          </>
        ) : (
          <DropdownMenuItem onSelect={() => onAction('create')}>Create collection</DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        {hasCollection && <DropdownMenuItem variant="destructive" onSelect={() => onAction('removeCollection')}>Remove collection</DropdownMenuItem>}
        <DropdownMenuItem variant="destructive" onSelect={() => onAction('remove')}>Remove requirement</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function RequirementsHome() {
  const [rows, setRows] = useRequirements();
  const [statusFilter, setStatusFilter] = useState('');
  const [stageFilter, setStageFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [flag, setFlag] = useState<Attention | null>(null);
  const [view, setViewRaw] = useState<TrackerView>(() => {
    try { const v = window.localStorage.getItem('tm.requirementsView'); return v === 'board' || v === 'timeline' ? v : 'table'; } catch { return 'table'; }
  });
  /** Each person's last view is remembered in this browser. */
  const setView = (v: TrackerView) => { setViewRaw(v); try { window.localStorage.setItem('tm.requirementsView', v); } catch { /* ignore */ } };
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({ key: 'name', dir: 'asc' });
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [detailId, setDetailIdRaw] = useState<string | null>(null);
  const flow = useCollectionFlow(rows, setRows);
  const [searchParams, setSearchParams] = useSearchParams();
  const [fromLicense, setFromLicense] = useState('');
  useEffect(() => {
    const lic = searchParams.get('fromLicense');
    if (lic) {
      setFromLicense(lic); setCreateOpen(true);
      const next = new URLSearchParams(searchParams); next.delete('fromLicense'); setSearchParams(next, { replace: true });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A link from a shared email (?requirement=<id>&open=assess) opens that requirement's assessment, or its details.
  useEffect(() => {
    const id = searchParams.get('requirement');
    if (!id) return;
    const r = rows.find((x) => x.id === id);
    if (r) {
      setViewRaw('table');
      if (searchParams.get('open') === 'assess' && r.collection) flow.assess(r);
      else setDetailIdRaw(r.id);
    } else {
      toast.error("That requirement isn't in this demo. It may have been created in another browser.");
    }
    const next = new URLSearchParams(searchParams); next.delete('requirement'); next.delete('open'); setSearchParams(next, { replace: true });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setDetailId = (id: string | null) => {
    setDetailIdRaw(id);
    if (id) setRows((rs) => rs.map((r) => (r.id === id && r.origin && !r.origin.seen ? { ...r, origin: { ...r.origin, seen: true } } : r)));
  };

  // Keep hub-originated requirements (and their seen state/edits) for the browser session.
  const hydrated = useRef(false);
  useEffect(() => {
    if (!hydrated.current) return;
    try { window.sessionStorage.setItem('tm.originatedRequirements', JSON.stringify(rows.filter((r) => r.origin))); } catch { /* ignore */ }
  }, [rows]);

  // Restore hub-originated requirements from this browser session, then ingest any new one from the URL.
  useEffect(() => {
    const KEY = 'tm.originatedRequirements';
    const load = (): MvpRequirement[] => {
      try { const v = JSON.parse(window.sessionStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
    };
    const save = (list: MvpRequirement[]) => { try { window.sessionStorage.setItem(KEY, JSON.stringify(list)); } catch { /* ignore */ } };

    let incoming: MvpRequirement | null = null;
    if (searchParams.get('newReq') === '1') {
      const p = searchParams;
      const o = readHubOrigin(p);
      const reqId = p.get('reqId') ?? `REQ-${Math.floor(1000 + Math.random() * 9000)}`;
      const company = p.get('company') ?? 'Unknown';
      const city = p.get('city') ?? 'Unknown';
      const state = p.get('state') ?? '';
      const monthly = Number.isFinite(parseInt(p.get('estMonthly') ?? '', 10))
        ? parseInt(p.get('estMonthly') as string, 10)
        : Math.round((parseInt(p.get('estValue') ?? '', 10) || 0) / 12);
      const seats = parseInt(p.get('seats') ?? '', 10) || 0;
      const today = new Date().toISOString().slice(0, 10);
      const dispDate = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      const tool = originToolLabel(o.source);
      const leaseEvent = isLeaseEventOrigin(o.source);
      const summary = leaseEvent ? [
        o.baselineAnnualSpend != null && `Current lease: ${formatUsd(o.baselineAnnualSpend)}/yr`,
        seats > 0 && `Right-sized to ${seats} seats`,
        o.annualNetSaving != null && `Annual saving: ${formatUsd(o.annualNetSaving)}/yr`,
      ].filter(Boolean) as string[] : [
        o.verdict && `Verdict: ${formatVerdict(o.verdict)}`,
        o.hubPurpose && `Hub purpose: ${formatPurpose(o.hubPurpose)}`,
        o.hvsScore != null && `HVS score: ${o.hvsScore}`,
        o.annualNetSaving != null && `Net saving: ${formatUsd(o.annualNetSaving)}/yr`,
        o.paybackMonths != null && `Payback: ${o.paybackMonths} months`,
      ].filter(Boolean) as string[];
      incoming = {
        id: `hub-${reqId}`,
        name: leaseEvent ? `${city} Lease Event` : `${city} Hub`,
        company,
        status: 'Active',
        stage: 'Intake',
        budget: monthly,
        city,
        lastUpdated: today,
        agentTasks: 0,
        collection: null,
        details: {
          ...EMPTY_DETAILS,
          dealId: reqId,
          createdDate: today,
          location: `${city}${state ? `, ${state}` : ''}`,
          capacity: seats ? String(seats) : '',
          size: seats ? String(seats * 75) : '',
          workspaceType: p.get('workspaceType') ?? '',
          configuration: o.configuration === 'Collection of spaces' ? 'Collection of spaces' : 'Single space',
          tasks: defaultTasks('Intake'),
          team: defaultTeam(),
          events: [{ id: `e-${Date.now()}`, type: 'created', title: 'Requirement Created', description: `${leaseEvent ? `${city} lease event` : `${city} Hub`} requirement originated from Workplace Strategist (${tool}) for ${company}.`, date: dispDate, actor: CURRENT_USER_EMAIL }],
          notes: summary.length ? [{ author: 'Workplace Strategist', date: dispDate, text: summary.join(' · ') }] : [],
        },
        origin: { source: o.source, reqId, backUrl: o.backUrl, seen: false, summary },
      };
      window.history.replaceState({}, '', window.location.pathname);
    }

    const stored = load().map(withRealCollectionUrl).filter((r) => r.id !== incoming?.id);
    const merged = incoming ? [incoming, ...stored] : stored;
    if (incoming) save(merged);
    setRows((rs) => [...merged.filter((m) => !rs.some((r) => r.id === m.id)), ...rs]);
    hydrated.current = true;
    if (incoming) {
      // Arriving from Workplace Strategist: show the table (not the last-used board), newest first,
      // so the new requirement is the highlighted first row. The saved view preference is left alone.
      setViewRaw('table'); setSort({ key: 'lastUpdated', dir: 'desc' }); setPage(1);
      setStatusFilter(''); setStageFilter(''); setCityFilter(''); setFlag(null);
      toast.success(`Requirement ${incoming.origin!.reqId} created from ${originToolLabel(incoming.origin!.source)}.`);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const uniq = (f: (r: MvpRequirement) => string) => Array.from(new Set(rows.map(f)));

  const filtered = useMemo(() => {
    const out = rows.filter(
      (r) =>
        (!statusFilter || r.status === statusFilter) &&
        (!stageFilter || r.stage === stageFilter) &&
        (!cityFilter || r.city === cityFilter) &&
        (!flag || attentionOf(r).has(flag)),
    );
    const val = (r: MvpRequirement): string | number =>
      sort.key === 'collection' ? (r.collection ? r.collection.totalSpaces : -1) : sort.key === 'budget' ? (r.budget ?? -1) : (r as any)[sort.key];
    out.sort((a, b) => {
      const x = val(a), y = val(b);
      const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y));
      return sort.dir === 'asc' ? c : -c;
    });
    return out;
  }, [rows, statusFilter, stageFilter, cityFilter, flag, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, totalPages);
  const start = (current - 1) * pageSize;
  const visible = filtered.slice(start, start + pageSize);


  const toggleSort = (key: SortKey) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }));

  const buildRequirement = (d: NewRequirementData, seq: number): MvpRequirement => {
    const today = new Date().toISOString().slice(0, 10);
    const dispDate = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const budget = d.budget.trim() === '' ? null : Number(d.budget);
    // Anything required for Active that's missing means this is saved as a Draft, whatever status was selected.
    const missing = ACTIVE_REQUIRED.filter((k) => !String(d[k] ?? '').trim());
    const status = (missing.length ? 'Draft' : d.status) as MvpRequirement['status'];
    const company = d.company.trim();
    const events: MvpRequirement['details']['events'] = [
      { id: `e-${Date.now()}-${seq}`, type: 'created', title: missing.length ? 'Draft Created' : 'Requirement Created', description: company ? `${d.name} ${missing.length ? 'draft' : 'requirement'} created for ${company}` : `${d.name} ${missing.length ? 'draft' : 'requirement'} created`, date: dispDate, actor: CURRENT_USER_EMAIL },
    ];
    const notes: MvpRequirement['details']['notes'] = [];
    if (d.intake) {
      // One note: the complete source plus the open questions (a requirement takes a single initial note).
      const qs = d.intake.questions.length
        ? `\n\nOpen questions:\n${d.intake.questions.map((q, i) => `${i + 1}. ${q}`).join('\n')}`
        : '';
      const lic = d.intake.licenseId ? DEMO_LICENSES[d.intake.licenseId] : undefined;
      const fmtD = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      const renewal = lic
        ? `Renewal of license ${lic.licenseId} · Incumbent: ${lic.operator} · ${lic.termEnd ? `Term ends ${fmtD(lic.termEnd)}` : 'Auto-renews'}${lic.noticeDate ? ` · Customer must decide by ${fmtD(lic.noticeDate)}` : ''}`
        : '';
      const src = d.intake.sourceText ? `Source provided by Sales (${d.intake.sourceLabel}), kept in full:\n\n${d.intake.sourceText}` : '';
      notes.push({ author: AGENT_NAME, date: dispDate, text: ([renewal, src].filter(Boolean).join('\n\n') + qs).trim() });
      events.push({
        id: `e-${Date.now()}-${seq}-agent`, type: 'note', title: 'Draft Prepared',
        description: `${AGENT_NAME} drafted this requirement from ${d.intake.sourceLabel}${d.intake.licenseId ? ` and license ${d.intake.licenseId}` : ''}. Reviewed and saved by Sales.`,
        date: dispDate, actor: AGENT_EMAIL,
      });
    }
    const loc = d.location.trim();
    // Details the customer still owes: a Task assigned to the customer, so it shows on the Tasks page.
    const owed = d.intake?.questions ?? [];
    const tasks = defaultTasks('Intake');
    if (owed.length) {
      const who = d.intake?.contact || company || 'Customer';
      tasks.push({
        id: 'intake-complete-missing-details', stage: 'Intake', name: `Complete missing details for ${loc || d.name} requirement`,
        description: `${owed.length} ${owed.length === 1 ? 'detail is' : 'details are'} still missing. The message to send is in the task notes.`,
        status: 'Not Started', assignee: `${who} (customer)`, dueDate: '', dependsOn: '',
        output: missingDetailsMessage(loc || d.name, owed, d.intake?.contact),
      });
      events.push({ id: `e-${Date.now()}-${seq}-task`, type: 'task', title: 'Task Added', description: `'Complete missing details for ${loc || d.name} requirement' assigned to ${who} (customer).`, date: dispDate, actor: AGENT_EMAIL });
    }
    return {
      id: `req-${Date.now()}-${seq}`,
      name: d.name,
      company,
      status,
      stage: 'Intake',
      budget,
      city: loc,
      lastUpdated: today,
      agentTasks: d.intake ? 1 : 0,
      collection: null,
      details: {
        ...EMPTY_DETAILS,
        createdDate: today,
        tasks,
        team: defaultTeam(),
        events,
        notes,
        provenance: d.prov ? Object.fromEntries(Object.entries(d.prov).map(([k, v]) => [k, v as FieldProvenance])) : undefined,
        intake: d.intake,
        location: d.location,
        capacity: d.capacity,
        size: d.size,
        workspaceType: d.workspaceType,
        configuration: d.configuration,
        programNeeds: d.programNeeds,
        amenityNeeds: d.amenityNeeds,
        otherFunctional: d.otherFunctional,
        startDate: d.startDate,
        termLength: d.termLength,
        closeDate: d.closeDate,
        otherCommercial: d.otherCommercial,
      },
    };
  };

  const handleCreate = (items: NewRequirementData[]) => {
    const created = items.map((d, i) => buildRequirement(d, i));
    setRows((rs) => [...created, ...rs]);
    // Make sure the new requirement is visible: clear filters and show newest first.
    setStatusFilter(''); setStageFilter(''); setCityFilter(''); setFlag(null); setView('table'); setSort({ key: 'lastUpdated', dir: 'desc' }); setPage(1);
    const drafts = created.filter((c, i) => c.status === 'Draft' && items[i].status !== 'Draft');
    const base = created.length === 1 ? `Requirement "${created[0].name}" ${created[0].status === 'Draft' ? 'saved as a draft' : 'created'}.` : `${created.length} requirements created: ${created.map((c) => c.name).join(', ')}.`;
    const nQ = items.reduce((n, it) => n + (it.intake?.questions.length ?? 0), 0);
    const qNote = nQ ? ` ${nQ} open question${nQ === 1 ? '' : 's'} saved with ${created.length === 1 ? 'it' : 'them'}.` : '';
    toast.success((drafts.length ? `${base} ${drafts.length === 1 && created.length === 1 ? 'Some details are not provided yet.' : `${drafts.length} saved as drafts: some details are not provided yet.`}` : base) + qNote);
  };

  const removeRequirement = async (req: MvpRequirement) => {
    const ok = await confirmAction({
      title: `Remove ${req.name}?`,
      body: `Its tasks, team, documents and timeline go with it${req.collection ? `, and it is unlinked from ${req.collection.name}` : ''}.`,
      confirmLabel: 'Remove requirement',
    });
    if (!ok) return;
    let at = 0;
    setRows((rs) => { at = rs.findIndex((r) => r.id === req.id); return rs.filter((r) => r.id !== req.id); });
    if (detailId === req.id) setDetailIdRaw(null);
    toast.success(`${req.name} removed`, {
      action: { label: 'Undo', onClick: () => setRows((rs) => (rs.some((r) => r.id === req.id) ? rs : [...rs.slice(0, Math.max(0, at)), req, ...rs.slice(Math.max(0, at))])) },
    });
  };

  const handleAction = (req: MvpRequirement, action: RowAction) => {
    switch (action) {
      case 'remove': void removeRequirement(req); break;
      // flow.remove asks before it removes, and offers Undo.
      case 'removeCollection': flow.remove(req); break;
      case 'create': flow.create(req); break;
      case 'assess': flow.assess(req); break;
      case 'add': flow.add(req); break;
      case 'update': flow.update(req); break;
      case 'viewCollection': flow.view(req); break;
      case 'view': setDetailId(req.id); break;
    }
  };

  const th = thList;
  const td = tdList;
  const anyFilter = !!(statusFilter || stageFilter || cityFilter || flag);

  return (
    <div className="tm-page">
      <PageHeader
        variant="light"
        breadcrumb={["Transaction Manager"]}
        maxWidth={1280}
        icon={<FileText />}
        title="Requirements tracker"
        subtitle="Track every workspace requirement from intake to handoff: its stage, how well its collection fits and when it closes."
      >
        <button type="button" onClick={() => setCreateOpen(true)} className="ls-btn ls-btn--primary"><Plus aria-hidden="true" />New requirement</button>
      </PageHeader>

      <div className="tm-wrap">
        <TrackerSummary rows={rows} flag={flag} onFlag={(f) => { setFlag(f); setPage(1); }} />

        <ViewTabs
          view={view}
          onView={setView}
          counts={{ table: filtered.length, board: filtered.length, timeline: filtered.length }}
          right={<>
            <SelectFilter value={statusFilter} onChange={(v) => { setStatusFilter(v); setPage(1); }} allLabel="All statuses" options={uniq((r) => r.status)} />
            <SelectFilter value={stageFilter} onChange={(v) => { setStageFilter(v); setPage(1); }} allLabel="All stages" options={uniq((r) => r.stage)} />
            <SelectFilter value={cityFilter} onChange={(v) => { setCityFilter(v); setPage(1); }} allLabel="All cities" options={uniq((r) => r.city).filter(Boolean)} />
            {anyFilter && (
              <button type="button" className="ls-btn ls-btn--ghost ls-btn--sm" onClick={() => { setStatusFilter(''); setStageFilter(''); setCityFilter(''); setFlag(null); setPage(1); }}>Clear filters</button>
            )}
          </>}
        />

        {view === 'board' && <StageBoard rows={filtered} onOpen={(r) => setDetailId(r.id)} onCreateCollection={(r) => flow.create(r)} />}
        {view === 'timeline' && <DatesTimeline rows={filtered} onOpen={(r) => setDetailId(r.id)} />}

        {view === 'table' && (
          <div className="tm-tablecard" style={{ minHeight: VIEW_FRAME_H }}>
            <div className="tm-scroll" style={{ flex: 1 }}>
              <table style={{ minWidth: 920 }}>
                <thead>
                  <tr>
                    {COLUMNS.map((c, ci) => (
                      <th key={c.key} scope="col" aria-sort={sort.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}
                        style={{ ...th, paddingLeft: ci === 0 ? 20 : 16, textAlign: c.num ? 'right' : 'left', cursor: 'default' }}>
                        <button type="button" className="tm-th-sort" onClick={() => toggleSort(c.key)}>
                          {c.label}
                          {sort.key === c.key
                            ? <ArrowUp aria-hidden="true" style={{ transform: sort.dir === 'desc' ? 'rotate(180deg)' : undefined, color: 'var(--ls-text-heading)' }} />
                            : <ArrowUpDown aria-hidden="true" />}
                        </button>
                      </th>
                    ))}
                    <th scope="col" style={{ ...th, width: 56, cursor: 'default' }}><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {visible.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={td} className="tm-empty-row">
                        {anyFilter ? 'No requirements match these filters.' : 'No requirements yet. Create one to start tracking it.'}
                      </td>
                    </tr>
                  ) : (
                    visible.map((r) => {
                      const unseen = !!(r.origin && !r.origin.seen);
                      return (
                        <tr key={r.id} onClick={() => setDetailId(r.id)} className={`tm-tr${unseen ? ' is-new' : ''}`}>
                          <td style={{ ...td, paddingLeft: 20, fontWeight: 600, color: 'var(--ls-text-heading)' }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, maxWidth: 280 }}>
                              <button type="button" className="tm-clip" title={r.name} onClick={(e) => { e.stopPropagation(); setDetailId(r.id); }}
                                style={{ background: 'none', border: 0, padding: 0, font: 'inherit', color: 'inherit', cursor: 'pointer', textAlign: 'left' }}>{r.name}</button>
                              {unseen && <span className="ls-badge ls-badge--info">New</span>}
                            </span>
                          </td>
                          <td style={td}>{r.company ? <span className="tm-clip" title={r.company} style={{ maxWidth: 200 }}>{r.company}</span> : <NotProvided />}</td>
                          <td style={td}><StatusBadge label={r.status} /></td>
                          <td style={td}><StageBadge stage={r.stage} /></td>
                          <td style={td} className="tm-num">{r.budget == null ? <NotProvided /> : money(r.budget)}</td>
                          <td style={td} onClick={(e) => e.stopPropagation()}>{r.collection ? (
                              <CollectionPill req={r as MvpRequirement & { collection: NonNullable<MvpRequirement['collection']> }} onOpen={() => flow.view(r)} onAssess={() => flow.assess(r)} onAdd={() => flow.add(r)} onUpdate={() => flow.update(r)} />
                            ) : (
                              <button type="button" className="tm-mini" onClick={() => flow.create(r)}><Plus aria-hidden="true" />Create collection</button>
                            )}</td>
                          <td style={td}>{fmtDate(r.lastUpdated)}</td>
                          <td style={{ ...td, textAlign: 'right', paddingRight: 12 }} onClick={(e) => e.stopPropagation()}>
                            <RowMenu name={r.name} hasCollection={!!r.collection} onAction={(a) => handleAction(r, a)} />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <Pager pageSize={pageSize} onPageSize={(n) => { setPageSize(n); setPage(1); }} page={current} totalPages={totalPages} onPage={setPage} start={start} count={visible.length} total={filtered.length} />
          </div>
        )}
      </div>

      {flow.modals}
      <RequirementDetailsModal
        requirement={rows.find((r) => r.id === detailId) ?? null}
        isOpen={detailId !== null}
        onClose={() => setDetailId(null)}
        onSave={(u) => setRows((rs) => rs.map((r) => (r.id === u.id ? u : r)))}
        collectionActions={{ view: flow.view, assess: flow.assess, add: flow.add, update: flow.update }}
      />
      <NewRequirementModal existing={rows.map((r) => ({ name: r.name, company: r.company, city: r.city, capacity: r.details.capacity }))} isOpen={createOpen} onClose={() => { setCreateOpen(false); setFromLicense(''); }} onCreate={handleCreate} initialLicenseId={fromLicense || undefined} />
    </div>
  );
}
