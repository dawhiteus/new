// The Collection experience, shared by Transaction Manager (Requirements) and License Administrator (License Tracker).
// A collection always belongs to a requirement; both pages use these same pieces, so creating, viewing,
// assessing, adding a space and updating behave identically wherever they start.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MapPin, DollarSign, Users, ArrowRight, Plus } from 'lucide-react';
import { toast } from '../ui/toast';
import { capacityBand, realCollectionFor } from '../data/collectionAgent';
import { CreateCollectionModal, type CollectionOutcome } from '../CreateCollectionModal';
import { AssessCollectionModal } from '../AssessCollectionModal';
import { quickStatus, addSpace, applyUpdate, shortlistCount, ensureBasis, assess as assessReq } from '../data/assessmentAgent';
import { UpdateCollectionModal } from '../UpdateCollectionModal';
import { AddSpaceModal } from '../AddSpaceModal';
import { CURRENT_USER_EMAIL, type MvpRequirement } from '../data/mvpRequirements';
import type { setRequirements } from '../data/requirementsStore';

import { confirmAction } from '../ui/confirm';
import '../../styles/tm-v5.css';
const money = (n: number) => `$${n.toLocaleString('en-US')}`;

/** After a modal closes the cursor may rest on another row's pill; hold hover popovers briefly so the user isn't dropped into the wrong collection. */
let pillHoverBlockedUntil = 0;
export const holdPillHover = () => { pillHoverBlockedUntil = Date.now() + 700; };

export function CollectionPill({ req, onOpen, onAssess, onAdd, onUpdate }: { req: MvpRequirement & { collection: NonNullable<MvpRequirement['collection']> }; onOpen: () => void; onAssess: () => void; onAdd: () => void; onUpdate: () => void }) {
  const c = req.collection;
  const status = quickStatus(req);
  const [show, setShow] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const pillRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  /** The popover is portalled and fixed, so table scrollers and sticky toolbars can't clip or cover it.
   *  It opens above the pill, or below when there isn't room above. */
  const [pos, setPos] = useState<{ left: number; top: number; above: boolean } | null>(null);
  useLayoutEffect(() => {
    if (!show) { setPos(null); return; }
    const place = () => {
      const b = pillRef.current?.getBoundingClientRect();
      const h = popRef.current?.offsetHeight ?? 320;
      if (!b) return;
      const above = b.top - h - 8 >= 8;
      const left = Math.min(Math.max(b.left + b.width / 2, 138), window.innerWidth - 138);
      setPos({ left, top: above ? b.top : b.bottom, above });
    };
    place();
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    return () => { window.removeEventListener('scroll', place, true); window.removeEventListener('resize', place); };
  }, [show]);
  const needsUpdate = !!status && status.changes.length > 0;
  /** Every action closes the popover first, so it isn't left hanging open behind the modal or after it closes. */
  const act = (fn: () => void) => () => { clearTimeout(timer.current); setShow(false); fn(); };
  const dot = status?.status === 'Plenty' ? 'var(--ls-status-success-dot)' : status?.status === 'Few' ? 'var(--ls-status-warning-dot)' : 'var(--ls-status-neutral-dot)';
  const row = (Icon: typeof MapPin, label: string, n: number) => (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, fontSize: 13, padding: '3px 0' }}>
      <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--ls-text-secondary)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        <Icon size={14} aria-hidden="true" style={{ flex: 'none' }} /> {label}
      </span>
      <span style={{ fontWeight: 600, color: 'var(--ls-text-heading)', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{n} {n === 1 ? 'space' : 'spaces'}</span>
    </div>
  );
  return (
    <div
      style={{ position: 'relative', display: 'inline-block' }}
      onMouseEnter={() => { clearTimeout(timer.current); if (Date.now() >= pillHoverBlockedUntil) setShow(true); }}
      onMouseMove={() => { if (!show && Date.now() >= pillHoverBlockedUntil) setShow(true); }}
      onMouseLeave={() => { timer.current = setTimeout(() => setShow(false), 120); }}
      onFocus={() => { clearTimeout(timer.current); setShow(true); }}
      onBlur={(e) => { const t = e.relatedTarget as Node | null; if (!e.currentTarget.contains(t) && !popRef.current?.contains(t)) setShow(false); }}
      onKeyDown={(e) => { if (e.key === 'Escape' && show) { e.stopPropagation(); setShow(false); } }}
    >
      <button ref={pillRef} type="button" className="tm-pill" onClick={onOpen} aria-expanded={show} aria-label={`${c.name}: ${c.totalSpaces} spaces. Open collection`}>
        {c.totalSpaces} spaces
      </button>
      {show && createPortal(
      <div ref={popRef} className="ls ls-compact"
        style={{ position: 'fixed', left: pos?.left ?? -9999, top: pos?.top ?? 0, transform: `translate(-50%, ${pos?.above === false ? '0' : '-100%'})`,
          padding: pos?.above === false ? '6px 0 0' : '0 0 6px', zIndex: 60, whiteSpace: 'normal', visibility: pos ? 'visible' : 'hidden' }}>
      <div className="tm-pop">
        <div className="tm-pop__sec">
          <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--ls-text-heading)' }}>{c.name}</div>
          <div className="tm-meta">{c.totalSpaces} spaces · updated {c.updated}</div>
          {status && <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, color: 'var(--ls-text-body)', marginTop: 6 }}><span className="tm-dot" style={{ background: dot }} />{status.text}</div>}
          {status && status.changes.length > 0 ? <div className="tm-warn" style={{ marginTop: 4 }}>The requirement has changed since this collection was built: {status.changes.join('; ')}.</div> : status?.stale ? <div className="tm-warn" style={{ marginTop: 4 }}>The collection has changed since it was last assessed.</div> : null}
        </div>
        <div className="tm-pop__sec">
          {row(MapPin, c.location, c.locationSpaces)}
          {row(DollarSign, c.budgetLabel, c.budgetSpaces)}
          {row(Users, c.peopleLabel, c.peopleSpaces)}
        </div>
        <div className="tm-pop__sec" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', padding: 0 }}>
          {([['Saved', c.saved], ['Shortlisted', c.shortlisted]] as const).map(([l, n], i) => (
            <div key={l} style={{ padding: '12px 16px', borderLeft: i ? '1px solid var(--ls-border-hairline)' : undefined }}>
              <div style={{ fontSize: 18, fontWeight: 600, color: 'var(--ls-text-heading)', fontVariantNumeric: 'tabular-nums' }}>{n}</div>
              <div className="tm-meta">{l}</div>
            </div>
          ))}
        </div>
        <div className="tm-pop__sec" style={{ display: 'grid', gap: 8, padding: 16 }}>
          <button type="button" onClick={act(onOpen)} className="ls-btn ls-btn--primary" style={{ width: '100%' }}>
            View collection <ArrowRight aria-hidden="true" />
          </button>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {needsUpdate && <button type="button" onClick={act(onUpdate)} className="ls-btn ls-btn--secondary" style={{ gridColumn: '1 / -1' }}>Update collection</button>}
            <button type="button" onClick={act(onAssess)} className="ls-btn ls-btn--secondary">Assess</button>
            <button type="button" onClick={act(onAdd)} className="ls-btn ls-btn--secondary"><Plus aria-hidden="true" />Add space</button>
          </div>
        </div>
      </div>
      </div>, document.body
      )}
    </div>
  );
}



