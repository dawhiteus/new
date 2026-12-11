import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogHeader, DialogBody, DialogFooter } from './ui/dialog';
import { Bot, AlertCircle } from 'lucide-react';
import { findListing, type AssessSpace } from './data/assessmentData';
import { assess, hasSpace } from './data/assessmentAgent';
import type { MvpRequirement } from './data/mvpRequirements';
import '../styles/tm-v5.css';

interface Props {
  requirement: MvpRequirement | null;
  onClose: () => void;
  /** Called after the space is added, with a plain line for the timeline. */
  onAdded: (req: MvpRequirement, space: AssessSpace, text: string) => void;
  addSpace: (req: MvpRequirement, space: AssessSpace) => void;
}

export function AddSpaceModal({ requirement, onClose, onAdded, addSpace }: Props) {
  const [url, setUrl] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { setUrl(''); setMsg(''); setBusy(false); }, [requirement?.id]);

  const a = requirement ? assess(requirement) : null;
  if (!requirement || !requirement.collection || !a) return <Dialog open={false}><DialogContent className="hidden" /></Dialog>;
  const col = requirement.collection;
  const ready = a.state === 'ok';

  const finish = (sp: AssessSpace) => {
    addSpace(requirement, sp);
    const pending = sp.detailsPending ? ' I have no listing record for it yet, so its location, seats and price are Unknown.' : '';
    onAdded(requirement, sp, `Added “${sp.title}” (${sp.venue}, ${sp.visibility === 'Private' ? 'private' : 'public'}) to ${col.name}.${pending}`);
    onClose();
  };
  const addLink = async () => {
    if (busy) return;
    if (!url.trim()) { setMsg('Paste a listing link first.'); return; }
    setBusy(true); setMsg('');
    try {
      const hit = await findListing(url);
      if (!hit) { setMsg("That isn't a LiquidSpace listing link. Copy the link from a space's page on liquidspace.com."); return; }
      if (hasSpace(requirement, hit.space)) { setMsg('That space is already in this collection.'); return; }
      finish(hit.space);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent size="md" className="p-0">
        <DialogHeader>
          <DialogTitle>Add space</DialogTitle>
          <DialogDescription>{requirement.name} · {col.name}</DialogDescription>
        </DialogHeader>
        <DialogBody style={{ display: 'grid', gap: 16 }}>
          <div className="tm-agent">
            <span className="tm-agent__icon" aria-hidden="true"><Bot /></span>
            <span className="tm-agent__name">Collection Assessment Agent</span>
            <span>checks the space against this requirement once it's added.</span>
          </div>

          {!ready && <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55 }}>This requirement has no location I can find, so spaces can't be added here yet.</p>}

          {ready && (
            <div className="tm-field">
              <label htmlFor="tm-add-space-url">Listing link</label>
              <input id="tm-add-space-url" className="ls-input" autoFocus placeholder="https://liquidspace.com/us/…" value={url}
                aria-invalid={msg ? true : undefined} aria-describedby={msg ? 'tm-add-space-err' : undefined}
                onChange={(e) => { setUrl(e.target.value); setMsg(''); }}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void addLink(); } }} />
              {msg
                ? <span id="tm-add-space-err" className="tm-error" role="alert"><AlertCircle aria-hidden="true" />{msg}</span>
                : <span className="tm-hint">Copy the link from a space's page on liquidspace.com.</span>}
            </div>
          )}
        </DialogBody>
        <DialogFooter>
          <button type="button" className="ls-btn ls-btn--secondary" onClick={onClose}>Cancel</button>
          {ready && <button type="button" className="ls-btn ls-btn--primary" onClick={addLink} disabled={busy}>{busy ? 'Checking…' : 'Add space'}</button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
