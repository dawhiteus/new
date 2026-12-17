import React, { useState } from 'react';
import { Building2, ChevronLeft, ChevronRight, Heart, Lock, Zap } from 'lucide-react';
import { Photo, Rating, useToast } from './ui';
import { bookingCost, isNew, isPreferred, isPrivate, likeCount, money, priceLabel, venueOf, type Space } from './data';
import { useStore } from './store';
import { findTime } from './availability';

/* Listing card: one title, one meta line, one price line. Opens the side sheet. */
export function ResultCard({ space, active, onHover, onOpen, footer }: {
  space: Space; active?: boolean; onHover?: (id: string | null) => void; onOpen?: () => void; footer?: React.ReactNode;
}) {
  const { openListing, isSaved, toggleSaved, search, setSlot } = useStore();
  const toast = useToast();
  const v = venueOf(space);
  const saved = isSaved(space.id);
  // The time this space has for the search (the day and hours it found when the search is flexible).
  const found = findTime(space, search);
  const fit = found.fit;
  // Airbnb-style: what your time costs, not only the rate.
  const total = space.unit === 'hour' && fit.state === 'free' && space.price > 0 ? bookingCost(space, found.from, found.to) : 0;
  const open = () => {
    setSlot(space.unit === 'hour' ? { date: found.date, from: found.from, to: found.to } : { date: found.date });
    if (onOpen) onOpen(); else openListing(space.id);
  };
  const photos = space.photos.slice(0, 5);
  const [pic, setPic] = useState(0);
  const step = (e: React.MouseEvent, d: number) => { e.stopPropagation(); setPic(i => (i + d + photos.length) % photos.length); };
  return (
    <article
      className={`ls-listing mk-card${active ? ' is-active' : ''}`}
      data-space={space.id}
      onMouseEnter={() => onHover?.(space.id)}
      onMouseLeave={() => onHover?.(null)}
    >
      <div className="mk-card__media">
        <Photo key={photos[pic]} src={photos[pic]} eager />
        {photos.length > 1 && <>
          <button type="button" className="mk-card__nav is-prev" aria-label="Previous photo" onClick={(e) => step(e, -1)}><ChevronLeft /></button>
          <button type="button" className="mk-card__nav is-next" aria-label="Next photo" onClick={(e) => step(e, 1)}><ChevronRight /></button>
          <span className="mk-card__dots" aria-hidden="true">{photos.map((_, i) => <i key={i} className={i === pic ? 'is-on' : ''} />)}</span>
        </>}
        {/* One badge on the photo at most; the other tags sit by the price. */}
        {(space.instant || isNew(v.id)) && (
          <span className="mk-card__badges">
            {space.instant
              ? <span className="ls-badge mk-card__badge"><Zap aria-hidden="true" style={{ width: 12, height: 12 }} /> Instant book</span>
              : <span className="ls-badge mk-card__badge">New</span>}
          </span>
        )}
        <button type="button" className={`mk-heart${saved ? ' is-on' : ''}`} aria-pressed={saved} aria-label={saved ? `Remove ${space.name} at ${v.name} from Saved` : `Save ${space.name} at ${v.name}`}
          onClick={(e) => { e.stopPropagation(); toggleSaved(space.id); toast({ tone: 'success', text: saved ? 'Removed from Saved' : 'Saved to Collections', action: saved ? undefined : { label: 'Undo', run: () => toggleSaved(space.id) } }); }}>
          <Heart fill={saved ? 'currentColor' : 'none'} />
        </button>
      </div>
      <div className="ls-listing__body mk-card__body">
        <div className="mk-card__top">
          <h3 className="ls-listing__title mk-card__title">
            <button type="button" className="mk-card__link" onClick={open}
              onFocus={() => onHover?.(space.id)} onBlur={() => onHover?.(null)}>
              {space.name}
            </button>
          </h3>
          <Rating value={space.rating} count={space.reviews} />
        </div>
        <p className="mk-card__meta">{v.name} · {v.hood}</p>
        <p className={`mk-card__fit is-${fit.state}`}><i aria-hidden="true" /><span>{fit.text}{likeCount(space) > 1 && <> · {likeCount(space)} available</>}{total > 0 && <> · <b>{money(total)} total</b></>}</span></p>
        <div className="mk-card__foot">
          <span className="mk-card__price">{priceLabel(space)}</span>
          {(isPreferred(v.id) || isPrivate(space) || (space.instant && isNew(v.id))) && (
            <span className="mk-card__tags">
              {isPreferred(v.id) && <span><Building2 aria-hidden="true" /> Preferred</span>}
              {isPrivate(space) && <span><Lock aria-hidden="true" /> Private</span>}
              {space.instant && isNew(v.id) && <span>New</span>}
            </span>
          )}
        </div>
        {footer}
      </div>
    </article>
  );
}

export function PageHead({ title, sub, actions, eyebrow }: { title: React.ReactNode; sub?: React.ReactNode; actions?: React.ReactNode; eyebrow?: string }) {
  return (
    <header className="mk-pagehead">
      <div>
        {eyebrow && <p className="ls-eyebrow">{eyebrow}</p>}
        <h1 className="ls-page-title">{title}</h1>
        {sub && <p className="mk-pagehead__sub">{sub}</p>}
      </div>
      {actions && <div className="mk-pagehead__actions">{actions}</div>}
    </header>
  );
}
