import { PageHeader } from './PageHeader';
import { SelectFilter, Pager, StatusBadge, StageBadge, thList, tdList } from './wm/ds';
import React, { useMemo, useState } from 'react';
import { CheckSquare, ArrowUp, ArrowUpDown, MoreHorizontal, AlertCircle, UserPlus } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogHeader, DialogBody, DialogFooter } from './ui/dialog';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from './ui/dropdown-menu';
import { confirmAction } from './ui/confirm';
import { toast } from './ui/toast';
import { useRequirements } from './data/requirementsStore';
import { ASSIGNEES, CURRENT_USER_EMAIL, STAGES, type TaskStatus, type WorkflowTask, type TimelineEvent } from './data/mvpRequirements';
import '../styles/tm-v5.css';

const STATUSES: TaskStatus[] = ['Not Started', 'In Progress', 'Completed'];
const STATUS_LABEL: Record<TaskStatus, string> = { 'Not Started': 'Not started', 'In Progress': 'In progress', Completed: 'Completed' };

type Row = WorkflowTask & { reqId: string; reqName: string };
type SortKey = 'reqName' | 'stage' | 'name' | 'dueDate' | 'assignee' | 'status';
const COLUMNS: { key: SortKey; label: string }[] = [
  { key: 'reqName', label: 'Requirement' }, { key: 'stage', label: 'Stage' }, { key: 'name', label: 'Task' },
  { key: 'dueDate', label: 'Due' }, { key: 'assignee', label: 'Assigned to' }, { key: 'status', label: 'Status' },
];

