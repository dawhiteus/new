import React, { useState } from 'react';
import { StatCard, StatusBadge, SelectFilter, T } from './wm/ds';
import { PageHeader } from './PageHeader';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import { confirmAction } from './ui/confirm';
import { ListTodo, ChevronsUpDown, ChevronUp, ChevronDown, MoreHorizontal, Plus, AlertCircle } from 'lucide-react';
import { toast } from './ui/toast';
import { LICENSE_TASKS } from './data/licenseOps';

// ── Types ─────────────────────────────────────────────────────────────────────

type TaskStatus = 'Open' | 'Completed';
type SortKey = 'licenseId' | 'task' | 'type' | 'trigger' | 'dueDate' | 'assignedTo' | 'status';

interface Note {
  text: string;
  timestamp: string;
}

interface Task {
  id: string;
  licenseId: string;
  task: string;
  type: 'Operational' | 'Setup';
  trigger: string;
  action: string;
  dueDate: string;
  assignedTo: string;
  status: TaskStatus;
  notes: Note[];
}

// ── Mock data ─────────────────────────────────────────────────────────────────

// Derived from the License Tracker: notice decisions, rate reviews, overdue invoices and new-space setup.
const MOCK_TASKS: Task[] = LICENSE_TASKS;

// ── Helpers ───────────────────────────────────────────────────────────────────

function isOverdue(dueDate: string): boolean {
  if (!dueDate) return false;
  return new Date(dueDate + 'T00:00:00') < new Date(new Date().toDateString());
}

