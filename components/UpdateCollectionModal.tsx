import React from 'react';
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogHeader, DialogBody, DialogFooter } from './ui/dialog';
import { Bot } from 'lucide-react';
import { previewUpdate, requirementChanges } from './data/assessmentAgent';
import type { MvpRequirement } from './data/mvpRequirements';
import '../styles/tm-v5.css';

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

interface Props {
  requirement: MvpRequirement | null;
  onClose: () => void;
  onConfirm: (req: MvpRequirement) => void;
}

export function UpdateCollectionModal({ requirement, onClose, onConfirm }: Props) {
  if (!requirement || !requirement.collection) return <Dialog open={false}><DialogContent className="hidden" /></Dialog>;
  const col = requirement.collection;
  const changes = requirementChanges(requirement);
  const p = previewUpdate(requirement);

  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="p-0 max-w-[560px]">
        <DialogHeader>
          <DialogTitle>Update collection</DialogTitle>
          <DialogDescription>{requirement.name} · {col.name}</DialogDescription>
        </DialogHeader>
        <DialogBody style={{ display: 'grid', gap: 16 }}>
          <div className="tm-agent">
            <span className="tm-agent__icon" aria-hidden="true"><Bot /></span>
            <span className="tm-agent__name">Collection Assessment Agent</span>
          </div>
          {changes.length > 0 && (
            <div className="ls-alert ls-alert--warning">
              <span>The requirement has changed since this collection was built: {changes.join('; ')}.</span>
            </div>
          )}
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: 'var(--ls-text-body)' }}>
            {!p
              ? "I can't search for spaces until the requirement has a location I can find."
              : `I'll search again with the current requirement and replace the recommendations: ${plural(p.keepRecs.length, 'space')} meet every criterion, ${p.add} would be added and ${p.remove} removed.`}
            {p && p.curated.length > 0 ? ` The ${plural(p.curated.length, 'space')} in your shortlist and favourites stay as they are.` : ''}
          </p>
        </DialogBody>
        <DialogFooter>
          <button type="button" className="ls-btn ls-btn--secondary" onClick={onClose}>Cancel</button>
          <button type="button" className="ls-btn ls-btn--primary" disabled={!p} onClick={() => onConfirm(requirement)}>Update collection</button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