/** "Nov 8", with the year only when it isn't this year. */
const fmtDate = (iso: string) => {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return iso;
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString('en-US', sameYear ? { month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' });
};
const today = () => new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

function RowMenu({ name, onView, onRemove }: { name: string; onView: () => void; onRemove: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="tm-kebab" aria-label={`Actions for ${name}`}><MoreHorizontal aria-hidden="true" /></button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={onView}>Edit task</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={onRemove}>Remove task</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function RequirementTasksHome() {
  const [reqs, setReqs] = useRequirements();
  const [reqF, setReqF] = useState('');
  const [stageF, setStageF] = useState('');
  const [assF, setAssF] = useState('');
  const [statF, setStatF] = useState('');
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({ key: 'reqName', dir: 'asc' });
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Row | null>(null);
  const [draft, setDraft] = useState<WorkflowTask | null>(null);
  const [nameError, setNameError] = useState(false);

  const all: Row[] = useMemo(
    () => reqs.flatMap((r) => r.details.tasks.map((t) => ({ ...t, reqId: r.id, reqName: r.name }))),
    [reqs],
  );
  const assigneeOf = (t: Row) => t.assignee || 'Unassigned';
  const stages: string[] = [...STAGES];

  const filtered = useMemo(() => {
    const out = all.filter((t) =>
      (!reqF || t.reqName === reqF) && (!stageF || t.stage === stageF) && (!assF || assigneeOf(t) === assF) && (!statF || t.status === statF));
    out.sort((a, b) => {
      let c: number;
      if (sort.key === 'stage') c = stages.indexOf(a.stage) - stages.indexOf(b.stage);
      else if (sort.key === 'assignee') c = assigneeOf(a).localeCompare(assigneeOf(b));
      else c = String(a[sort.key]).localeCompare(String(b[sort.key]));
      return sort.dir === 'asc' ? c : -c;
    });
    return out;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all, reqF, stageF, assF, statF, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, totalPages);
  const start = (current - 1) * pageSize;
  const visible = filtered.slice(start, start + pageSize);

  const toggleSort = (key: SortKey) => setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }));

  const mutate = (reqId: string, fn: (tasks: WorkflowTask[]) => WorkflowTask[], event?: TimelineEvent) =>
    setReqs((rs) => rs.map((r) => r.id !== reqId ? r : {
      ...r,
      lastUpdated: new Date().toISOString().slice(0, 10),
      details: { ...r.details, tasks: fn(r.details.tasks), events: event ? [...r.details.events, event] : r.details.events },
    }));
  const mkEvent = (title: string, description: string): TimelineEvent => ({
    id: `e-${Date.now()}`, type: 'task', title, description, date: today(), actor: CURRENT_USER_EMAIL,
  });

  const openEdit = (t: Row) => { setEditing(t); setDraft({ ...t }); setNameError(false); };
  const saveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !draft) return;
    if (!draft.name.trim()) { setNameError(true); document.getElementById('tm-task-name')?.focus(); return; }
    const changedStatus = draft.status !== editing.status;
    mutate(
      editing.reqId,
      (ts) => ts.map((t) => (t.id === draft.id ? { ...draft, name: draft.name.trim() } : t)),
      mkEvent('Task Updated', changedStatus
        ? `'${draft.name}' updated in ${draft.stage}: Status was changed from ${editing.status} to ${draft.status}`
        : `'${draft.name}' updated in ${draft.stage}.`),
    );
    toast.success('Task updated');
    setEditing(null);
  };
  const remove = async (t: Row) => {
    const ok = await confirmAction({ title: `Remove “${t.name}”?`, body: `It comes off ${t.reqName}'s ${t.stage} tasks.`, confirmLabel: 'Remove task' });
    if (!ok) return;
    let at = -1;
    let original: WorkflowTask | undefined;
    setReqs((rs) => rs.map((r) => {
      if (r.id !== t.reqId) return r;
      at = r.details.tasks.findIndex((x) => x.id === t.id);
      original = r.details.tasks[at];
      return { ...r, lastUpdated: new Date().toISOString().slice(0, 10), details: { ...r.details, tasks: r.details.tasks.filter((x) => x.id !== t.id), events: [...r.details.events, mkEvent('Task Removed', `'${t.name}' removed from ${t.stage}.`)] } };
    }));
    toast.success(`${t.name} removed`, {
      action: {
        label: 'Undo',
        onClick: () => mutate(t.reqId, (ts) => (ts.some((x) => x.id === t.id) || !original ? ts : [...ts.slice(0, Math.max(0, at)), original, ...ts.slice(Math.max(0, at))]), mkEvent('Task Added', `'${t.name}' restored to ${t.stage}.`)),
      },
    });
  };

  const th = thList;
  const td = tdList;
  const reqNames = Array.from(new Set(reqs.map((r) => r.name)));
  const assignees = Array.from(new Set(all.map(assigneeOf)));
  const anyFilter = !!(reqF || stageF || assF || statF);

  return (
    <div className="tm-page">
      <PageHeader
        variant="light"
        breadcrumb={["Transaction Manager"]}
        maxWidth={1280}
        icon={<CheckSquare />}
        title="Requirement tasks"
        subtitle="Review and manage tasks across all your requirements."
      />

      <div className="tm-wrap">
        <div className="tm-tablecard">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, padding: '16px 20px' }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <SelectFilter value={reqF} onChange={(v) => { setReqF(v); setPage(1); }} allLabel="All requirements" options={reqNames} />
              <SelectFilter value={stageF} onChange={(v) => { setStageF(v); setPage(1); }} allLabel="All stages" options={stages} />
              <SelectFilter value={assF} onChange={(v) => { setAssF(v); setPage(1); }} allLabel="All assignees" options={assignees} />
              <SelectFilter value={statF} onChange={(v) => { setStatF(v); setPage(1); }} allLabel="All statuses" options={STATUSES} />
              {anyFilter && <button type="button" className="ls-btn ls-btn--ghost ls-btn--sm" onClick={() => { setReqF(''); setStageF(''); setAssF(''); setStatF(''); setPage(1); }}>Clear filters</button>}
            </div>
            <span className="tm-meta" style={{ fontSize: 13 }}>{filtered.length} task{filtered.length === 1 ? '' : 's'}</span>
          </div>

          <div className="tm-scroll" style={{ borderTop: '1px solid var(--ls-border-line)' }}>
            <table style={{ minWidth: 880 }}>
              <thead>
                <tr>
                  {COLUMNS.map((c, ci) => (
                    <th key={c.key} scope="col" aria-sort={sort.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}
                      style={{ ...th, paddingLeft: ci === 0 ? 20 : 16, cursor: 'default' }}>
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
                  <tr><td colSpan={7} style={td} className="tm-empty-row">{anyFilter ? 'No tasks match these filters.' : 'No tasks yet. Tasks appear here as requirements move through their stages.'}</td></tr>
                ) : visible.map((t) => (
                  <tr key={`${t.reqId}-${t.id}`} className="tm-tr" onClick={() => openEdit(t)}>
                    <td style={{ ...td, paddingLeft: 20, fontWeight: 600, color: 'var(--ls-text-heading)' }}><span className="tm-clip" title={t.reqName} style={{ maxWidth: 200 }}>{t.reqName}</span></td>
                    <td style={td}><StageBadge stage={t.stage} /></td>
                    <td style={td}><span className="tm-clip" title={t.name} style={{ maxWidth: 280 }}>{t.name}</span></td>
                    <td style={td}>{t.dueDate ? fmtDate(t.dueDate) : <span className="tm-muted">No date</span>}</td>
                    <td style={td} onClick={(e) => { if (!t.assignee) e.stopPropagation(); }}>
                      {t.assignee ? <span className="tm-clip" title={t.assignee} style={{ maxWidth: 200 }}>{t.assignee}</span> : (
                        <button type="button" className="tm-mini" onClick={() => openEdit(t)}><UserPlus aria-hidden="true" />Assign</button>
                      )}
                    </td>
                    <td style={td}><StatusBadge label={STATUS_LABEL[t.status] ?? t.status} tone={t.status === 'Completed' ? 'green' : t.status === 'In Progress' ? 'blue' : 'amber'} /></td>
                    <td style={{ ...td, textAlign: 'right', paddingRight: 12 }} onClick={(e) => e.stopPropagation()}>
                      <RowMenu name={t.name} onView={() => openEdit(t)} onRemove={() => void remove(t)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pager pageSize={pageSize} onPageSize={(n) => { setPageSize(n); setPage(1); }} page={current} totalPages={totalPages} onPage={setPage} start={start} count={visible.length} total={filtered.length} />
        </div>
      </div>

      {/* Edit task */}
      <Dialog open={editing !== null} onOpenChange={(o) => { if (!o) setEditing(null); }}>
        <DialogContent size="sm" className="p-0">
          {draft && editing && (
            <form onSubmit={saveEdit} noValidate style={{ display: 'contents' }}>
              <DialogHeader>
                <DialogTitle>Edit task</DialogTitle>
                <DialogDescription>{editing.reqName} · {editing.stage}</DialogDescription>
              </DialogHeader>
              <DialogBody className="tm-form">
                <div className="tm-field">
                  <label htmlFor="tm-task-name">Task name <span className="tm-req" aria-hidden="true">*</span></label>
                  <input id="tm-task-name" className="ls-input" value={draft.name} aria-required="true" aria-invalid={nameError ? true : undefined} aria-describedby={nameError ? 'tm-task-name-err' : undefined}
                    onChange={(e) => { setDraft({ ...draft, name: e.target.value }); if (e.target.value.trim()) setNameError(false); }} />
                  {nameError && <span id="tm-task-name-err" className="tm-error" role="alert"><AlertCircle aria-hidden="true" />Enter a task name.</span>}
                </div>
                <div className="tm-grid2">
                  <div className="tm-field">
                    <label htmlFor="tm-task-status">Status</label>
                    <select id="tm-task-status" className="ls-select" value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as TaskStatus })}>
                      {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                    </select>
                  </div>
                  <div className="tm-field">
                    <label htmlFor="tm-task-due">Due date</label>
                    <input id="tm-task-due" type="date" className="ls-input" value={draft.dueDate} onChange={(e) => setDraft({ ...draft, dueDate: e.target.value })} />
                  </div>
                </div>
                <div className="tm-field">
                  <label htmlFor="tm-task-who">Assigned to</label>
                  <select id="tm-task-who" className="ls-select" value={draft.assignee || 'Unassigned'} onChange={(e) => setDraft({ ...draft, assignee: e.target.value === 'Unassigned' ? '' : e.target.value })}>
                    {[...new Set([...ASSIGNEES, draft.assignee].filter(Boolean))].map((a) => <option key={a}>{a}</option>)}
                  </select>
                  <span className="tm-hint">People, or an agent that does the work for you.</span>
                </div>
                <div className="tm-field">
                  <label htmlFor="tm-task-dep">Depends on</label>
                  <input id="tm-task-dep" className="ls-input" value={draft.dependsOn} onChange={(e) => setDraft({ ...draft, dependsOn: e.target.value })} placeholder="Another task (optional)" />
                </div>
                <div className="tm-field">
                  <label htmlFor="tm-task-desc">Description</label>
                  <textarea id="tm-task-desc" className="ls-input tm-textarea" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} rows={3} />
                </div>
              </DialogBody>
              <DialogFooter>
                <button type="button" className="ls-btn ls-btn--secondary" onClick={() => setEditing(null)}>Cancel</button>
                <button type="submit" className="ls-btn ls-btn--primary">Save changes</button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
