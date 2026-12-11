import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogHeader, DialogBody, DialogFooter } from './ui/dialog';
import { Bot, ExternalLink, ChevronLeft, Loader2, Check, AlertCircle } from 'lucide-react';
import {
  criteriaFor, sourceCollection, resolveCollectionUrl, newCollectionUrl, realCollectionFor, capacityBand,
} from './data/collectionAgent';
import type { MvpRequirement } from './data/mvpRequirements';
import '../styles/tm-v5.css';

export type CollectionMethod = 'existing' | 'agent' | 'manual';

export interface CollectionOutcome {
  method: CollectionMethod;
  name: string;
  url: string;
  spaces: number;
  saved: number;
  shortlisted: number;
  locationSpaces: number;
  budgetSpaces: number;
  peopleSpaces: number;
  assessment?: { summary: string; gaps: string[] };
}

interface Props {
  requirement: MvpRequirement | null;
  onClose: () => void;
  onComplete: (req: MvpRequirement, outcome: CollectionOutcome) => void;
}

type View = 'main' | 'existing';
type Stage = 'setup' | 'working' | 'done';

export function CreateCollectionModal({ requirement, onClose, onComplete }: Props) {
  const [view, setView] = useState<View>('main');
  const [stage, setStage] = useState<Stage>('setup');
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [name, setName] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<CollectionOutcome | null>(null);

  const open = requirement !== null;
  useEffect(() => {
    if (!requirement) return;
    setView('main'); setStage('setup'); setUrl(''); setError(''); setName(null); setOutcome(null);
  }, [requirement?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!requirement) return <Dialog open={false}><DialogContent className="hidden" /></Dialog>;

  const criteria = criteriaFor(requirement);
  const city = criteria.location.split(',')[0];
  const realC = realCollectionFor(criteria.location);
  const shownName = name ?? `${requirement.name} Collection`;
  const finalName = realC ? realC.name : shownName.trim();
  const canCreate = !!finalName && criteria.location !== '';

  const linkByUrl = () => {
    const r = resolveCollectionUrl(url);
    if ('error' in r) { setError(r.error); return; }
    onComplete(requirement, {
      method: 'existing', name: r.name, url: r.url, spaces: r.spaces, saved: r.saved, shortlisted: r.shortlisted,
      locationSpaces: 0, budgetSpaces: 0, peopleSpaces: 0,
    });
    onClose();
  };

  /** One step, as in production: create the collection, populate it, assess it, link it. */
  const create = () => {
    if (!canCreate) return;
    setStage('working');
    setTimeout(() => {
      const r = sourceCollection(criteria, finalName);
      const collectionUrl = realC ? realC.url : newCollectionUrl(finalName);
      let o: CollectionOutcome;
      if (!r) {
        o = {
          method: 'agent', name: finalName, url: collectionUrl, spaces: 0, saved: 0, shortlisted: 0,
          locationSpaces: 0, budgetSpaces: 0, peopleSpaces: 0,
          assessment: { summary: `No suitable LiquidSpace inventory was found in ${city}, so “${finalName}” was created empty.`, gaps: [`Overall: No suitable inventory was found in ${city}. Add spaces in LiquidSpace or link another Collection.`] },
        };
      } else {
        const band = criteria.capacity != null ? capacityBand(criteria.capacity) : null;
        const people = band ? r.spaces.filter((v) => v.desks >= band[0] && v.desks <= band[1]).length : 0;
        o = {
          method: 'agent', name: finalName, url: collectionUrl, spaces: r.found, saved: r.found, shortlisted: 0,
          locationSpaces: r.inMarket, budgetSpaces: r.withinBudget, peopleSpaces: people,
          assessment: { summary: r.summary, gaps: r.gaps.map((g) => `${g.label}: ${g.text}`) },
        };
      }
      setOutcome(o);
      onComplete(requirement, o);
      setStage('done');
    }, 1400);
  };

  const sub = `For ${requirement.name}${requirement.company ? ` · ${requirement.company}` : ''}`;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o && stage !== 'working') onClose(); }}>
      <DialogContent size="sm" className="p-0">
        {view === 'existing' && (
          <>
            <DialogHeader>
              <DialogTitle>Link a collection</DialogTitle>
              <DialogDescription>{sub}</DialogDescription>
            </DialogHeader>
            <DialogBody>
              <div className="tm-field">
                <label htmlFor="tm-link-col">Collection link</label>
                <input id="tm-link-col" className="ls-input" value={url} autoFocus placeholder="https://liquidspace.com/collections/…"
                  aria-invalid={error ? true : undefined} aria-describedby={error ? 'tm-link-col-err' : 'tm-link-col-hint'}
                  onChange={(e) => { setUrl(e.target.value); setError(''); }}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); linkByUrl(); } }} />
                {error
                  ? <span id="tm-link-col-err" className="tm-error" role="alert"><AlertCircle aria-hidden="true" />{error}</span>
                  : <span id="tm-link-col-hint" className="tm-hint">Paste the link to a collection in LiquidSpace. Its contents aren't changed.</span>}
              </div>
            </DialogBody>
            <DialogFooter>
              <span className="ls-dlg__aside">
                <button type="button" className="tm-linkbtn" onClick={() => { setView('main'); setError(''); }}><ChevronLeft aria-hidden="true" />Back</button>
              </span>
              <button type="button" className="ls-btn ls-btn--secondary" onClick={onClose}>Cancel</button>
              <button type="button" className="ls-btn ls-btn--primary" onClick={linkByUrl}>Link collection</button>
            </DialogFooter>
          </>
        )}

        {view === 'main' && stage !== 'done' && (
          <>
            <DialogHeader>
              <DialogTitle>New collection</DialogTitle>
              <DialogDescription>{sub}</DialogDescription>
            </DialogHeader>
            <DialogBody style={{ display: 'grid', gap: 16 }}>
              <div className="tm-field">
                <label htmlFor="tm-new-col">Collection name</label>
                <input id="tm-new-col" className="ls-input" value={realC ? realC.name : shownName} disabled={!!realC || stage === 'working'}
                  aria-invalid={!finalName ? true : undefined}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); create(); } }} />
                {!finalName && <span className="tm-error" role="alert"><AlertCircle aria-hidden="true" />Give the collection a name.</span>}
              </div>
              <div className="tm-agent">
                <span className="tm-agent__icon" aria-hidden="true"><Bot /></span>
                <span style={{ flex: '1 1 260px' }}><b style={{ color: 'var(--ls-text-heading)', fontWeight: 600 }}>The Create Collection Agent</b> searches LiquidSpace for spaces that match this requirement's location, headcount and space type, and builds the collection for you. You can add or remove spaces at any time.</span>
              </div>
              {!criteria.location && (
                <div className="ls-alert ls-alert--warning"><span>This requirement needs a location first. Add one in its details, or link an existing collection.</span></div>
              )}
            </DialogBody>
            <DialogFooter>
              <span className="ls-dlg__aside">
                <button type="button" className="tm-linkbtn" onClick={() => setView('existing')} disabled={stage === 'working'}>Link an existing collection</button>
              </span>
              <button type="button" className="ls-btn ls-btn--secondary" onClick={onClose} disabled={stage === 'working'}>Cancel</button>
              <button type="button" className="ls-btn ls-btn--primary" onClick={create} disabled={!canCreate || stage === 'working'}>
                {stage === 'working' && <Loader2 className="animate-spin" aria-hidden="true" />}{stage === 'working' ? 'Creating…' : 'Create collection'}
              </button>
            </DialogFooter>
          </>
        )}

        {view === 'main' && stage === 'done' && outcome && (
          <>
            <DialogBody style={{ display: 'grid', justifyItems: 'center', gap: 10, textAlign: 'center', padding: '32px 24px 24px' }}>
              <span className="ls-confirm__icon" style={{ background: 'var(--ls-status-success-tint)', color: 'var(--ls-status-success-text)' }} aria-hidden="true"><Check /></span>
              <DialogTitle>{outcome.spaces > 0 ? 'Collection populated' : 'Collection created'}</DialogTitle>
              <DialogDescription style={{ fontSize: 14 }}>
                {outcome.spaces > 0
                  ? <>“{outcome.name}” now has {outcome.spaces} space{outcome.spaces === 1 ? '' : 's'} for {requirement.name}.</>
                  : <>“{outcome.name}” was created, but no suitable spaces were found in {city}. You can add spaces in LiquidSpace.</>}
              </DialogDescription>
            </DialogBody>
            <DialogFooter>
              <button type="button" className="ls-btn ls-btn--secondary" onClick={onClose}>Close</button>
              <a href={outcome.url} target="_blank" rel="noreferrer" onClick={onClose} className="ls-btn ls-btn--primary" style={{ textDecoration: 'none' }}>
                View collection <ExternalLink aria-hidden="true" />
              </a>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
