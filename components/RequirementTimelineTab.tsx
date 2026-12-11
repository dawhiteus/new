import React from 'react';
import { FileText, UserPlus, Search, SquarePen, Paperclip, RefreshCw, MessageSquare, type LucideIcon } from 'lucide-react';
import type { TimelineEvent, TimelineEventType } from './data/mvpRequirements';
import '../styles/tm-v5.css';

// One quiet Ocean tile for every event; the icon says what kind it is.
const ICON: Record<TimelineEventType, LucideIcon> = {
  created: FileText,
  team: UserPlus,
  collection: Search,
  task: SquarePen,
  document: Paperclip,
  update: RefreshCw,
  note: MessageSquare,
};

/** Titles are stored in Title Case ("Task Updated"); show them in sentence case. */
const sentence = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

export function RequirementTimelineTab({ events }: { events: TimelineEvent[] }) {
  if (events.length === 0) {
    return <div className="ls-empty"><p style={{ margin: 0 }}>No activity yet.</p></div>;
  }
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <div>
        <h3 className="tm-h">Timeline</h3>
        <p className="tm-sub">Everything that has happened to this requirement, oldest first.</p>
      </div>
      <ol className="tm-tl">
        {events.map((e) => {
          const Icon = ICON[e.type] ?? FileText;
          return (
            <li key={e.id}>
              <span className="tm-tl__icon"><Icon aria-hidden="true" /></span>
              <div style={{ minWidth: 0 }}>
                <div className="tm-item__title">{sentence(e.title)}</div>
                <div className="tm-item__desc" style={{ overflowWrap: 'anywhere' }}>{e.description}</div>
              </div>
              <div className="tm-tl__when">
                <div>{e.date}</div>
                <div style={{ overflowWrap: 'anywhere' }}>{e.actor}</div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