/** "Nov 8", with the year added when it is not this year. */
function formatDate(d: string): string {
  if (!d) return '—';
  const date = new Date(d + 'T00:00:00');
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString('en-US', sameYear ? { month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' });
}

// ── Row menu ──────────────────────────────────────────────────────────────────

function RowMenu({ label, onViewDetails, onRemove }: { label: string; onViewDetails: () => void; onRemove: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="ls-btn ls-btn--ghost ls-btn--icon ls-btn--sm" style={{ width: 32 }} aria-label={`Actions for ${label}`}>
          <MoreHorizontal aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={onViewDetails}>View details</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={onRemove}>Remove task</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const FieldError = ({ children }: { children: React.ReactNode }) => (
  <span className="ls-error" role="alert"><AlertCircle aria-hidden="true" style={{ width: 14, height: 14 }} />{children}</span>
);

const EMPTY_FORM = { task: '', licenseId: '', type: 'Operational' as 'Operational' | 'Setup', dueDate: '', assignTo: '', description: '' };

// ── Main component ────────────────────────────────────────────────────────────

interface TasksProps {
  onAIAssistantOpen?: () => void;
  isAIDrawerOpen?: boolean;
}

export function Tasks({ onAIAssistantOpen = () => {}, isAIDrawerOpen = false }: TasksProps) {
  const [tasks, setTasks] = useState<Task[]>(MOCK_TASKS);

  // Filters
  const [filterLicense, setFilterLicense]   = useState('');
  const [filterType, setFilterType]         = useState('');
  const [filterAssignee, setFilterAssignee] = useState('');
  const [filterStatus, setFilterStatus]     = useState('');

  // Sort
  const [sortKey, setSortKey] = useState<SortKey>('dueDate');
  const [sortAsc, setSortAsc] = useState(true);

  // Detail modal
  const [detailTask, setDetailTask]             = useState<Task | null>(null);
  const [noteInput, setNoteInput]               = useState('');
  const [editDueDate, setEditDueDate]           = useState('');
  const [editAssignedTo, setEditAssignedTo]     = useState('');
  const [editStatus, setEditStatus]             = useState<TaskStatus>('Open');

  // New task modal
  const [showNew, setShowNew] = useState(false);
  const [newForm, setNewForm] = useState(EMPTY_FORM);
  const [triedCreate, setTriedCreate] = useState(false);

  // ── Derived ──────────────────────────────────────────────────────────────
  const openTasks    = tasks.filter(t => t.status === 'Open');
  const overdueTasks = tasks.filter(t => t.status === 'Open' && isOverdue(t.dueDate));
  const uniqueLicenses  = Array.from(new Set(tasks.map(t => t.licenseId)));
  const uniqueAssignees = Array.from(new Set(tasks.map(t => t.assignedTo).filter(Boolean)));
  const filtersOn = !!(filterLicense || filterType || filterAssignee || filterStatus);

  const visible = tasks
    .filter(t => !filterLicense  || t.licenseId === filterLicense)
    .filter(t => !filterType     || t.type === filterType)
    .filter(t => !filterAssignee || t.assignedTo === filterAssignee)
    .filter(t => !filterStatus   || t.status === filterStatus)
    .sort((a, b) => {
      const av = sortKey === 'assignedTo' ? a.assignedTo : (a[sortKey] ?? '');
      const bv = sortKey === 'assignedTo' ? b.assignedTo : (b[sortKey] ?? '');
      return sortAsc ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av));
    });

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(a => !a);
    else { setSortKey(key); setSortAsc(true); }
  };

  const clearFilters = () => { setFilterLicense(''); setFilterType(''); setFilterAssignee(''); setFilterStatus(''); };

  // ── Actions ───────────────────────────────────────────────────────────────
  const openDetail = (task: Task) => {
    setDetailTask(task);
    setNoteInput('');
    setEditDueDate(task.dueDate);
    setEditAssignedTo(task.assignedTo);
    setEditStatus(task.status);
  };

  const handleSaveDetail = () => {
    if (!detailTask) return;
    setTasks(prev => prev.map(t =>
      t.id === detailTask.id
        ? { ...t, dueDate: editDueDate, assignedTo: editAssignedTo, status: editStatus }
        : t
    ));
    toast.success('Task updated');
    setDetailTask(null);
  };

  const handleAddNote = (id: string) => {
    if (!noteInput.trim()) return;
    const note: Note = { text: noteInput.trim(), timestamp: new Date().toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) };
    setTasks(prev => prev.map(t => t.id === id ? { ...t, notes: [...t.notes, note] } : t));
    setDetailTask(prev => prev?.id === id ? { ...prev, notes: [...prev.notes, note] } : prev);
    setNoteInput('');
  };

  const handleRemove = async (task: Task) => {
    const ok = await confirmAction({
      title: `Remove "${task.task}"?`,
      body: `The task for ${task.licenseId} and its notes are removed from the list.`,
      confirmLabel: 'Remove task',
    });
    if (!ok) return;
    let index = -1;
    setTasks(prev => {
      index = prev.findIndex(t => t.id === task.id);
      return prev.filter(t => t.id !== task.id);
    });
    toast.success('Task removed', {
      action: {
        label: 'Undo',
        onClick: () => setTasks(prev => {
          if (prev.some(t => t.id === task.id)) return prev;
          const next = [...prev];
          next.splice(index < 0 ? 0 : Math.min(index, next.length), 0, task);
          return next;
        }),
      },
    });
  };

  const closeNew = () => { setShowNew(false); setTriedCreate(false); setNewForm(EMPTY_FORM); };

  const handleCreateTask = () => {
    if (!newForm.task.trim() || !newForm.dueDate) { setTriedCreate(true); return; }
    const task: Task = {
      id: String(Date.now()),
      licenseId: newForm.licenseId || 'LIC-MANUAL',
      task: newForm.task.trim(),
      type: newForm.type,
      trigger: newForm.description,
      action: '',
      dueDate: newForm.dueDate,
      assignedTo: newForm.assignTo,
      status: 'Open',
      notes: [],
    };
    setTasks(prev => [task, ...prev]);
    closeNew();
    toast.success(`Task "${task.task}" created`);
  };

  const taskError = triedCreate && !newForm.task.trim() ? 'Enter a task name' : '';
  const dueError = triedCreate && !newForm.dueDate ? 'Choose a due date' : '';

  // ── Table header ──────────────────────────────────────────────────────────
  const SortHeader = ({ label, sortId }: { label: string; sortId: SortKey }) => {
    const on = sortKey === sortId;
    const Icon = !on ? ChevronsUpDown : sortAsc ? ChevronUp : ChevronDown;
    return (
      <th aria-sort={on ? (sortAsc ? 'ascending' : 'descending') : 'none'} style={{ padding: 0 }}>
        <button
          type="button"
          onClick={() => handleSort(sortId)}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 4, height: 40, width: '100%', padding: '0 12px', border: 0, background: 'none', font: 'inherit', letterSpacing: 'inherit', textTransform: 'inherit', color: on ? T.heading : 'inherit', cursor: 'pointer' }}
        >
          {label}
          <Icon aria-hidden="true" style={{ width: 12, height: 12, color: on ? T.ls500 : T.disabled }} />
        </button>
      </th>
    );
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--ls-surface-page)' }}>
      <PageHeader
        variant="light"
        breadcrumb={["License Administrator"]}
        maxWidth={1280}
        icon={<ListTodo className="h-6 w-6" />}
        title="Tasks"
        subtitle="Review upcoming expirations, overdue payments and setup tasks that need your attention."
        onAIAssistantOpen={onAIAssistantOpen}
        isAIDrawerOpen={isAIDrawerOpen}
      >
        <button type="button" onClick={() => setShowNew(true)} className="ls-btn ls-btn--primary">
          <Plus aria-hidden="true" />Add task
        </button>
      </PageHeader>

      <div className="px-4 sm:px-8 pt-4 pb-12 max-w-7xl mx-auto space-y-5">

        {/* Metric cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <StatCard label="Open tasks" value={String(openTasks.length)} detail="Awaiting action across all licenses" />
          <StatCard label="Overdue tasks" value={String(overdueTasks.length)} detail="Past their due date" valueColor={overdueTasks.length ? T.tint.red[2] : undefined} />
        </div>

        {/* Table card */}
        <div className="ls-card" style={{ padding: 0, overflow: 'hidden' }}>

          {/* Filters */}
          <div className="ls-table-head">
            <div className="flex items-center gap-2 flex-wrap">
              <SelectFilter value={filterLicense} onChange={setFilterLicense} allLabel="All licenses" options={uniqueLicenses} />
              <SelectFilter value={filterType} onChange={setFilterType} allLabel="All types" options={['Operational', 'Setup']} />
              <SelectFilter value={filterAssignee} onChange={setFilterAssignee} allLabel="All assignees" options={uniqueAssignees} />
              <SelectFilter value={filterStatus} onChange={setFilterStatus} allLabel="All statuses" options={['Open', 'Completed']} />
              {filtersOn && <button type="button" className="ls-btn ls-btn--ghost ls-btn--sm" onClick={clearFilters}>Clear filters</button>}
            </div>
            <span className="ls-meta" style={{ fontSize: 13, color: T.muted }}>{visible.length} of {tasks.length} tasks</span>
          </div>

          {/* Table */}
          <div style={{ overflowX: 'auto' }}>
            <table className="ls-table" style={{ minWidth: 960 }}>
              <thead>
                <tr>
                  <SortHeader label="License ID"  sortId="licenseId" />
                  <SortHeader label="Task"        sortId="task" />
                  <SortHeader label="Type"        sortId="type" />
                  <SortHeader label="Trigger"     sortId="trigger" />
                  <SortHeader label="Due"         sortId="dueDate" />
                  <SortHeader label="Assigned to" sortId="assignedTo" />
                  <SortHeader label="Status"      sortId="status" />
                  <th style={{ width: 56 }}><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {visible.map(task => {
                  const overdue = task.status === 'Open' && isOverdue(task.dueDate);
                  return (
                    <tr key={task.id}>
                      <td><strong>{task.licenseId}</strong></td>
                      <td className="is-truncate" title={task.task}>
                        <button type="button" onClick={() => openDetail(task)} style={{ border: 0, background: 'none', padding: 0, font: 'inherit', color: T.ls500, fontWeight: 600, cursor: 'pointer', maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {task.task}
                        </button>
                      </td>
                      <td>{task.type}</td>
                      <td className="is-truncate" title={task.trigger || undefined} style={{ maxWidth: 220, color: T.secondary }}>
                        {task.trigger || <span style={{ color: T.disabled }}>—</span>}
                      </td>
                      <td style={{ color: overdue ? T.tint.red[2] : undefined, fontWeight: overdue ? 600 : undefined }}>
                        {task.dueDate ? formatDate(task.dueDate) : <span style={{ color: T.disabled }}>—</span>}
                      </td>
                      <td className="is-truncate" title={task.assignedTo || undefined}>
                        {task.assignedTo
                          ? task.assignedTo
                          : <button type="button" onClick={() => openDetail(task)} className="ls-btn ls-btn--secondary ls-btn--sm" style={{ height: 28, fontSize: 13 }}>Assign</button>
                        }
                      </td>
                      <td>
                        <StatusBadge label={overdue ? 'Overdue' : task.status} tone={task.status === 'Completed' ? 'green' : overdue ? 'red' : 'amber'} />
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <RowMenu
                          label={task.task}
                          onViewDetails={() => openDetail(task)}
                          onRemove={() => handleRemove(task)}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {visible.length === 0 && (
            <div className="ls-empty">
              <p style={{ margin: 0, fontSize: 16, fontWeight: 600, color: T.heading }}>No tasks match these filters</p>
              {filtersOn
                ? <button type="button" className="ls-btn ls-btn--secondary" onClick={clearFilters}>Clear filters</button>
                : <p style={{ margin: 0, fontSize: 14 }}>New tasks appear here as licenses near notice dates or payments fall due.</p>}
            </div>
          )}
        </div>
      </div>

      {/* ── Task details modal ──────────────────────────────────────────────── */}
      <Dialog open={!!detailTask} onOpenChange={open => { if (!open) setDetailTask(null); }}>
        {detailTask && (
          <DialogContent size="sm" className="p-0">
            <DialogHeader>
              <DialogTitle>{detailTask.task}</DialogTitle>
              <DialogDescription>{detailTask.licenseId} · {detailTask.type}</DialogDescription>
            </DialogHeader>

            <DialogBody>
              <div style={{ display: 'grid', gap: 16 }}>
                {detailTask.action && (
                  <div className="ls-alert ls-alert--neutral">
                    <div className="ls-alert__body"><strong>Next step</strong><p>{detailTask.action}</p></div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="ls-field">
                    <label htmlFor="task-status">Status</label>
                    <select id="task-status" className="ls-select" value={editStatus} onChange={e => setEditStatus(e.target.value as TaskStatus)}>
                      <option value="Open">Open</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>
                  <div className="ls-field">
                    <label htmlFor="task-due">Due date</label>
                    <input
                      id="task-due"
                      type="date"
                      className="ls-input"
                      value={editDueDate}
                      onChange={e => setEditDueDate(e.target.value)}
                    />
                    {editDueDate && isOverdue(editDueDate) && editStatus === 'Open' && (
                      <span className="ls-hint" style={{ color: T.tint.red[2] }}>Overdue</span>
                    )}
                  </div>
                </div>

                <div className="ls-field">
                  <label htmlFor="task-assignee">Assigned to</label>
                  <input
                    id="task-assignee"
                    type="text"
                    className="ls-input"
                    value={editAssignedTo}
                    onChange={e => setEditAssignedTo(e.target.value)}
                    placeholder="name@northwindlabs.com"
                  />
                </div>

                {detailTask.trigger && (
                  <div style={{ display: 'grid', gap: 4 }}>
                    <span className="ls-label" style={{ fontSize: 14 }}>Trigger</span>
                    <p style={{ margin: 0, fontSize: 14, color: T.secondary }}>{detailTask.trigger}</p>
                  </div>
                )}

                <div style={{ display: 'grid', gap: 8, paddingTop: 16, borderTop: `1px solid ${T.hairline}` }}>
                  <span className="ls-label" style={{ fontSize: 14 }}>Notes</span>
                  {detailTask.notes.length > 0 ? (
                    <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 8 }}>
                      {detailTask.notes.map((n, i) => (
                        <li key={i} style={{ background: T.page, padding: '8px 12px', borderRadius: 6, border: `1px solid ${T.hairline}` }}>
                          <p style={{ margin: 0, fontSize: 14, color: T.text }}>{n.text}</p>
                          <p style={{ margin: '2px 0 0', fontSize: 12, color: T.muted }}>{n.timestamp}</p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p style={{ margin: 0, fontSize: 13, color: T.muted }}>No notes yet.</p>
                  )}
                  <textarea
                    aria-label="New note"
                    className="ls-input"
                    value={noteInput}
                    onChange={e => setNoteInput(e.target.value)}
                    placeholder="Add a note"
                    style={{ minHeight: 72 }}
                  />
                  <div>
                    <button type="button" className="ls-btn ls-btn--secondary ls-btn--sm" onClick={() => handleAddNote(detailTask.id)} disabled={!noteInput.trim()}>
                      Add note
                    </button>
                  </div>
                </div>
              </div>
            </DialogBody>

            <DialogFooter>
              <button type="button" className="ls-btn ls-btn--secondary" onClick={() => setDetailTask(null)}>Cancel</button>
              <button type="button" className="ls-btn ls-btn--primary" onClick={handleSaveDetail}>Save changes</button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>

      {/* ── New task modal ──────────────────────────────────────────────────── */}
      <Dialog open={showNew} onOpenChange={open => { if (!open) closeNew(); else setShowNew(true); }}>
        <DialogContent size="md" className="p-0">
          <DialogHeader>
            <DialogTitle>New task</DialogTitle>
            <DialogDescription>Add a one-off task to the License Administrator list.</DialogDescription>
          </DialogHeader>

          <DialogBody>
            <form id="new-task-form" noValidate onSubmit={e => { e.preventDefault(); handleCreateTask(); }} style={{ display: 'grid', gap: 16 }}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="ls-field">
                  <label htmlFor="new-task-name">Task name</label>
                  <input
                    id="new-task-name"
                    className="ls-input"
                    value={newForm.task}
                    onChange={e => setNewForm({ ...newForm, task: e.target.value })}
                    placeholder="e.g. Lease renewal review"
                    aria-invalid={!!taskError}
                    aria-required="true"
                  />
                  {taskError && <FieldError>{taskError}</FieldError>}
                </div>
                <div className="ls-field">
                  <label htmlFor="new-task-license">License ID <span style={{ fontWeight: 400, color: T.muted }}>(optional)</span></label>
                  <select
                    id="new-task-license"
                    className="ls-select"
                    value={newForm.licenseId}
                    onChange={e => setNewForm({ ...newForm, licenseId: e.target.value })}
                  >
                    <option value="">Select a license</option>
                    {uniqueLicenses.map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="ls-field">
                  <label htmlFor="new-task-type">Type</label>
                  <select
                    id="new-task-type"
                    className="ls-select"
                    value={newForm.type}
                    onChange={e => setNewForm({ ...newForm, type: e.target.value as 'Operational' | 'Setup' })}
                  >
                    <option value="Operational">Operational</option>
                    <option value="Setup">Setup</option>
                  </select>
                </div>
                <div className="ls-field">
                  <label htmlFor="new-task-due">Due date</label>
                  <input
                    id="new-task-due"
                    type="date"
                    className="ls-input"
                    value={newForm.dueDate}
                    onChange={e => setNewForm({ ...newForm, dueDate: e.target.value })}
                    aria-invalid={!!dueError}
                    aria-required="true"
                  />
                  {dueError && <FieldError>{dueError}</FieldError>}
                </div>
              </div>

              <div className="ls-field">
                <label htmlFor="new-task-assignee">Assign to <span style={{ fontWeight: 400, color: T.muted }}>(optional)</span></label>
                <input
                  id="new-task-assignee"
                  className="ls-input"
                  value={newForm.assignTo}
                  onChange={e => setNewForm({ ...newForm, assignTo: e.target.value })}
                  placeholder="name@northwindlabs.com"
                />
              </div>

              <div className="ls-field">
                <label htmlFor="new-task-desc">Description <span style={{ fontWeight: 400, color: T.muted }}>(optional)</span></label>
                <textarea
                  id="new-task-desc"
                  className="ls-input"
                  value={newForm.description}
                  onChange={e => setNewForm({ ...newForm, description: e.target.value })}
                  placeholder="What triggered this task, or what needs doing"
                  style={{ minHeight: 80 }}
                />
              </div>
            </form>
          </DialogBody>

          <DialogFooter>
            <button type="button" className="ls-btn ls-btn--secondary" onClick={closeNew}>Cancel</button>
            <button type="submit" form="new-task-form" className="ls-btn ls-btn--primary">Create task</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
