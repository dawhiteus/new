import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogHeader, DialogBody, DialogFooter } from './ui/dialog';
import { LICENSE_REGISTRY, needingDecision, byNoticeDate, daysUntil } from './data/licenseRegistry';
import { Bot, Loader2, Sparkles, Copy, ArrowUp, Paperclip, CheckSquare, XCircle, AlertCircle, AlertTriangle } from 'lucide-react';
import { toast } from './ui/toast';
import {
  AGENT_NAME, REQUIRED, FIELD_LABEL,
  runIntake, missingDetailsMessage,
  type IntakeDraft, type IntakeFields, type IntakeResult, type FieldKey, type Provenance, type OpenQuestion,
} from './data/intakeAgent';
import '../styles/tm-v5.css';

const fmtShort = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const STATUSES = ['Active', 'Draft', 'Executed', 'Archived'];
const WORKSPACE_TYPES = ['Office Suite', 'Private Office', 'Team Office', 'Coworking', 'Meeting Space'];
const CONFIGURATIONS = ['Single space', 'Collection of spaces'];
/** Field labels are stored in Title Case; forms show them in sentence case. */
const label = (k: FieldKey) => { const s = FIELD_LABEL[k] ?? k; return s.charAt(0) + s.slice(1).toLowerCase(); };

export type NewRequirementData = IntakeFields & {
  /** Present when the Requirement Agent drafted this requirement. */
  intake?: { sourceText: string; sourceLabel: string; questions: string[]; licenseId?: string; contact?: string };
  /** Fields the agent filled, with their sources. */
  prov?: Partial<Record<FieldKey, Provenance>>;
};

const emptyFields = (): IntakeFields => ({
  company: '', status: 'Active', name: '', location: '', workspaceType: '', capacity: '', size: '', programNeeds: '', amenityNeeds: '',
  configuration: '', otherFunctional: '', startDate: '', termLength: '', closeDate: '', budget: '', otherCommercial: '',
});
const manualDraft = (): IntakeDraft => ({ id: 'manual', label: 'Requirement', fields: emptyFields(), prov: {}, questions: [] });

const MARK: Record<Provenance['kind'], string> = {
  source: 'From your text',
  license: 'From the license',
  suggested: 'Suggested, please confirm',
};

// One checklist row per open question: a short field name, and a hint. When the agent asked something
// specific (a conflict, a currency, a hybrid headcount), the question itself is the hint.
const ROW_LABEL: Partial<Record<FieldKey, string>> = {
  location: 'Location', capacity: 'Headcount', budget: 'Monthly budget', startDate: 'Start date', termLength: 'Term length',
  workspaceType: 'Space type', otherFunctional: 'Search area', size: 'Size', company: 'Company',
};
const GENERIC_Q = /^(Which city|How many people will|What monthly budget|What start date|How long a term|What type of space|Which neighborhoods|Do they have a size|Which company)/;
function checklistRow(q: OpenQuestion, f: IntakeFields): { field: FieldKey; label: string; hint: string } {
  const lbl = ROW_LABEL[q.field] ?? FIELD_LABEL[q.field] ?? 'Detail';
  if (!GENERIC_Q.test(q.text)) return { field: q.field, label: lbl, hint: q.text };
  const termEnd = q.text.match(/Current term ends (.+?)\.\)/)?.[1];
  const hint: Partial<Record<FieldKey, string>> = {
    location: 'City or location',
    capacity: 'People the space must hold',
    budget: 'Target spend per month',
    startDate: termEnd ? `Current term ends ${termEnd}` : 'Required move-in date',
    termLength: 'Months of commitment',
    workspaceType: 'Office suite, private office, team office, coworking or meeting space',
    otherFunctional: f.location ? `Neighborhoods or radius in ${f.location}` : 'Neighborhoods or radius',
    size: q.suggest ? `Square feet (not given; about ${Number(q.suggest.value).toLocaleString('en-US')} at 150 per person)` : 'Square feet',
    company: 'Customer company name',
  };
  return { field: q.field, label: lbl, hint: hint[q.field] ?? q.text };
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onCreate?: (items: NewRequirementData[]) => void;
  /** When set, the Requirement Agent opens and drafts straight from this license. */
  initialLicenseId?: string;
  /** Existing requirements, used to warn about likely duplicates. */
  existing?: { name: string; company: string; city: string; capacity: string }[];
}

