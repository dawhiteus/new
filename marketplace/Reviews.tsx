// Written reviews from LiquidSpace members (Pulse), for a listing or a whole venue.
import React, { useState } from 'react';
import { Star } from 'lucide-react';
import { longDate, reviewsOf, spaceById, type Venue } from './data';
import { Rating } from './ui';

function Stars({ n }: { n: number }) {
  return (
    <span className="mk-review__stars" role="img" aria-label={`${n} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map(i => <Star key={i} aria-hidden="true" className={i <= n ? 'is-on' : ''} />)}
    </span>
  );
}

/** Reviews of a venue. With `spaceId`, reviews of that space come first. */
export function Reviews({ venue, spaceId }: { venue: Venue; spaceId?: string }) {
  const [all, setAll] = useState(false);
  const list = reviewsOf(venue.id).slice().sort((a, b) =>
    (Number(b.spaceId === spaceId) - Number(a.spaceId === spaceId)) || b.date.localeCompare(a.date));
  if (!venue.reviews) return <p className="ls-meta" style={{ margin: 0 }}>No reviews yet. Members can rate a space after they book.</p>;
  const shown = all ? list : list.slice(0, 2);
  return (
    <div className="mk-reviews">
      <p className="mk-reviews__sum">
        <Rating value={venue.rating} compact />
        <span>{venue.reviews} {venue.reviews === 1 ? 'review' : 'reviews'} from LiquidSpace members</span>
      </p>
      {list.length > 0 && (
        <ul className="mk-reviews__list">
          {shown.map((r, i) => {
            const sp = r.spaceId ? spaceById(r.spaceId) : undefined;
            const anon = r.name === 'Anonymous';
            return (
              <li key={i} className="mk-review">
                <div className="mk-review__who">
                  <span className="ls-avatar" aria-hidden="true">{anon ? '?' : r.name[0]}</span>
                  <div>
                    <p className="ls-label" style={{ margin: 0 }}>{anon ? 'A member' : r.name}</p>
                    <p className="ls-meta" style={{ margin: 0 }}>{longDate(r.date)}{sp ? ` · ${sp.id === spaceId ? 'This space' : sp.name}` : ''}</p>
                  </div>
                </div>
                <Stars n={r.rating} />
                <p className="mk-review__text">{r.text}</p>
              </li>
            );
          })}
        </ul>
      )}
      {list.length > 2 && (
        <button type="button" className="ls-btn ls-btn--secondary ls-btn--sm" onClick={() => setAll(!all)}>
          {all ? 'Show fewer' : `Show ${list.length - 2} more`}
        </button>
      )}
      {list.length > 0 && list.length < venue.reviews && <p className="ls-meta" style={{ margin: 0 }}>Showing recent written reviews. The rating counts all {venue.reviews}.</p>}
    </div>
  );
}
