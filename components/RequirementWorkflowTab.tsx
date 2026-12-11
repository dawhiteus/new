import React, { useState } from 'react';
import { Check, Trash2, User, Calendar, Plus, AlertCircle } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogHeader, DialogBody, DialogFooter } from './ui/dialog';
import { confirmAction } from './ui/confirm';
import { toast } from './ui/toast';
import { StatusBadge } from './wm/ds';
import { STAGES, ASSIGNEES, type WorkflowTask, type TaskStatus } from './data/mvpRequirements';
import '../styles/tm-v5.css';

const STATUS_LABEL: Record<TaskStatus, string> = { 'Not Started': 'Not started', 'In Progress': 'In progress', Completed: 'Completed' };
const STATUS_TONE: Record<TaskStatus, 'green' | 'blue' | 'amber'> = { Completed: 'green', 'In Progress': 'blue', 'Not Started': 'amber' };

/** "Nov 8", with the year only when it isn't this year. */
const fmtDate = (iso: string) => {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return iso;
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString('en-US', sameYear ? { month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' });
};

export interface TaskInfo { line: string; warn?: string; actions: { label: string; onClick: () => void }[] }

interface Props {
  /** Live collection and assessment information shown under the Create Collection and Assess Collection tasks. */
  collectionInfo?: { create?: TaskInfo; assess?: TaskInfo };
  status: string;
  currentStage: string;
  lastUpdated: string;
  tasks: WorkflowTask[];
  onChange: (tasks: WorkflowTask[]) => void;
}

const sentence = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

export function RequirementWorkflowTab({ status, currentStage, lastUpdated, tasks, onChange, collectionInfo }: Props) {
  const [addStage, setAddStage] = useState<string | null>(null);
  const [draft, setDraft] = useState({ name: '', dueDate: '', assignee: 'Unassigned', dependsOn: '', description: '' });
  const [nameError, setNameError] = useState(false);

  const byStage = (s: string) => tasks.filter((t) => t.stage === s);
  const isComplete = (s: string) => byStage(s).length > 0 && byStage(s).every((t) => t.status === 'Completed');
  const currentIdx = STAGES.indexOf(currentStage as (typeof STAGES)[number]);

  const toggle = (id: string) =>
    onChange(tasks.map((t) => (t.id === id ? { ...t, status: t.status === 'Completed' ? 'Not Started' : 'Completed' } : t)));
  const remove = async (t: WorkflowTask) => {
    const ok = await confirmAction({ title: `Remove “${t.name}”?`, body: `It comes off the ${t.stage} tasks. The timeline keeps a record.`, confirmLabel: 'Remove task' });
    if (!ok) return;
    onChange(tasks.filter((x) => x.id !== t.id));
    toast.success(`${t.name} removed`);
  };

  const openAdd = (s: string) => {
    setDraft({ name: '', dueDate: '', assignee: 'Unassigned', dependsOn: '', description: '' });
    setNameError(false);
    setAddStage(s);
  };
  const submitAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addStage) return;
    if (!draft.name.trim()) { setNameError(true); document.getElementById('tm-add-task-name')?.focus(); return; }
    onChange([
      ...tasks,
      {
        id: `task-${Date.now()}`,
        stage: addStage,
        name: draft.name.trim(),
        description: draft.description.trim(),
        status: 'Not Started',
        assignee: draft.assignee === 'Unassigned' ? '' : draft.assignee,
        dueDate: draft.dueDate,
        dependsOn: draft.dependsOn.trim(),
      },
    ]);
    toast.success('Task added');
    setAddStage(null);
  };

  const updated = (() => { const d = new Date(lastUpdated + 'T00:00:00'); return Number.isNaN(d.getTime()) ? lastUpdated : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); })();

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h3 className="tm-h">Workflow</h3>
          <p className="tm-sub">Tasks are the unit of work. People or agents can complete them.</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <StatusBadge label={status} />
          <span className="tm-meta">Updated {updated}</span>
        </div>
      </div>

      {/* Stage progress */}
      <section className="tm-box tm-box--pad" aria-label="Stage progress">
        <div className="tm-eyebrow" style={{ marginBottom: 12 }}>Stage progress</div>
        <ol className="tm-steps" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {STAGES.map((s, i) => {
            const done = isComplete(s) || i < currentIdx;
            const current = i === currentIdx && !isComplete(s);
            return (
              <li key={s} className={`tm-step${done ? ' is-done' : ''}${current ? ' is-current' : ''}`} aria-current={current ? 'step' : undefined}>
                <span className="tm-step__bar" />
                <b title={s}>{s}</b>
                <span>{byStage(s).length} task{byStage(s).length === 1 ? '' : 's'}{isComplete(s) ? ' · done' : ''}</span>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Stage task cards */}
      {STAGES.map((s) => {
        const list = byStage(s);
        const doneCount = list.filter((t) => t.status === 'Completed').length;
        const pct = list.length ? (doneCount / list.length) * 100 : 0;
        return (
          <section key={s} className="tm-box" aria-label={`${s} tasks`}>
            <div className="tm-box__head">
              <h4 className="tm-h" style={{ fontSize: 14 }}>{s}</h4>
              <span className="tm-count">{list.length}</span>
              {isComplete(s) && <span className="ls-badge ls-badge--success">Complete</span>}
              <span style={{ flex: 1 }} />
              <button type="button" className="ls-btn ls-btn--secondary ls-btn--sm" onClick={() => openAdd(s)}><Plus aria-hidden="true" />Add task</button>
            </div>
            <div style={{ padding: list.length ? 12 : '16px', display: 'grid', gap: 0 }}>
              {list.length === 0 && <p className="tm-meta" style={{ margin: 0, fontSize: 13 }}>No tasks in this stage yet.</p>}
              {list.map((t) => {
                const info = t.stage === 'Evaluation' ? (t.name === 'Create Collection' ? collectionInfo?.create : t.name === 'Assess Collection' ? collectionInfo?.assess : undefined) : undefined;
                const done = t.status === 'Completed';
                return (
                  <div key={t.id} className="tm-item">
                    <button type="button" className={`tm-check${done ? ' is-on' : ''}`} role="checkbox" aria-checked={done} aria-label={`${done ? 'Reopen' : 'Complete'} ${t.name}`} onClick={() => toggle(t.id)}>
                      {done && <Check aria-hidden="true" strokeWidth={3} />}
                    </button>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="tm-item__title">{t.name}</div>
                      {t.description && <div className="tm-item__desc">{t.description}</div>}
                      {info && (
                        <div style={{ marginTop: 8 }}>
                          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--ls-text-heading)' }}>{info.line}</div>
                          {info.warn && <div className="tm-warn" style={{ marginTop: 4, fontSize: 13 }}>{info.warn}</div>}
                          <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                            {info.actions.map((x) => <button key={x.label} type="button" className="tm-mini" onClick={x.onClick}>{sentence(x.label)}</button>)}
                          </div>
                        </div>
                      )}
                      {t.output && (
                        <div className="tm-note"><span className="tm-note__label">Notes</span>{t.output}</div>
                      )}
                      <div className="tm-item__meta">
                        <span><User aria-hidden="true" />{t.assignee || 'Unassigned'}</span>
                        {t.dueDate && <span><Calendar aria-hidden="true" />Due {fmtDate(t.dueDate)}</span>}
                      </div>
                    </div>
                    <StatusBadge label={STATUS_LABEL[t.status]} tone={STATUS_TONE[t.status]} />
                    <button type="button" className="tm-kebab is-danger" aria-label={`Remove ${t.name}`} title="Remove task" onClick={() => void remove(t)}>
                      <Trash2 aria-hidden="true" style={{ width: 16, height: 16 }} />
                    </button>
                  </div>
                );
              })}
            </div>
            {list.length > 0 && (
              <div style={{ padding: '12px 16px', borderTop: '1px solid var(--ls-border-hairline)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                  <span className="tm-muted">Work completed</span>
                  <span style={{ fontWeight: 600, color: 'var(--ls-text-heading)', fontVariantNumeric: 'tabular-nums' }}>{doneCount} of {list.length} task{list.length === 1 ? '' : 's'}</span>
                </div>
                <div className="ls-meter" role="img" aria-label={`${doneCount} of ${list.length} tasks done`}><i style={{ width: `${pct}%` }} /></div>
              </div>
            )}
          </section>
        );
      })}

      {/* Add task */}
      <Dialog open={addStage !== null} onOpenChange={(o) => { if (!o) setAddStage(null); }}>
        <DialogContent size="sm" className="p-0">
          <form onSubmit={submitAdd} noValidate style={{ display: 'contents' }}>
            <DialogHeader>
              <DialogTitle>Add task to {addStage}</DialogTitle>
              <DialogDescription>Assign work to a team member, or hand it to an agent.</DialogDescription>
            </DialogHeader>
            <DialogBody className="tm-form">
              <div className="tm-field">
                <label htmlFor="tm-add-task-name">Task name <span className="tm-req" aria-hidden="true">*</span></label>
                <input id="tm-add-task-name" className="ls-input" autoFocus value={draft.name} placeholder="What needs doing" aria-required="true"
                  aria-invalid={nameError ? true : undefined} aria-describedby={nameError ? 'tm-add-task-err' : undefined}
                  onChange={(e) => { setDraft({ ...draft, name: e.target.value }); if (e.target.value.trim()) setNameError(false); }} />
                {nameError && <span id="tm-add-task-err" className="tm-error" role="alert"><AlertCircle aria-hidden="true" />Enter a task name.</span>}
              </div>
              <div className="tm-grid2">
                <div className="tm-field">
                  <label htmlFor="tm-add-task-due">Due date</label>
                  <input id="tm-add-task-due" type="date" className="ls-input" value={draft.dueDate} onChange={(e) => setDraft({ ...draft, dueDate: e.target.value })} />
                </div>
                <div className="tm-field">
                  <label htmlFor="tm-add-task-who">Assigned to</label>
                  <select id="tm-add-task-who" className="ls-select" value={draft.assignee} onChange={(e) => setDraft({ ...draft, assignee: e.target.value })}>
                    {[...new Set([...ASSIGNEES, draft.assignee].filter(Boolean))].map((a) => <option key={a}>{a}</option>)}
                  </select>
                </div>
              </div>
              <div className="tm-field">
                <label htmlFor="tm-add-task-dep">Depends on</label>
                <input id="tm-add-task-dep" className="ls-input" value={draft.dependsOn} onChange={(e) => setDraft({ ...draft, dependsOn: e.target.value })} placeholder="Another task (optional)" />
              </div>
              <div className="tm-field">
                <label htmlFor="tm-add-task-desc">Description</label>
                <textarea id="tm-add-task-desc" className="ls-input tm-textarea" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} placeholder="Context or instructions" rows={3} />
              </div>
            </DialogBody>
            <DialogFooter>
              <button type="button" className="ls-btn ls-btn--secondary" onClick={() => setAddStage(null)}>Cancel</button>
              <button type="submit" className="ls-btn ls-btn--primary">Add task</button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