type Phase = 'closed' | 'open' | 'working' | 'review';

export function NewRequirementModal({ isOpen, onClose, onCreate, initialLicenseId, existing = [] }: Props) {
  const [dupWarn, setDupWarn] = useState<string | null>(null);
  const [autoRun, setAutoRun] = useState(false);
  const [phase, setPhase] = useState<Phase>('closed');
  const [text, setText] = useState('');
  const [licenseId, setLicenseId] = useState('');
  const [licOpen, setLicOpen] = useState(false);
  const [showAllLic, setShowAllLic] = useState(false);
  const [fileName, setFileName] = useState('');
  const [fileText, setFileText] = useState('');
  const [fileUnreadable, setFileUnreadable] = useState(false);
  const [reviewOnly, setReviewOnly] = useState(false);
  const fileRef = React.useRef<HTMLInputElement>(null);
  const [workMsg, setWorkMsg] = useState('');
  const [agentError, setAgentError] = useState('');
  const [result, setResult] = useState<IntakeResult | null>(null);
  const [drafts, setDrafts] = useState<IntakeDraft[]>([manualDraft()]);
  const [active, setActive] = useState(0);
  /** Drafts (by index) whose name was left empty on submit. */
  const [nameErrors, setNameErrors] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (!isOpen) return;
    setPhase('closed'); setText(''); setLicenseId(''); setFileName(''); setFileText(''); setFileUnreadable(false); setReviewOnly(false); setResult(null); setDrafts([manualDraft()]); setActive(0); setDupWarn(null); setAgentError(''); setNameErrors(new Set());
    if (initialLicenseId) { setLicenseId(initialLicenseId); setPhase('open'); setAutoRun(true); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    if (autoRun && licenseId) { setAutoRun(false); startAgent(); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRun, licenseId]);

  const close = () => onClose();
  const draft = drafts[active] ?? drafts[0];
  const agentRun = phase === 'review' && result !== null;

  const TEXT_FILE = /\.(txt|eml|md|csv|rtf)$/i;
  const attachFile = async (file: File | undefined) => {
    if (!file) return;
    setFileName(file.name);
    setAgentError('');
    if (TEXT_FILE.test(file.name) || file.type.startsWith('text/')) {
      setFileText((await file.text()).trim());
      setFileUnreadable(false);
    } else {
      setFileText('');
      setFileUnreadable(true);
    }
  };
  const removeFile = () => { setFileName(''); setFileText(''); setFileUnreadable(false); if (fileRef.current) fileRef.current.value = ''; };
  const sourceText = [text.trim(), fileText].filter(Boolean).join('\n\n');
  const sourceLabel = text.trim() && fileText ? `pasted text and the attached file “${fileName}”` : fileText ? `the attached file “${fileName}”` : 'pasted text';

  const startAgent = () => {
    if (!sourceText && !licenseId.trim()) { setAgentError('Paste some text, attach a file or pick a license first.'); return; }
    setAgentError('');
    setPhase('working');
    const steps = [
      licenseId.trim() ? `Pulling license ${licenseId.trim().toUpperCase()}…` : fileText ? 'Reading the file…' : 'Reading what you pasted…',
      'Pulling out the requirement details…',
      'Checking what is missing…',
    ];
    setWorkMsg(steps[0]);
    steps.forEach((s, i) => setTimeout(() => setWorkMsg(s), i * 700));
    setTimeout(() => {
      const r = runIntake(sourceText, licenseId);
      if (!r.found) { setAgentError("I didn't find a requirement in that. Add more detail and try again, or fill in the form yourself."); setPhase('open'); return; }
      setResult(r);
      setDrafts(r.drafts);
      setActive(0);
      setNameErrors(new Set());
      setPhase('review');
    }, steps.length * 700);
  };

  const startOver = () => { setPhase('closed'); setResult(null); setDrafts([manualDraft()]); setActive(0); setText(''); setLicenseId(''); setFileName(''); setFileText(''); setFileUnreadable(false); setReviewOnly(false); setAgentError(''); };

  const setField = (k: FieldKey, v: string) => {
    if (k === 'name' && v.trim() && nameErrors.has(active)) setNameErrors((s) => { const n = new Set(s); n.delete(active); return n; });
    setDupWarn(null);
    setDrafts((ds) => ds.map((d, i) => {
      if (i !== active) return d;
      const prov = { ...d.prov };
      delete prov[k];
      return { ...d, fields: { ...d.fields, [k]: v }, prov };
    }));
  };

  const missingFor = (d: IntakeDraft) => REQUIRED.filter((k) => k !== 'name' && !d.fields[k].trim());
  const incompleteDrafts = drafts.filter((d) => missingFor(d).length > 0);

  const cityOf = (v: string) => v.split(',')[0].trim().toLowerCase();
  /** Same company, same city, capacity within 20%. */
  const likelyDuplicates = () => drafts.flatMap((d) => {
    const co = d.fields.company.trim().toLowerCase();
    const city = cityOf(d.fields.location);
    const cap = parseInt(d.fields.capacity, 10);
    if (!co || !city) return [];
    return existing.filter((r) => {
      if (r.company.trim().toLowerCase() !== co || cityOf(r.city) !== city) return false;
      const rc = parseInt(r.capacity, 10);
      if (!Number.isFinite(cap) || !Number.isFinite(rc)) return true;
      return Math.abs(rc - cap) <= Math.max(1, cap * 0.2);
    });
  });

  const create = () => {
    onCreate?.(
      drafts.map((d) => ({
        ...d.fields,
        prov: Object.keys(d.prov).length ? d.prov : undefined,
        intake: agentRun && result ? { sourceText: result.sourceText, sourceLabel, questions: d.questions, licenseId: result.license?.licenseId, contact: result.contact } : undefined,
      })),
    );
    close();
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    // Only a requirement name is needed to save. Anything else missing is saved as a draft.
    const empty = new Set(drafts.map((d, i) => (d.fields.name.trim() ? -1 : i)).filter((i) => i >= 0));
    setNameErrors(empty);
    if (empty.size) {
      const first = Math.min(...empty);
      setActive(first);
      setReviewOnly(false);
      setTimeout(() => document.getElementById('tm-new-req-name')?.focus(), 0);
      return;
    }
    const dupes = likelyDuplicates();
    if (dupes.length && dupWarn === null) {
      const r = dupes[0];
      setDupWarn(`This looks like an existing requirement: ${r.name} (${r.company}${r.capacity ? `, ${r.capacity} seats` : ''}).`);
      return;
    }
    create();
  };

  const marker = (k: FieldKey) => {
    const p = draft.prov[k];
    if (!p) return null;
    const m = MARK[p.kind];
    return (
      <span className={`tm-mark${p.kind === 'suggested' ? ' is-suggested' : ''}`} title={`${m}: ${p.note}`} aria-label={`Agent-filled. ${m}: ${p.note}`}>
        <Sparkles aria-hidden="true" />
      </span>
    );
  };
  // Fields to review: anything missing that Active needs, anything the agent only suggested, plus the name and company.
  const needsReview = (k: FieldKey) =>
    k === 'name' || k === 'company' ||
    (REQUIRED.includes(k) && !draft.fields[k].trim()) ||
    draft.prov[k]?.kind === 'suggested';
  const vis = (k: FieldKey) => !(agentRun && reviewOnly) || needsReview(k);
  const ALL_FIELDS: FieldKey[] = ['company', 'name', 'location', 'workspaceType', 'capacity', 'size', 'programNeeds', 'amenityNeeds', 'configuration', 'otherFunctional', 'startDate', 'termLength', 'closeDate', 'budget', 'otherCommercial'];
  const reviewCount = ALL_FIELDS.filter(needsReview).length;
  const checklist = (draft.open ?? draft.questions.map((t) => ({ field: 'otherFunctional' as FieldKey, tier: 'useful' as const, text: t }))).map((q) => checklistRow(q, draft.fields));
  const missingFlag = (k: FieldKey) => agentRun && REQUIRED.includes(k) && k !== 'name' && !draft.fields[k];
  const nameError = nameErrors.has(active);

  const field = (k: FieldKey, type = 'text') => {
    const id = k === 'name' ? 'tm-new-req-name' : `tm-new-req-${k}`;
    const isName = k === 'name';
    return (
      <div className="tm-field">
        <label htmlFor={id}>{label(k)}{isName && <span className="tm-req" aria-hidden="true">*</span>}{marker(k)}</label>
        <input
          id={id}
          type={type}
          className="ls-input"
          value={draft.fields[k]}
          onChange={(e) => setField(k, e.target.value)}
          aria-required={isName || undefined}
          aria-invalid={isName && nameError ? true : undefined}
          aria-describedby={isName && nameError ? 'tm-new-req-name-err' : missingFlag(k) ? `${id}-hint` : undefined}
        />
        {isName && nameError && <span id="tm-new-req-name-err" className="tm-error" role="alert"><AlertCircle aria-hidden="true" />Enter a requirement name{drafts.length > 1 ? ` for ${draft.label}` : ''}. It's the one thing needed to save.</span>}
        {missingFlag(k) && <span id={`${id}-hint`} className="tm-warn">Not provided. Saved as a draft until it is.</span>}
      </div>
    );
  };
  const area = (k: FieldKey, placeholder: string) => (
    <div className="tm-field">
      <label htmlFor={`tm-new-req-${k}`}>{label(k)}{marker(k)}</label>
      <textarea id={`tm-new-req-${k}`} className="ls-input tm-textarea" value={draft.fields[k]} onChange={(e) => setField(k, e.target.value)} placeholder={placeholder} rows={3} />
    </div>
  );

  const f = draft.fields;
  const canDraft = !!(sourceText || licenseId.trim());
  const busy = phase === 'working';

  return (
    <Dialog open={isOpen} onOpenChange={(o) => { if (!o) close(); }}>
      <DialogContent className="p-0 max-w-[760px]" onEscapeKeyDown={(e) => { if (licOpen) { e.preventDefault(); setLicOpen(false); } }}>
        <DialogHeader>
          <DialogTitle>New requirement</DialogTitle>
          <DialogDescription>Fill in what you know, or let the {AGENT_NAME} draft it from an email, notes or a license. Only a name is needed to save.</DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} noValidate style={{ display: 'contents' }}>
          <DialogBody style={{ display: 'grid', gap: 16 }}>
            {/* ── Requirement Agent (optional) ── */}
            {phase === 'closed' && (
              <div className="tm-agent">
                <span className="tm-agent__icon" aria-hidden="true"><Bot /></span>
                <span style={{ flex: '1 1 240px' }}><span className="tm-agent__name">{AGENT_NAME}</span><br />I can draft this from a pasted email, a description or a license ID.</span>
                <button type="button" className="ls-btn ls-btn--secondary ls-btn--sm" onClick={() => setPhase('open')}><Sparkles aria-hidden="true" />Use Requirement Agent</button>
              </div>
            )}

            {(phase === 'open' || phase === 'working') && (
              <section className="tm-box tm-box--pad tm-box--wash" aria-label={AGENT_NAME} style={{ display: 'grid', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className="tm-agent__icon" aria-hidden="true">{busy ? <Loader2 className="animate-spin" /> : <Bot />}</span>
                  <span className="tm-agent__name" style={{ flex: 1 }}>{AGENT_NAME}</span>
                  {phase === 'open' && <button type="button" className="tm-linkbtn" style={{ color: 'var(--ls-text-secondary)' }} onClick={startOver}>Not now</button>}
                </div>

                {phase === 'open' && (
                  <>
                    <div style={{ position: 'relative' }} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); attachFile(e.dataTransfer.files?.[0]); }}>
                      <label htmlFor="tm-new-req-source" className="sr-only">Requirement text</label>
                      <textarea
                        id="tm-new-req-source"
                        autoFocus
                        value={text}
                        onChange={(e) => { setText(e.target.value); setAgentError(''); }}
                        onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); startAgent(); } }}
                        placeholder="Paste or type the requirement here."
                        rows={4}
                        className="ls-input tm-textarea"
                        style={{ width: '100%', paddingRight: 52 }}
                        aria-invalid={agentError ? true : undefined}
                        aria-describedby={agentError ? 'tm-new-req-agent-err' : undefined}
                      />
                      <button type="button" onClick={startAgent} aria-label="Draft requirement" title="Draft requirement (Ctrl or Cmd + Enter)"
                        className="ls-btn ls-btn--primary ls-btn--icon"
                        style={{ position: 'absolute', right: 8, bottom: 8, width: 32, height: 32, borderRadius: '50%', opacity: canDraft ? 1 : 0.4 }}>
                        <ArrowUp aria-hidden="true" />
                      </button>
                    </div>
                    {agentError && <span id="tm-new-req-agent-err" className="tm-error" role="alert"><AlertCircle aria-hidden="true" />{agentError}</span>}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <input ref={fileRef} type="file" accept=".txt,.eml,.md,.csv,.rtf,.pdf,.doc,.docx" style={{ display: 'none' }} onChange={(e) => attachFile(e.target.files?.[0])} />
                      {fileName ? (
                        <span className="ls-chip" style={{ cursor: 'default', paddingRight: 6 }}>
                          <Paperclip size={14} aria-hidden="true" /> {fileName}
                          <button type="button" onClick={removeFile} aria-label={`Remove ${fileName}`} className="tm-kebab" style={{ width: 24, height: 24 }}><XCircle aria-hidden="true" style={{ width: 14, height: 14 }} /></button>
                        </span>
                      ) : (
                        <button type="button" className="tm-linkbtn" onClick={() => fileRef.current?.click()}><Paperclip aria-hidden="true" />Attach a file</button>
                      )}
                      {fileUnreadable && <span className="tm-warn">The prototype can only read text files (.txt, .eml, .md). Paste this file's text instead.</span>}
                    </div>
                    <div className="tm-field" style={{ position: 'relative', maxWidth: 440 }}>
                      <label htmlFor="tm-new-req-license">License ID <span className="tm-hint" style={{ fontWeight: 400 }}>(optional, for renewals)</span></label>
                      <input
                        id="tm-new-req-license"
                        className="ls-input"
                        role="combobox"
                        aria-expanded={licOpen}
                        aria-controls="tm-new-req-license-list"
                        aria-autocomplete="list"
                        value={licenseId}
                        onChange={(e) => { setLicenseId(e.target.value); setLicOpen(true); setAgentError(''); }}
                        onFocus={() => setLicOpen(true)}
                        onBlur={() => setTimeout(() => setLicOpen(false), 150)}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); startAgent(); } if (e.key === 'Escape' && licOpen) { e.stopPropagation(); setLicOpen(false); } }}
                        placeholder="Pick or enter a license ID"
                      />
                      {licOpen && (() => {
                        const q = licenseId.trim().toLowerCase();
                        const rows = (q
                          ? LICENSE_REGISTRY.filter((l) => `${l.licenseId} ${l.customer} ${l.city}`.toLowerCase().includes(q))
                          : showAllLic ? [...LICENSE_REGISTRY].sort(byNoticeDate) : needingDecision(6));
                        return (
                          <div id="tm-new-req-license-list" role="listbox" className="ls-dd" style={{ position: 'absolute', left: 0, right: 0, top: '100%', marginTop: 4, maxHeight: 280, zIndex: 20 }}>
                            <div className="ls-dd__label">{q ? 'Matching licenses' : showAllLic ? 'All licenses, by notification date' : 'Need a decision in the next 6 months'}</div>
                            {rows.length === 0 && <div className="ls-dd__item" aria-disabled="true" data-disabled="">No licenses match.</div>}
                            {rows.map((l) => {
                              const d = l.noticeDate ? daysUntil(l.noticeDate) : null;
                              const late = d != null && d < 0;
                              return (
                                <button key={l.licenseId} type="button" role="option" aria-selected={licenseId === l.licenseId} onMouseDown={(e) => { e.preventDefault(); setLicenseId(l.licenseId); setLicOpen(false); }}
                                  className="ls-dd__item tm-dd-rich" style={{ justifyContent: 'space-between', gap: 12, border: 0, background: 'none', width: '100%', textAlign: 'left' }}>
                                  <span style={{ minWidth: 0 }}>
                                    <b>{l.customer} · {l.city}</b>
                                    <small>{l.licenseId} · {l.termEnd ? `ends ${fmtShort(l.termEnd)}` : 'auto-renews'}</small>
                                  </span>
                                  <span style={{ textAlign: 'right', whiteSpace: 'nowrap', fontSize: 12, fontWeight: 600, color: late ? 'var(--ls-status-danger-text)' : 'var(--ls-text-body)' }}>
                                    {l.noticeDate ? `Notify by ${fmtShort(l.noticeDate)}` : 'No notification date'}
                                    <small style={{ color: late ? 'var(--ls-status-danger-text)' : undefined }}>{d == null ? 'Auto-renews' : late ? `${-d} days overdue` : d === 0 ? 'Today' : `In ${d} days`}</small>
                                  </span>
                                </button>
                              );
                            })}
                            {!q && (
                              <>
                                <div className="ls-dd__sep" />
                                <button type="button" className="ls-dd__item" style={{ border: 0, background: 'none', width: '100%', color: 'var(--ls-text-link)', fontWeight: 600 }} onMouseDown={(e) => { e.preventDefault(); setShowAllLic((v) => !v); }}>
                                  {showAllLic ? 'Show only the next 6 months' : 'Show all licenses'}
                                </button>
                              </>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  </>
                )}

                {busy && <p role="status" style={{ margin: 0, fontSize: 14, color: 'var(--ls-text-body)' }}>{workMsg}</p>}
              </section>
            )}

            {/* ── Agent summary (after a draft) ── */}
            {agentRun && result && (
              <section aria-label="Requirement Agent summary" className="tm-box tm-box--pad" style={{ display: 'grid', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <span className="tm-agent__icon" aria-hidden="true"><Bot /></span>
                  <span className="tm-agent__name">{AGENT_NAME}</span>
                  <span className="ls-badge ls-badge--info">{result.drafts.length > 1 ? 'Drafts ready' : 'Draft ready'}</span>
                  <span style={{ flex: 1 }} />
                  <span className="tm-meta" style={{ fontVariantNumeric: 'tabular-nums' }}><b style={{ color: 'var(--ls-text-heading)', fontWeight: 600 }}>{result.filledCount} of {result.totalCount}</b> fields filled</span>
                  <div className="ls-meter" role="img" aria-label={`${result.filledCount} of ${result.totalCount} fields filled`} style={{ width: 88 }}>
                    <i style={{ width: `${Math.round((result.filledCount / Math.max(1, result.totalCount)) * 100)}%` }} />
                  </div>
                </div>
                <div style={{ display: 'grid', gap: 4 }}>
                  <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--ls-text-heading)' }}>
                    {result.drafts.length > 1
                      ? `Drafted ${result.drafts.length} requirements · ${result.drafts.map((d) => d.label).join(' and ')}`
                      : result.license
                        ? `Drafted from license ${result.license.licenseId}${result.sourceText ? ` and ${sourceLabel}` : ''}`
                        : `Drafted from ${sourceLabel}`}
                  </p>
                  <p style={{ margin: 0, fontSize: 14 }}>
                    {result.license
                      ? 'Customer, location, seats and size carried over. Commercial terms were not.'
                      : 'Review the marked fields, then create the requirement.'}
                  </p>
                  {result.licenseError && <p className="tm-warn" style={{ margin: 0, fontSize: 13 }}>{result.licenseError}</p>}
                </div>
                {(() => {
                  // What the agent decided and set aside, so nothing it read is silently dropped.
                  const noticed = [...(draft.notes ?? []).filter((n) => !/currently in/.test(n)), ...(draft.ambiguities ?? [])];
                  if (!noticed.length) return null;
                  return (
                    <div style={{ display: 'grid', gap: 4 }}>
                      <span className="tm-eyebrow">What I noticed{drafts.length > 1 ? ` · ${draft.label}` : ''}</span>
                      <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 2 }}>
                        {noticed.map((n, i) => <li key={i} style={{ fontSize: 13, lineHeight: 1.5 }}>{n}</li>)}
                      </ul>
                    </div>
                  );
                })()}
                <span className="tm-meta" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span className="tm-mark" aria-hidden="true"><Sparkles /></span> Agent-filled fields are marked
                </span>
              </section>
            )}

            {/* Draft switcher (multiple locations) */}
            {agentRun && drafts.length > 1 && (
              <div className="ls-tabs" role="tablist" aria-label="Drafted requirements">
                {drafts.map((d, i) => (
                  <button key={d.id} type="button" role="tab" aria-selected={i === active} onClick={() => setActive(i)}>
                    {d.label}{nameErrors.has(i) && <span className="tm-req" aria-label=" needs a name"> *</span>}
                  </button>
                ))}
              </div>
            )}

            {/* ── Needed from customer ── */}
            {agentRun && checklist.length > 0 && (
              <section aria-label="Needed from customer" className="tm-box">
                <div className="tm-box__head">
                  <h3 className="tm-h" style={{ fontSize: 14 }}>Needed from customer{drafts.length > 1 ? ` · ${draft.label}` : ''}</h3>
                  <span className="tm-count">{checklist.length}</span>
                  <span style={{ flex: 1 }} />
                  <button type="button" className="ls-btn ls-btn--secondary ls-btn--sm"
                    onClick={() => { navigator.clipboard?.writeText(missingDetailsMessage(draft.fields.location ? `${draft.fields.location}` : draft.fields.name, draft.questions, result?.contact)); toast.success('Missing details copied'); }}>
                    <Copy aria-hidden="true" />Copy missing details
                  </button>
                </div>
                {checklist.map((row, i) => (
                  <div key={`${row.field}-${i}`} style={{ display: 'grid', gridTemplateColumns: 'minmax(110px, 160px) minmax(0, 1fr)', columnGap: 16, alignItems: 'baseline', padding: '10px 16px', borderBottom: i < checklist.length - 1 ? '1px solid var(--ls-border-hairline)' : 'none' }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--ls-text-heading)' }}>{row.label}</span>
                    <span style={{ fontSize: 13, color: 'var(--ls-text-secondary)' }}>{row.hint}</span>
                  </div>
                ))}
                <div className="tm-meta" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', background: 'var(--ls-surface-wash)', borderTop: '1px solid var(--ls-border-line)', borderRadius: '0 0 var(--ls-radius-md) var(--ls-radius-md)' }}>
                  <CheckSquare size={14} aria-hidden="true" />
                  <span>On create, a task asks {draft.fields.company.trim() || 'the customer'} for these details.</span>
                </div>
              </section>
            )}

            {agentRun && (
              <div role="group" aria-label="Fields to show" className="ls-segmented" style={{ justifySelf: 'start' }}>
                {([[false, 'All fields'], [true, `Needs review · ${reviewCount}`]] as const).map(([val, l]) => (
                  <button key={l} type="button" aria-pressed={reviewOnly === val} onClick={() => setReviewOnly(val)}>{l}</button>
                ))}
              </div>
            )}

            {/* ── The requirement form ── */}
            <div className="tm-form">
              <h3 className="tm-section">Deal details</h3>
              <div className="tm-grid2">
                {vis('company') && field('company')}
                <div className="tm-field">
                  <label htmlFor="tm-new-req-status">Status</label>
                  <select id="tm-new-req-status" className="ls-select" value={f.status} onChange={(e) => setField('status', e.target.value)}>
                    {STATUSES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                  {f.status === 'Active' && incompleteDrafts.includes(draft) && <span className="tm-hint">Saves as a draft until the required details are in.</span>}
                </div>
              </div>

              {(['name', 'location', 'workspaceType', 'capacity', 'size', 'programNeeds', 'amenityNeeds', 'configuration', 'otherFunctional'] as FieldKey[]).some(vis) && <h3 className="tm-section">Business requirements</h3>}
              {vis('name') && field('name')}
              {vis('location') && field('location')}
              {vis('workspaceType') && (
                <div className="tm-field" role="group" aria-labelledby="tm-new-req-type-l">
                  <span id="tm-new-req-type-l" className="tm-label">Space type{marker('workspaceType')}</span>
                  <div className="tm-chips">
                    {WORKSPACE_TYPES.map((t) => (
                      <button key={t} type="button" className="ls-chip" aria-pressed={f.workspaceType === t} onClick={() => setField('workspaceType', f.workspaceType === t ? '' : t)}>{t}</button>
                    ))}
                  </div>
                </div>
              )}
              {(vis('capacity') || vis('size')) && (
                <div className="tm-grid2">
                  {vis('capacity') && field('capacity', 'number')}
                  {vis('size') && field('size', 'number')}
                </div>
              )}
              {vis('programNeeds') && area('programNeeds', 'Open workstations, 3 meeting rooms, 2 team rooms, and a kitchen.')}
              {vis('amenityNeeds') && area('amenityNeeds', 'Staffed reception, secure badge access, and bookable phone booths.')}
              {vis('configuration') && (
                <div className="tm-field" role="group" aria-labelledby="tm-new-req-conf-l">
                  <span id="tm-new-req-conf-l" className="tm-label">Configuration{marker('configuration')}</span>
                  <div className="tm-chips">
                    {CONFIGURATIONS.map((c) => (
                      <button key={c} type="button" className="ls-tile" aria-pressed={f.configuration === c} onClick={() => setField('configuration', f.configuration === c ? '' : c)}>{c}</button>
                    ))}
                  </div>
                </div>
              )}
              {vis('otherFunctional') && area('otherFunctional', 'Any other functional needs')}

              {(['startDate', 'termLength', 'closeDate', 'budget', 'otherCommercial'] as FieldKey[]).some(vis) && <h3 className="tm-section">Commercial terms</h3>}
              {(vis('startDate') || vis('termLength')) && (
                <div className="tm-grid2">
                  {vis('startDate') && field('startDate', 'date')}
                  {vis('termLength') && field('termLength', 'number')}
                </div>
              )}
              {(vis('closeDate') || vis('budget')) && (
                <div className="tm-grid2">
                  {vis('closeDate') && field('closeDate', 'date')}
                  {vis('budget') && field('budget', 'number')}
                </div>
              )}
              {vis('otherCommercial') && area('otherCommercial', 'Any other commercial terms')}
            </div>
          </DialogBody>

          <DialogFooter>
            {dupWarn ? (
              <>
                <span className="ls-dlg__aside" role="alert" style={{ display: 'flex', alignItems: 'flex-start', gap: 8, flexBasis: '100%', color: 'var(--ls-text-body)' }}>
                  <AlertTriangle aria-hidden="true" style={{ width: 16, height: 16, flex: 'none', marginTop: 2, color: 'var(--ls-status-warning-text)' }} />
                  <span>{dupWarn} Create it anyway?</span>
                </span>
                <button type="button" className="ls-btn ls-btn--secondary" onClick={() => setDupWarn(null)}>Review</button>
                <button type="button" className="ls-btn ls-btn--primary" onClick={create}>Create anyway</button>
              </>
            ) : (
              <>
                <button type="button" className="ls-btn ls-btn--secondary" onClick={close}>Cancel</button>
                <button type="submit" className="ls-btn ls-btn--primary" disabled={busy}>
                  {drafts.length > 1 ? `Create ${drafts.length} requirements` : incompleteDrafts.length ? 'Save as draft' : 'Create requirement'}
                </button>
              </>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
