import { quickStatus, lastRun, assess as assessReq } from './data/assessmentAgent';
import { originToolLabel } from './hubOrigin';
import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogHeader, DialogBody, DialogFooter } from './ui/dialog';
import { Sparkles, Copy, Bot, AlertCircle, ArrowLeft } from 'lucide-react';
import { toast } from './ui/toast';
import { confirmAction } from './ui/confirm';
import { StatusBadge } from './wm/ds';
import { proposeUpdate, missingDetailsMessage, FIELD_LABEL, type FieldKey } from './data/intakeAgent';
import { RequirementTimelineTab } from './RequirementTimelineTab';
import { RequirementDocumentsTab } from './RequirementDocumentsTab';
import { RequirementTeamTab } from './RequirementTeamTab';
import { RequirementWorkflowTab } from './RequirementWorkflowTab';
import { STAGES, ACTIVE_REQUIRED, ACTIVE_REQUIRED_LABEL, type MvpRequirement, type RequirementDetails, type WorkflowTask, type TeamMember, type RequirementDocument, type TimelineEvent, CURRENT_USER_EMAIL } from './data/mvpRequirements';
import '../styles/tm-v5.css';

const MISSING_TASK_ID = 'intake-complete-missing-details';
const STATUSES = ['Active', 'Draft', 'Executed', 'Archived'];
const WORKSPACE_TYPES = ['Office Suite', 'Private Office', 'Team Office', 'Coworking', 'Meeting Space'];
const CONFIGURATIONS = ['Single space', 'Collection of spaces'];
const TABS = ['Overview', 'Workflow', 'Team', 'Documents', 'Timeline'] as const;
type Tab = (typeof TABS)[number];

interface FormState extends RequirementDetails {
  company: string;
  status: string;
  stage: string;
  name: string;
  budget: string;
}

const toForm = (r: MvpRequirement): FormState => ({
  ...r.details,
  company: r.company,
  status: r.status,
  stage: r.stage,
  name: r.name,
  budget: r.budget == null ? '' : String(r.budget),
});

const fmtDate = (iso: string) => {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00');
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

interface Props {
  requirement: MvpRequirement | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updated: MvpRequirement) => void;
  /** Opens the collection modals from the Workflow tab. */
  collectionActions?: { view: (r: MvpRequirement) => void; assess: (r: MvpRequirement) => void; add: (r: MvpRequirement) => void; update: (r: MvpRequirement) => void };
}