/** A collection that is really in LiquidSpace always links to its real address, even if an older session saved a placeholder. */
export function withRealCollectionUrl(r: MvpRequirement): MvpRequirement {
  const real = r.collection ? realCollectionFor(r.details.location || r.city) : undefined;
  if (r.collection && real && r.collection.name === real.name && r.collection.url !== real.url) {
    return { ...r, collection: { ...r.collection, url: real.url } };
  }
  return r;
}


export type CollectionFlow = ReturnType<typeof useCollectionFlow>;

/** State, actions and modals for the collection experience. `create` accepts a requirement that is not stored yet;
 *  it is saved together with its collection when creation completes, and dropped if the user cancels. */
export function useCollectionFlow(rows: MvpRequirement[], setRows: typeof setRequirements) {
  const [collectionFor, setCollectionFor] = useState<MvpRequirement | null>(null);
  const [assessForId, setAssessForId] = useState<string | null>(null);
  const [addForId, setAddForId] = useState<string | null>(null);
  const [updateForId, setUpdateForId] = useState<string | null>(null);
  useEffect(() => { rows.forEach(ensureBasis); }, [rows]);

    const openCollection = (req: MvpRequirement) => {
      const url = withRealCollectionUrl(req).collection?.url;
      if (url) window.open(url, '_blank', 'noopener');
      else toast.info('This collection has no LiquidSpace link in the demo.');
    };

    const capLabel = (cap: string) => {
      const n = parseInt(cap, 10);
      if (!Number.isFinite(n) || n <= 0) return 'Headcount not provided';
      const [lo, hi] = capacityBand(n);
      return `For ${lo}-${hi} people`;
    };
    /** All creation paths end here: the Collection is associated with the requirement. */
    const applyCollection = (req: MvpRequirement, o: CollectionOutcome) => {
      const dispDate = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      const collection = {
        name: o.name, url: o.url, totalSpaces: o.spaces,
        location: req.details.location || req.city ? `In ${req.details.location || req.city}` : 'Location not provided', locationSpaces: o.locationSpaces,
        budgetLabel: req.budget == null ? 'Budget not provided' : `Within ${money(req.budget)}/mo`, budgetSpaces: o.budgetSpaces,
        peopleLabel: capLabel(req.details.capacity), peopleSpaces: o.peopleSpaces,
        saved: o.saved, shortlisted: o.shortlisted, updated: dispDate,
      };
      const how = o.method === 'agent' ? `created by the Collection Agent`
        : o.method === 'manual' ? 'created in LiquidSpace by Sales' : 'linked by Sales';
      const stamp = Date.now();
      const events: MvpRequirement['details']['events'] = o.method === 'agent'
        ? [
            { id: `e-${stamp}-c`, type: 'collection', title: 'Collection Created', description: `${o.name} collection ${how} for ${req.name} requirement.`, date: dispDate, actor: 'sourcing.agent@ai.liquidspace.com' },
            { id: `e-${stamp}-a`, type: 'collection', title: 'Collection Assessed', description: o.assessment?.summary ?? `${o.name} was assessed against the requirement.`, date: dispDate, actor: 'assessment.agent@ai.liquidspace.com' },
          ]
        : [{ id: `e-${stamp}-l`, type: 'collection', title: o.method === 'manual' ? 'Collection Created' : 'Collection Linked', description: `${o.name} collection ${how} for ${req.name} requirement.`, date: dispDate, actor: CURRENT_USER_EMAIL }];
      const assessNote = o.assessment ? [o.assessment.summary, ...o.assessment.gaps.map((g) => `• ${g}`)].join('\n') : '';
      const createNote = o.method === 'agent'
        ? (o.spaces === 0 ? `I created an empty “${o.name}” Collection because no suitable LiquidSpace inventory was found.\n${o.url}` : `I created “${o.name}” with ${o.spaces} space${o.spaces === 1 ? '' : 's'} from LiquidSpace inventory.\n${o.url}`)
        : (o.method === 'manual'
          ? `Collection “${o.name}” created in LiquidSpace by Sales and linked to this requirement. Spaces are added in LiquidSpace.\n${o.url}`
          : `Existing LiquidSpace Collection “${o.name}” linked by Sales.\n${o.url}`);
          setRows((rs) => (rs.some((r) => r.id === req.id) ? rs : [req, ...rs]).map((r) => r.id !== req.id ? r : {
        ...r,
        collection,
        lastUpdated: new Date().toISOString().slice(0, 10),
        agentTasks: r.agentTasks + (o.method === 'agent' ? 2 : 0),
        details: {
          ...r.details,
          events: [...r.details.events, ...events],
          tasks: r.details.tasks.map((t) => {
            if (t.stage === 'Evaluation' && t.name === 'Create Collection') return { ...t, status: 'Completed' as const, assignee: o.method === 'agent' ? 'Market Sourcing Agent' : t.assignee, output: createNote };
            if (o.method === 'agent' && t.stage === 'Evaluation' && t.name === 'Assess Collection') return { ...t, status: 'Completed' as const, assignee: 'Collection Assessment Agent', output: assessNote };
            return t;
          }),
        },
      }));
      toast.success(o.method === 'agent' ? `“${o.name}” created and assessed.` : o.method === 'manual' ? `“${o.name}” created in LiquidSpace.` : `“${o.name}” linked.`);
    };

    /** An assessment run is logged on the requirement's timeline (the first run, or one after something changed). */
    const logAssessment = (req: MvpRequirement, text: string) => {
      const dispDate = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      setRows((rs) => rs.map((r) => (r.id !== req.id ? r : {
        ...r,
        details: { ...r.details, events: [...r.details.events, { id: `e-${Date.now()}-as`, type: 'collection', title: 'Collection Assessed', description: text, date: dispDate, actor: 'assessment.agent@ai.liquidspace.com' }] },
      })));
    };

    /** Update collection: search again with the current requirement, record it, and show the result. */
    const updateCollection = (req: MvpRequirement) => {
      const p = applyUpdate(req);
      setUpdateForId(null);
      if (!p) return;
      const a = assessReq(req);
      const today = new Date();
      const dispDate = today.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      setRows((rs) => rs.map((r) => (r.id !== req.id || !r.collection ? r : {
        ...r,
        collection: { ...r.collection, totalSpaces: a?.total ?? r.collection.totalSpaces, locationSpaces: a?.inArea ?? r.collection.locationSpaces, budgetSpaces: a?.withinBudget ?? r.collection.budgetSpaces, peopleSpaces: a?.forPeople ?? r.collection.peopleSpaces, updated: dispDate },
        lastUpdated: today.toISOString().slice(0, 10),
        details: { ...r.details, events: [...r.details.events, { id: `e-${Date.now()}-up`, type: 'collection', title: 'Collection Updated', description: `Searched again with the current requirement: ${p.add} added, ${p.remove} removed.`, date: dispDate, actor: 'sourcing.agent@ai.liquidspace.com' }] },
      })));
      toast.success(`Collection updated: ${p.add} added, ${p.remove} removed.`);
      setAssessForId(req.id);
    };

    /** A space added by hand: the collection grows by one, and the timeline says so. */
    const logAdded = (req: MvpRequirement, sp: { title: string }, text: string) => {
      const dispDate = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      setRows((rs) => rs.map((r) => (r.id !== req.id || !r.collection ? r : {
        ...r,
        collection: { ...r.collection, totalSpaces: r.collection.totalSpaces + 1 },
        details: { ...r.details, events: [...r.details.events, { id: `e-${Date.now()}-sp`, type: 'collection', title: 'Spaces Added', description: text, date: dispDate, actor: CURRENT_USER_EMAIL }] },
      })));
      toast.success(`Space added · ${sp.title} → ${req.collection?.name ?? 'collection'}`);
    };


  /** Asks first (both pages call this from a menu), then offers Undo. The collection itself stays in LiquidSpace. */
  const removeCollection = async (req: MvpRequirement) => {
    const was = req.collection;
    if (!was) return;
    const ok = await confirmAction({
      title: `Remove ${was.name} from ${req.name}?`,
      body: 'The requirement loses its link to this collection and its assessment. The collection stays in LiquidSpace.',
      confirmLabel: 'Remove collection',
    });
    if (!ok) return;
    setRows((rs) => rs.map((r) => (r.id === req.id ? { ...r, collection: null } : r)));
    toast.success(`Collection removed from ${req.name}`, {
      action: { label: 'Undo', onClick: () => setRows((rs) => rs.map((r) => (r.id === req.id && !r.collection ? { ...r, collection: was } : r))) },
    });
  };

  const modals = (
    <>
        <CreateCollectionModal
          requirement={collectionFor}
          onClose={() => setCollectionFor(null)}
          onComplete={applyCollection}
        />
        <UpdateCollectionModal
          requirement={rows.find((r) => r.id === updateForId) ?? null}
          onClose={() => { holdPillHover(); setUpdateForId(null); }}
          onConfirm={updateCollection}
        />
        <AddSpaceModal
          requirement={rows.find((r) => r.id === addForId) ?? null}
          onClose={() => { holdPillHover(); setAddForId(null); }}
          onAdded={logAdded}
          addSpace={addSpace}
        />
        <AssessCollectionModal
          requirement={rows.find((r) => r.id === assessForId) ?? null}
          onClose={() => { holdPillHover(); setAssessForId(null); }}
          onAssessed={logAssessment}
          onUpdate={(r) => { setAssessForId(null); setUpdateForId(r.id); }}
          onGroupChange={(r, text) => {
            const dispDate = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
            setRows((rs) => rs.map((x) => (x.id !== r.id || !x.collection ? x : {
              ...x,
              collection: { ...x.collection, shortlisted: shortlistCount(r) },
              details: { ...x.details, events: [...x.details.events, { id: `e-${Date.now()}-gr`, type: 'collection', title: 'Shortlist Updated', description: text, date: dispDate, actor: CURRENT_USER_EMAIL }] },
            })));
          }}
        />
    </>
  );

  return {
    create: (r: MvpRequirement) => setCollectionFor(r),
    view: openCollection,
    assess: (r: MvpRequirement) => setAssessForId(r.id),
    add: (r: MvpRequirement) => setAddForId(r.id),
    update: (r: MvpRequirement) => setUpdateForId(r.id),
    remove: removeCollection,
    modals,
  };
}