export function RequirementDetailsModal({ requirement, isOpen, onClose, onSave, collectionActions }: Props) {
  const [tab, setTab] = useState<Tab>('Overview');
  const [f, setF] = useState<FormState | null>(null);
  const [note, setNote] = useState('');
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState('');
  /** Fields written from pasted text and not saved yet: what each held before, so it can be undone. */
  const [fromText, setFromText] = useState<Partial<Record<FieldKey, { was: string; shown: string; note: string; prov: any }>>>({});
  const [noChanges, setNoChanges] = useState(false);
  const [nameError, setNameError] = useState(false);

  useEffect(() => {
    if (isOpen && requirement) {
      setF(toForm(requirement));
      setTab('Overview');
      setNote('');
      setReplyOpen(false); setReplyText(''); setFromText({}); setNoChanges(false); setNameError(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, requirement?.id]);

  if (!requirement || !f) return null;

  const withoutMark = (p: FormState, k: keyof FormState): FormState['provenance'] => {
    if (!p.provenance || !(k in p.provenance)) return p.provenance;
    const next = { ...p.provenance };
    delete next[k as string];
    return next;
  };
  const set = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setF((p) => (p ? { ...p, [k]: e.target.value, provenance: withoutMark(p, k) } : p));
  const setVal = (k: keyof FormState, v: string) => setF((p) => (p ? { ...p, [k]: v, provenance: withoutMark(p, k) } : p));

  const buildUpdated = (form: FormState = f): MvpRequirement => {
    const { company, status, stage, name, budget, ...details } = form;
    return {
      ...requirement,
      company,
      name,
      status: status as MvpRequirement['status'],
      stage,
      budget: budget.trim() === '' ? null : Number(budget),
      city: details.location.trim(),
      lastUpdated: new Date().toISOString().slice(0, 10),
      details,
    };
  };

  const today = () => new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const ev = (type: TimelineEvent['type'], title: string, description: string): TimelineEvent => ({
    id: `e-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, type, title, description, date: today(), actor: CURRENT_USER_EMAIL,
  });
  /** Apply a change, log timeline events for it, and persist to the table row. */
  const commit = (patch: Partial<FormState>, events: TimelineEvent[]) => {
    let next = { ...f, ...patch, events: [...f.events, ...events] };
    // When nothing is left to ask the customer, the missing-details Task is done.
    const open = next.tasks.find((t) => t.id === MISSING_TASK_ID && t.status !== 'Completed');
    if (open && (next.intake?.questions.length ?? 0) === 0) {
      next = { ...next, tasks: next.tasks.map((t) => (t.id === MISSING_TASK_ID ? { ...t, status: 'Completed' as const } : t)), events: [...next.events, ev('task', 'Task Updated', `'${open.name}' completed: no details are missing.`)] };
    }
    setF(next);
    onSave(buildUpdated(next));
  };

  const missingActive = (form: FormState) => ACTIVE_REQUIRED.filter((k) => !String(form[k] ?? '').trim());

  const prune = (form: FormState) => form.intake
    ? { ...form.intake, questions: form.intake.questions.filter((q) => { const hit = Q_FIELD.find(([re]) => re.test(q)); return !(hit && String((form as any)[hit[1]] ?? '').trim()); }) }
    : form.intake;

  const save = () => {
    if (!f.name.trim()) {
      // The one field a requirement can't be saved without: say so by the field, not only in a toast.
      setTab('Overview'); setNameError(true);
      setTimeout(() => document.getElementById('tm-req-name')?.focus(), 0);
      return;
    }
    // Saving progress never loses anything. If required details are still missing, the requirement stays (or becomes) a Draft.
    const missing = missingActive(f);
    const forcedDraft = missing.length > 0 && f.status !== 'Draft';
    const textKeys = Object.keys(fromText) as FieldKey[];
    commit(
      { ...(forcedDraft ? { status: 'Draft' } : {}), intake: prune(f) },
      [
        ev('update', 'Requirement Updated', `${f.name} requirement details were updated.`),
        ...(textKeys.length ? [ev('update', 'Requirement Updated', `${textKeys.map((k) => FIELD_LABEL[k]).join(', ')} updated by the Requirement Agent from pasted text.`)] : []),
      ],
    );
    setFromText({});
    toast.success(
      missing.length
        ? `Progress saved. ${forcedDraft ? 'Kept as a draft. Still needed: ' : 'Not provided yet: '}${missing.map((k) => ACTIVE_REQUIRED_LABEL[k]).join(', ')}.`
        : 'Requirement updated',
    );
  };

  const addNote = () => {
    if (!note.trim()) return;
    commit(
      { notes: [...f.notes, { author: 'You', date: today(), text: note.trim() }] },
      [ev('note', 'Note Added', 'A note was added to the requirement.')],
    );
    setNote('');
  };

  const REPLY_FIELDS: FieldKey[] = ['workspaceType', 'capacity', 'size', 'programNeeds', 'amenityNeeds', 'configuration', 'otherFunctional', 'startDate', 'termLength', 'budget'];
  const Q_FIELD: [RegExp, FieldKey][] = [[/neighborhood|radius/i, 'otherFunctional'], [/budget/i, 'budget'], [/start/i, 'startDate'], [/term|long/i, 'termLength'], [/how many people/i, 'capacity'], [/type/i, 'workspaceType'], [/size|square/i, 'size']];
  /** Write what the pasted text says straight into the fields. Nothing is saved until Save Changes; each field can be undone. */
  const updateFromText = () => {
    const p = proposeUpdate(f as any, replyText, { hasCollection: !!requirement.collection });
    if (!p.changes.length) { setNoChanges(true); return; }
    const patch: any = {};
    const prov = { ...(f.provenance ?? {}) } as any;
    const record = { ...fromText };
    p.changes.forEach((c) => {
      const k = c.field;
      if (!record[k]) record[k] = { was: String((f as any)[k] ?? ''), shown: c.shownFrom ?? c.from ?? '', note: c.note, prov: f.provenance?.[k as string] };
      patch[k] = c.to;
      prov[k] = { kind: 'source', note: 'From the text you pasted' };
    });
    setF({ ...f, ...patch, provenance: prov });
    setFromText(record);
    setReplyText(''); setReplyOpen(false); setNoChanges(false);
  };
  const undoFromText = (keys: FieldKey[]) => {
    const patch: any = {};
    const prov = { ...(f.provenance ?? {}) } as any;
    const record = { ...fromText };
    keys.forEach((k) => {
      const r = record[k];
      if (!r) return;
      patch[k] = r.was;
      if (r.prov) prov[k] = r.prov; else delete prov[k];
      delete record[k];
    });
    setF({ ...f, ...patch, provenance: prov });
    setFromText(record);
  };
  const textCount = Object.keys(fromText).length;
  const changedHint = (k: keyof FormState) => {
    const r = fromText[k as FieldKey];
    if (!r) return null;
    const raw = r.shown || r.was;
    const was = /^\d{4}-\d{2}-\d{2}$/.test(raw)
      ? new Date(`${raw}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      : raw;
    return (
      <span className="tm-hint" style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
        <span title={r.note} style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{was ? `Was ${was}` : 'Was empty'}</span>
        <button type="button" className="tm-linkbtn" style={{ fontSize: 12 }} onClick={() => undoFromText([k as FieldKey])}>Undo</button>
      </span>
    );
  };

  const onTasks = (tasks: WorkflowTask[]) => {
    const old = new Map(f.tasks.map((t) => [t.id, t]));
    const events: TimelineEvent[] = [];
    tasks.forEach((t) => {
      const o = old.get(t.id);
      if (!o) events.push(ev('task', 'Task Added', `'${t.name}' added to ${t.stage}.`));
      else if (o.status !== t.status) events.push(ev('task', 'Task Updated', `'${t.name}' updated in ${t.stage}: Status was changed from ${o.status} to ${t.status}`));
    });
    f.tasks.filter((t) => !tasks.some((x) => x.id === t.id)).forEach((t) => events.push(ev('task', 'Task Removed', `'${t.name}' removed from ${t.stage}.`)));
    commit({ tasks }, events);
  };
  const onTeam = (team: TeamMember[]) => {
    const events: TimelineEvent[] = [
      ...team.filter((m) => !f.team.some((x) => x.id === m.id)).map((m) => ev('team', 'Team Member Added', `${m.name} added to the requirement team.`)),
      ...f.team.filter((m) => !team.some((x) => x.id === m.id)).map((m) => ev('team', 'Team Member Removed', `${m.name} removed from the requirement team.`)),
    ];
    commit({ team }, events);
  };
  const onDocs = (documents: RequirementDocument[]) => {
    const events: TimelineEvent[] = [
      ...documents.filter((d) => !f.documents.some((x) => x.id === d.id)).map((d) => ev('document', 'Document Uploaded', `${d.name} uploaded to the requirement.`)),
      ...f.documents.filter((d) => !documents.some((x) => x.id === d.id)).map((d) => ev('document', 'Document Removed', `${d.name} removed from the requirement.`)),
    ];
    commit({ documents }, events);
  };


  const fid = (k: keyof FormState) => `tm-req-${String(k)}`;
  const text = (k: keyof FormState, opts: { type?: string; disabled?: boolean } = {}) => (
    <input id={fid(k)} type={opts.type || 'text'} value={String(f[k] ?? '')} onChange={(e) => { set(k)(e); if (k === 'name' && e.target.value.trim()) setNameError(false); }} disabled={opts.disabled}
      className={`ls-input${fromText[k as FieldKey] ? ' is-changed' : ''}`}
      aria-invalid={k === 'name' && nameError ? true : undefined} aria-describedby={k === 'name' && nameError ? 'tm-req-name-err' : undefined} />
  );
  const mark = (k: keyof FormState) => {
    const p = f.provenance?.[k as string];
    if (!p) return null;
    const what = p.kind === 'source' ? 'from the customer input' : p.kind === 'license' ? 'from the license' : 'suggested, please confirm';
    return (
      <span className={`tm-mark${p.kind === 'suggested' ? ' is-suggested' : ''}`} title={`Agent-filled, ${what}: ${p.note}`} aria-label={`Agent-filled, ${what}`}>
        <Sparkles aria-hidden="true" />
      </span>
    );
  };
  const notProvided = (k: keyof FormState) =>
    (ACTIVE_REQUIRED as readonly string[]).includes(k as string) && k !== 'name' && !String(f[k] ?? '').trim() ? (
      <span className="tm-warn">Not provided yet. Needed before it can be Active.</span>
    ) : null;
  const field = (l: string, node: React.ReactNode, k?: keyof FormState) => (
    <div className="tm-field">
      <label htmlFor={k ? fid(k) : undefined}>{l}{k === 'name' && <span className="tm-req" aria-hidden="true">*</span>}{k && mark(k)}</label>
      {node}
      {k === 'name' && nameError && <span id="tm-req-name-err" className="tm-error" role="alert"><AlertCircle aria-hidden="true" />Enter a requirement name.</span>}
      {k && changedHint(k)}
      {k && !fromText[k as FieldKey] && notProvided(k)}
    </div>
  );
  const area = (l: string, k: keyof FormState, ph: string) => (
    <div className="tm-field">
      <label htmlFor={fid(k)}>{l}{mark(k)}</label>
      <textarea id={fid(k)} value={String(f[k] ?? '')} onChange={set(k)} placeholder={ph} rows={3} className={`ls-input tm-textarea${fromText[k as FieldKey] ? ' is-changed' : ''}`} />
      {changedHint(k)}
    </div>
  );
  const select = (k: keyof FormState, options: string[], disabled = false) => (
    <select id={fid(k)} className="ls-select" value={String(f[k] ?? '')} disabled={disabled} onChange={(e) => setVal(k, e.target.value)}>
      {options.map((o) => <option key={o}>{o}</option>)}
    </select>
  );

  const collectionInfo = (() => {
    const col = requirement.collection;
    if (!col || !collectionActions) return undefined;
    const q = quickStatus(requirement);
    const run = lastRun(requirement);
    const a = assessReq(requirement);
    const ch = q?.changes ?? [];
    return {
      create: {
        line: `${col.name} · ${col.totalSpaces} space${col.totalSpaces === 1 ? '' : 's'} · updated ${col.updated}`,
        warn: ch.length ? `The requirement has changed since this collection was built: ${ch.join('; ')}.` : undefined,
        actions: [{ label: 'View Collection', onClick: () => collectionActions.view(requirement) }, { label: 'Add Space', onClick: () => collectionActions.add(requirement) }, ...(ch.length ? [{ label: 'Update Collection', onClick: () => collectionActions.update(requirement) }] : [])],
      },
      assess: {
        line: a && a.state === 'ok' && run ? `${a.confirmedFits} of ${a.total} meet every criterion · assessed ${run.at}` : 'Not assessed yet',
        warn: q?.stale ? 'The collection has changed since it was last assessed.' : undefined,
        actions: [{ label: 'Assess collection', onClick: () => collectionActions.assess(requirement) }],
      },
    };
  })();

  const overview = (
    <div style={{ display: 'grid', gap: 20 }}>
      {requirement.origin && (
        // Where the requirement came from is a fact that doesn't change: a meta line, not a coloured callout (v5.2 Callouts).
        <p className="tm-meta" style={{ margin: 0, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 8px' }}>
          <span>From Workplace Strategist ({originToolLabel(requirement.origin.source)}) · {requirement.origin.reqId}{requirement.origin.summary.length > 0 ? ` · ${requirement.origin.summary.join(' · ')}` : ''}</span>
          {requirement.origin.backUrl && <a className="tm-linkbtn" href={requirement.origin.backUrl}><ArrowLeft aria-hidden="true" />Back to {originToolLabel(requirement.origin.source)}</a>}
        </p>
      )}

      {replyOpen ? (
        <div className="tm-box tm-box--pad tm-box--wash" style={{ display: 'grid', gap: 8 }}>
          <div className="tm-field">
            <label htmlFor="tm-req-reply">Paste a reply, call notes or the changes you need</label>
            <textarea id="tm-req-reply" autoFocus value={replyText} onChange={(e) => { setReplyText(e.target.value); setNoChanges(false); }}
              placeholder="The Requirement Agent reads it and updates the fields below."
              className="ls-input tm-textarea" style={{ minHeight: 96 }} />
            {noChanges && <span className="tm-hint">No changes found. The requirement already matches this text, or the text doesn't mention requirement details.</span>}
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button type="button" className="ls-btn ls-btn--secondary ls-btn--sm" onClick={() => { setReplyOpen(false); setReplyText(''); setNoChanges(false); }}>Cancel</button>
            <button type="button" className="ls-btn ls-btn--primary ls-btn--sm" disabled={!replyText.trim()} onClick={updateFromText}>Update fields</button>
          </div>
        </div>
      ) : textCount > 0 ? (
        <div className="tm-agent is-updated">
          <span className="tm-agent__icon" aria-hidden="true"><Bot /></span>
          <span style={{ flex: '1 1 240px' }}><b style={{ fontWeight: 600, color: 'var(--ls-text-heading)' }}>Requirement Agent updated {textCount} field{textCount === 1 ? '' : 's'}.</b> Review the highlights, then save.</span>
          <button type="button" className="tm-linkbtn" onClick={() => setReplyOpen(true)}>Make more changes</button>
          <button type="button" className="tm-linkbtn" onClick={() => undoFromText(Object.keys(fromText) as FieldKey[])}>Undo all</button>
        </div>
      ) : (
        <div className="tm-agent">
          <span className="tm-agent__icon" aria-hidden="true"><Bot /></span>
          <span style={{ flex: '1 1 240px' }}>Paste a reply or call notes and the agent fills in the fields below.</span>
          <button type="button" className="ls-btn ls-btn--secondary ls-btn--sm" onClick={() => setReplyOpen(true)}>Use Requirement Agent</button>
        </div>
      )}

      {f.intake && f.intake.questions.length > 0 && (
        <section className="tm-box" aria-label="Open questions">
          <div className="tm-box__head">
            <h3 className="tm-h" style={{ fontSize: 14 }}>Open questions</h3>
            <span className="tm-count">{f.intake.questions.length}</span>
            <span style={{ flex: 1 }} />
            <button type="button" className="tm-linkbtn" onClick={() => { navigator.clipboard?.writeText(missingDetailsMessage(f.location || f.name, f.intake!.questions, f.intake!.contact)); toast.success('Message for the customer copied'); }}>
              <Copy aria-hidden="true" />Copy for customer
            </button>
            <button type="button" className="tm-linkbtn" style={{ color: 'var(--ls-text-secondary)' }} title="No longer needed" onClick={async () => {
              if (!(await confirmAction({ title: 'Dismiss the open questions?', body: 'They come off this requirement, and the task asking the customer for them is marked done.', confirmLabel: 'Dismiss', tone: 'info' }))) return;
              const before = f.intake!;
              commit({ intake: { ...before, questions: [] } }, []);
              toast.success('Open questions dismissed');
            }}>Dismiss</button>
          </div>
          <ol style={{ margin: 0, padding: '10px 16px 12px 36px', fontSize: 14, lineHeight: 1.6, color: 'var(--ls-text-body)' }}>
            {f.intake.questions.map((q) => <li key={q}>{q}</li>)}
          </ol>
        </section>
      )}

      <div className="tm-form">
        <h3 className="tm-section">Deal details</h3>
        <div className="tm-grid3">
          {field('Company', text('company'), 'company')}
          {field('Deal ID', text('dealId'))}
          <div className="tm-field"><label htmlFor={fid('status')}>Status</label>{select('status', STATUSES)}</div>
          <div className="tm-field"><label htmlFor={fid('stage')}>Current stage</label>{select('stage', [...STAGES], true)}<span className="tm-hint">Moves on as Workflow tasks are completed.</span></div>
          <div className="tm-field"><label htmlFor="tm-req-created">Created</label><input id="tm-req-created" className="ls-input" value={fmtDate(f.createdDate)} disabled /></div>
        </div>

        <h3 className="tm-section">Business requirements</h3>
        {field('Requirement name', text('name'), 'name')}
        <div className="tm-grid3">
          {field('Location', text('location'), 'location')}
          {field('Headcount', text('capacity', { type: 'number' }), 'capacity')}
          {field('Size (sq ft)', text('size', { type: 'number' }), 'size')}
        </div>
        <div className="tm-field" role="group" aria-labelledby="tm-req-type-l">
          <span id="tm-req-type-l" className="tm-label">Space type{mark('workspaceType')}</span>
          <div className="tm-chips">
            {WORKSPACE_TYPES.map((t) => (
              <button key={t} type="button" className="ls-chip" aria-pressed={f.workspaceType === t} onClick={() => setVal('workspaceType', f.workspaceType === t ? '' : t)}>{t}</button>
            ))}
          </div>
          {changedHint('workspaceType')}
          {!fromText.workspaceType && notProvided('workspaceType' as keyof FormState)}
        </div>
        {area('Program needs', 'programNeeds', 'Open workstations, 3 meeting rooms, 2 team rooms, and a kitchen.')}
        {area('Amenity needs', 'amenityNeeds', 'Staffed reception, secure badge access, and bookable phone booths.')}
        <div className="tm-field" role="group" aria-labelledby="tm-req-conf-l">
          <span id="tm-req-conf-l" className="tm-label">Configuration{mark('configuration')}</span>
          <div className="tm-chips">
            {CONFIGURATIONS.map((c) => (
              <button key={c} type="button" className="ls-tile" aria-pressed={f.configuration === c} onClick={() => setVal('configuration', f.configuration === c ? '' : c)}>{c}</button>
            ))}
          </div>
          {changedHint('configuration')}
        </div>
        {area('Other functional requirements', 'otherFunctional', 'Any other functional needs')}

        <h3 className="tm-section">Commercial terms</h3>
        <div className="tm-grid3">
          {field('Start date', text('startDate', { type: 'date' }), 'startDate')}
          {field('Term (months)', text('termLength', { type: 'number' }), 'termLength')}
          {field('Expected close', text('closeDate', { type: 'date' }), 'closeDate')}
          {field(
            'Budget per month',
            <div className="tm-prefix">
              <span aria-hidden="true">$</span>
              <input id={fid('budget')} type="number" value={f.budget} onChange={set('budget')} className={`ls-input${fromText.budget ? ' is-changed' : ''}`} style={{ flex: 1, minWidth: 0 }} />
            </div>,
            'budget',
          )}
        </div>
        {area('Other commercial requirements', 'otherCommercial', 'Any other commercial terms')}
      </div>

      <section className="tm-box tm-box--pad" aria-label="Requirement notes" style={{ display: 'grid', gap: 12 }}>
        <h3 className="tm-h">Notes</h3>
        {f.notes.length === 0 && <p className="tm-meta" style={{ margin: 0, fontSize: 13 }}>No notes yet.</p>}
        {f.notes.map((n, i) => (
          <div key={i} className="tm-note" style={{ marginTop: 0 }}>
            <div className="tm-meta" style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 4 }}><span>{n.author}</span><span>{n.date}</span></div>
            {n.text}
          </div>
        ))}
        <div className="tm-field">
          <label htmlFor="tm-req-note">Add a note</label>
          <textarea id="tm-req-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="What should the team know?" rows={3} className="ls-input tm-textarea" />
        </div>
        <div><button type="button" className="ls-btn ls-btn--secondary" onClick={addNote} disabled={!note.trim()}>Add note</button></div>
      </section>
    </div>
  );

  return (
    <Dialog open={isOpen} onOpenChange={(o) => { if (!o) onClose(); }}>
      {/* Opening focuses the dialog itself, not the first tab, so no focus ring shows until the keyboard is used. */}
      <DialogContent size="lg" className="p-0" style={{ height: 'min(92vh, 900px)' }}
        onOpenAutoFocus={(e) => { e.preventDefault(); (e.currentTarget as HTMLElement | null)?.focus(); }}>
        {/* One size on every tab, so the header and tabs never move. */}
        <DialogHeader className="tm-head-tabs">
          <div className="tm-head-row">
            <DialogTitle>{requirement.name || 'Requirement'}</DialogTitle>
            <StatusBadge label={requirement.status} />
          </div>
          <DialogDescription>
            {[requirement.company, requirement.details.location || requirement.city, requirement.stage].filter(Boolean).join(' · ')}
          </DialogDescription>
        </DialogHeader>
        <div className="ls-tabs tm-dlg-tabs" role="tablist" aria-label="Requirement sections">
          {TABS.map((t) => (
            <button key={t} type="button" role="tab" id={`tm-req-tab-${t}`} aria-selected={tab === t} aria-controls="tm-req-panel" tabIndex={tab === t ? 0 : -1}
              onClick={() => setTab(t)}
              onKeyDown={(e) => {
                const i = TABS.indexOf(t);
                const next = e.key === 'ArrowRight' ? TABS[(i + 1) % TABS.length] : e.key === 'ArrowLeft' ? TABS[(i - 1 + TABS.length) % TABS.length] : null;
                if (next) { e.preventDefault(); setTab(next); document.getElementById(`tm-req-tab-${next}`)?.focus(); }
              }}>
              {t}
            </button>
          ))}
        </div>

        <DialogBody id="tm-req-panel" role="tabpanel" aria-labelledby={`tm-req-tab-${tab}`}>
          {tab === 'Workflow' ? (
            <RequirementWorkflowTab status={requirement.status} currentStage={requirement.stage} lastUpdated={requirement.lastUpdated} tasks={f.tasks} onChange={onTasks} collectionInfo={collectionInfo} />
          ) : tab === 'Team' ? (
            <RequirementTeamTab team={f.team} onChange={onTeam} />
          ) : tab === 'Documents' ? (
            <RequirementDocumentsTab documents={f.documents} onChange={onDocs} />
          ) : tab === 'Timeline' ? (
            <RequirementTimelineTab events={f.events} />
          ) : overview}
        </DialogBody>

        <DialogFooter>
          {tab === 'Overview' ? (
            <>
              {textCount > 0 && <span className="ls-dlg__aside">{textCount} field{textCount === 1 ? '' : 's'} from the Requirement Agent not saved yet</span>}
              <button type="button" className="ls-btn ls-btn--secondary" onClick={onClose}>Cancel</button>
              <button type="button" className="ls-btn ls-btn--primary" onClick={save}>Save changes</button>
            </>
          ) : (
            <>
              <span className="ls-dlg__aside">Changes on this tab are saved as you make them.</span>
              <button type="button" className="ls-btn ls-btn--secondary" onClick={onClose}>Close</button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
