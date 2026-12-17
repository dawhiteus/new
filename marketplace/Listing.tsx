// Listing detail, shared by the side sheet on search and the full listing page.
// Place first, one booking panel, availability beside it, other spaces at the venue straight after.
import { DayStrip, VenueCalendar } from './VenueCalendar';
import { Reviews } from './Reviews';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BadgeCheck, Building2, CalendarDays, Check, CheckCircle2, Clock, DoorOpen, ExternalLink, Heart, MapPin, MessageSquare, Share2, Users, Zap } from 'lucide-react';
import { Dialog, Photo, Rating, Stepper, useToast } from './ui';
import { MapView } from './MapView';
import { PhotoGrid } from './Gallery';
import {
  amenitiesOf, dayList, galleryOf, HOOD_LINE, isClosed, isIwg, isNew, isPreferred, SPACES, TYPE_LABEL, bookingCost, dateLabel, hourLabel, money, priceLabel, rangeLabel, spaceById, venueOf,
  type Space,
} from './data';
import { useStore } from './store';
import { availableFrom, bookedOn, fitFor, spotsLeft, suggestions } from './availability';

/* ---------- When: one time format per product ---------- */

/** One-click fixes when the time asked for is taken. Picking another room moves to that room's listing. */
export function Suggestions({ space, onRoom }: { space: Space; onRoom: (id: string) => void }) {
  const { slot, setSlot } = useStore();
  const list = suggestions(space, slot.date, slot.from, slot.to, slot.people);
  return (
    <div className="mk-suggest" role="group" aria-label="Other times and rooms">
      <p className="mk-suggest__lead">{list.length ? 'Taken at that time. Try:' : 'Taken at that time, and nothing close is free. Try another day.'}</p>
      {list.map(s => (
        <button key={s.label} type="button" className="mk-suggest__btn" onClick={() => { setSlot({ date: s.date, from: s.from, to: s.to }); if (s.spaceId !== space.id) onRoom(s.spaceId); }}>
          {s.kind === 'room' ? <DoorOpen aria-hidden="true" /> : s.kind === 'day' ? <CalendarDays aria-hidden="true" /> : <Clock aria-hidden="true" />}{s.label}
        </button>
      ))}
    </div>
  );
}

const LENGTHS = [{ h: 1, label: '1 hour' }, { h: 2, label: '2 hours' }, { h: 4, label: 'Half day' }, { h: 8, label: 'Full day' }];

/** Meeting and event rooms: every room at the venue that fits the group, against the hours of the day.
 *  Your time is a band down the grid, so free rooms show at a glance. Click or drag along a row to pick a room and time. */
export function VenueTimeline({ space, onRoom, anyRoom = false, dates = true }: { space: Space; onRoom: (id: string) => void; /** Venue page: no room is current; a free hour opens that room. */ anyRoom?: boolean; /** Off where a day strip above already picks the date. */ dates?: boolean }) {
  const { slot, setSlot } = useStore();
  const rooms = useMemo(() => SPACES
    .filter(s => s.venueId === space.venueId && s.unit === 'hour' && (s.id === space.id || s.capacity >= slot.people))
    .sort((a, b) => a.capacity - b.capacity || a.name.localeCompare(b.name)), [space, slot.people]);
  const open = Math.min(...rooms.map(r => r.openFrom)), close = Math.max(...rooms.map(r => r.openTo));
  const hours = Array.from({ length: close - open }, (_, i) => open + i);
  const drag = useRef<{ room: string; at: number } | null>(null);
  useEffect(() => { const up = () => { drag.current = null; }; window.addEventListener('pointerup', up); return () => window.removeEventListener('pointerup', up); }, []);

  const booked = (r: Space) => bookedOn(r, slot.date);
  const isFree = (r: Space, h: number) => h >= r.openFrom && h < r.openTo && !booked(r).includes(h);
  // From the anchor to h, stopping at the first hour that is not free.
  const span = (r: Space, a: number, h: number): [number, number] => {
    const step = h >= a ? 1 : -1; let end = a;
    while (end !== h && isFree(r, end + step)) end += step;
    return [Math.min(a, end), Math.max(a, end) + 1];
  };
  const start = (r: Space, h: number) => {
    if (!isFree(r, h)) return;
    if (anyRoom || r.id !== space.id) onRoom(r.id);
    const len = slot.to - slot.from;
    const [a, b] = span(r, h, h + len - 1); // keep the length you had, where it fits
    setSlot({ from: a, to: b });
    drag.current = { room: r.id, at: h };
  };
  const extend = (r: Space, h: number) => {
    const d = drag.current; if (!d || d.room !== r.id) return;
    const [a, b] = span(r, d.at, h); setSlot({ from: a, to: b });
  };
  const len = slot.to - slot.from;
  const fit = fitFor(space, slot.date, slot.from, slot.to);
  const freeRooms = rooms.filter(r => fitFor(r, slot.date, slot.from, slot.to).state === 'free').length;

  return (
    <div className="mk-tl">
      <div className="mk-tl__bar">
        {dates && <div className="mk-chips mk-tl__dates" role="group" aria-label="Date">
          {dayList(slot.date).map(d => <button key={d.value} type="button" className="ls-chip" aria-pressed={slot.date === d.value} onClick={() => setSlot({ date: d.value })}>{d.label}</button>)}
        </div>}
        <div className="mk-chips" role="group" aria-label="How long">
          {LENGTHS.map(l => <button key={l.h} type="button" className="ls-chip" aria-pressed={len === l.h}
            onClick={() => { const a = Math.max(open, Math.min(slot.from, close - l.h)); setSlot({ from: a, to: Math.min(close, a + l.h) }); }}>{l.label}</button>)}
        </div>
      </div>

      <div className="mk-tl__scroll">
        <div className="mk-tl__grid" style={{ gridTemplateColumns: `var(--tl-name) repeat(${hours.length}, minmax(34px, 1fr))` }}
          role="grid" aria-label={`Rooms at ${venueOf(space).name} on ${dateLabel(slot.date)}`}>
          <div className="mk-tl__corner" role="columnheader">{freeRooms} of {rooms.length} free at your time</div>
          {hours.map(h => <div key={h} role="columnheader" className={`mk-tl__hour${h >= slot.from && h < slot.to ? ' is-band' : ''}`}>{h % 12 === 0 ? 12 : h % 12}<small>{h < 12 ? 'AM' : 'PM'}</small></div>)}
          {rooms.map(r => {
            const here = !anyRoom && r.id === space.id;
            return (
              <React.Fragment key={r.id}>
                <button type="button" role="rowheader" className={`mk-tl__room${here ? ' is-here' : ''}`} onClick={() => !here && onRoom(r.id)} aria-current={here || undefined}>
                  <b>{r.name}</b><span>Up to {r.capacity} · {money(r.price)} / hour</span>
                </button>
                {hours.map(h => {
                  const closed = h < r.openFrom || h >= r.openTo, taken = !closed && booked(r).includes(h);
                  const band = h >= slot.from && h < slot.to;
                  const cls = closed ? 'is-closed' : taken ? 'is-taken' : band && here ? 'is-sel' : band ? 'is-open' : '';
                  return (
                    <button key={h} type="button" role="gridcell" disabled={closed || taken}
                      className={`mk-tl__cell ${cls}${band ? ' is-band' : ''}`}
                      aria-label={`${r.name}, ${hourLabel(h)}, ${closed ? 'closed' : taken ? 'booked' : 'free'}`}
                      onPointerDown={(e) => { e.preventDefault(); start(r, h); }}
                      onPointerEnter={() => extend(r, h)}
                      onClick={(e) => { if (e.detail === 0) start(r, h); }} />
                  );
                })}
              </React.Fragment>
            );
          })}
        </div>
      </div>
      <div className="mk-tl__foot">
        <span className="mk-avail__key ls-meta">{!anyRoom && <><i className="k-sel" /> Your pick </>}<i className="k-open" /> Free at your time <i className="k-taken" /> Booked</span>
        <span className="ls-meta">{anyRoom ? 'Click a free hour to open that room.' : 'Drag along a row to change the time.'}</span>
      </div>
      {anyRoom ? null : fit.state === 'free'
        ? <p className="mk-tl__ok"><CheckCircle2 aria-hidden="true" /> {space.name} is free {dateLabel(slot.date)}, {rangeLabel(slot.from, slot.to)}.</p>
        : <Suggestions space={space} onRoom={onRoom} />}
    </div>
  );
}

/** Desks and day passes: a date picker with spots left, no hours to choose. */
export function DayPicker({ space }: { space: Space }) {
  const { slot, setSlot } = useStore();
  return (
    <div className="mk-days" role="group" aria-label="Date">
      {dayList(slot.date).map(d => {
        const n = spotsLeft(space, d.value);
        const many = space.type === 'desk' && space.capacity > 1;
        return (
          <button key={d.value} type="button" className="mk-day" aria-pressed={slot.date === d.value} disabled={!n} onClick={() => setSlot({ date: d.value })}>
            <b>{d.label}</b><span>{!n ? 'Full' : many ? `${n} left` : 'Free'}</span>
          </button>
        );
      })}
      <p className="ls-meta mk-days__note">Open {rangeLabel(space.openFrom, space.openTo)}. Come and go as you like.</p>
    </div>
  );
}

export const TERMS = ['Month to month', '6 months', '12 months'];

/** Offices: when it can start and for how long. */
export function OfficeTerms({ space }: { space: Space }) {
  const { search } = useStore();
  const [term, setTerm] = useState(TERMS.includes(search.term) ? search.term : TERMS[0]);
  const from = availableFrom(space);
  return (
    <div className="mk-terms">
      <p className="mk-tl__ok"><CalendarDays aria-hidden="true" /> {from === 'now' ? 'Available now' : `Available from ${from}`}</p>
      <div className="mk-chips" role="group" aria-label="Term">
        {TERMS.map(t => <button key={t} type="button" className="ls-chip" aria-pressed={term === t} onClick={() => setTerm(t)}>{t}</button>)}
      </div>
      <p className="ls-meta" style={{ margin: 0 }}>{term === TERMS[0] ? '30 days notice to leave.' : `Fixed for ${term}. Longer terms usually get a lower monthly price; the host confirms it.`}</p>
    </div>
  );
}

export function BookingPanel({ space, compact = false }: { space: Space; compact?: boolean; onRoom?: (id: string) => void }) {
  const { slot, setSlot, openCheckout, left, openTour } = useStore();
  const people = Math.min(space.capacity, slot.people);
  const hours = Array.from({ length: space.openTo - space.openFrom + 1 }, (_, i) => space.openFrom + i);
  const from = Math.max(space.openFrom, Math.min(slot.from, space.openTo - 1));
  const to = Math.min(space.openTo, Math.max(from + 1, slot.to));
  const fit = fitFor(space, slot.date, from, to);
  const monthly = space.unit === 'month';
  const blocked = isClosed(venueOf(space).id) || ((space.unit === 'hour' && (fit.state !== 'free')) || (space.unit === 'day' && fit.state === 'none'));
  const total = bookingCost(space, from, to);

  return (
    <div className={`mk-bookpanel${compact ? ' is-compact' : ''}`}>
      <p className="mk-bookpanel__price"><b>{space.price === 0 ? 'Free' : money(space.price)}</b>{space.price > 0 && <span> / {space.unit}</span>}</p>
      <div className="mk-bookpanel__fields">
        <div className="ls-field">
          <label htmlFor={`bp-date-${space.id}`}>{monthly ? 'Start date' : 'Date'}</label>
          <select id={`bp-date-${space.id}`} className="ls-select" value={slot.date} onChange={(e) => setSlot({ date: e.target.value })}>
            {dayList(slot.date).map(d => <option key={d.value} value={d.value}>{d.label}{space.unit === 'day' && !spotsLeft(space, d.value) ? ' (full)' : ''}</option>)}
          </select>
        </div>
        {space.unit === 'hour' && (
          <div className="mk-bookpanel__two">
            <div className="ls-field">
              <label htmlFor={`bp-from-${space.id}`}>Start</label>
              <select id={`bp-from-${space.id}`} className="ls-select" value={from} onChange={(e) => { const f = +e.target.value; setSlot({ from: f, to: Math.max(f + 1, Math.min(space.openTo, f + (to - from))) }); }}>
                {hours.slice(0, -1).map(h => <option key={h} value={h}>{hourLabel(h)}</option>)}
              </select>
            </div>
            <div className="ls-field">
              <label htmlFor={`bp-to-${space.id}`}>End</label>
              <select id={`bp-to-${space.id}`} className="ls-select" value={to} onChange={(e) => setSlot({ from, to: +e.target.value })}>
                {hours.filter(h => h > from).map(h => <option key={h} value={h}>{hourLabel(h)}</option>)}
              </select>
            </div>
          </div>
        )}
        {space.capacity > 1 && (
          <div className="ls-field">
            <label>People</label>
            <Stepper value={people} max={space.capacity} onChange={(n) => setSlot({ people: n })} label="People" />
          </div>
        )}
      </div>
      {space.unit === 'hour' && fit.state !== 'free' && <p className="mk-bookpanel__warn">Taken at that time. Pick one of the free times or rooms under Rooms.</p>}
      {space.unit === 'day' && fit.state === 'none' && <p className="mk-bookpanel__warn">Full on this day. Pick another date.</p>}
      <button type="button" className="ls-btn ls-btn--primary mk-full" disabled={blocked}
        onClick={() => openCheckout(space.id, { date: slot.date, from, to, people })}>
        {monthly ? 'Request this space' : space.instant ? 'Book' : 'Request to book'}
      </button>
      {monthly && <button type="button" className="ls-btn ls-btn--secondary mk-full" onClick={() => openTour(space.id)}><CalendarDays /> Schedule a tour</button>}
      <dl className="ls-kv">
        {!monthly && <><dt>When</dt><dd>{dateLabel(slot.date)}{space.unit === 'hour' ? `, ${rangeLabel(from, to)}` : ''}</dd></>}
        <dt>Total</dt><dd>{money(total)}</dd>
        {!monthly && <><dt>Budget left this month</dt><dd>{money(left)}</dd></>}
      </dl>
      <p className="ls-meta mk-bookpanel__note">{space.instant ? <><Zap aria-hidden="true" /> Booked straight away</> : <><Clock aria-hidden="true" /> Host confirms within 1 business day</>}</p>
    </div>
  );
}

/** Moving to another room keeps the time: in the sheet it swaps the listing, on the full page it changes the page. */
export function useRoomSwitch(inSheet: boolean) {
  const { openListing } = useStore();
  const navigate = useNavigate();
  return (id: string) => (inSheet ? openListing(id) : navigate(`/marketplace/search/space/${id}`));
}

/* The body of a listing. `inSheet` trims spacing and moves booking into the footer. */
export function ListingContent({ space, inSheet = false }: { space: Space; inSheet?: boolean }) {
  const { openListing, isSaved, toggleSaved, closeListing } = useStore();
  const toast = useToast();
  const venue = venueOf(space);
  const others = SPACES.filter(s => s.venueId === venue.id && s.id !== space.id);
    const saved = isSaved(space.id);
  const onRoom = useRoomSwitch(inSheet);
  const [cal, setCal] = useState(false);

  return (
    <div className={`mk-listing${inSheet ? ' is-sheet' : ''}`}>
      <PhotoGrid photos={galleryOf(space)} title={`${space.name} at ${venue.name}`} />

      <div className="mk-listing__facts">
        <Rating value={space.rating} count={space.reviews} />
        <span><Users aria-hidden="true" /> Up to {space.capacity}</span>
        <span>{TYPE_LABEL[space.type]}</span>
        {space.instant ? <span><Zap aria-hidden="true" /> Instant book</span> : <span>Request to book</span>}
        {venue.pro && <span><BadgeCheck aria-hidden="true" /> PRO venue</span>}
        {isPreferred(venue.id) && <span><Building2 aria-hidden="true" /> Preferred by Northwind Labs</span>}
        {isNew(venue.id) && <span className="ls-badge">New</span>}
        {isClosed(venue.id) && <span className="ls-status ls-status--danger">Not taking bookings</span>}
      </div>
      {HOOD_LINE[venue.hood] && venue.city === 'San Francisco' && <p className="mk-hoodline"><MapPin aria-hidden="true" /><span><b>{venue.hood}.</b> {HOOD_LINE[venue.hood]}</span></p>}

      <div className="mk-listing__actions">
        <button type="button" className="ls-btn ls-btn--secondary ls-btn--sm" aria-pressed={saved} onClick={() => { toggleSaved(space.id); toast({ tone: 'success', text: saved ? 'Removed from Saved' : 'Saved to Collections' }); }}>
          <Heart fill={saved ? 'currentColor' : 'none'} /> {saved ? 'Saved' : 'Save'}
        </button>
        <button type="button" className="ls-btn ls-btn--secondary ls-btn--sm" onClick={() => toast({ tone: 'success', text: 'Link copied' })}><Share2 /> Share</button>
        <Link className="ls-btn ls-btn--ghost ls-btn--sm" to="/marketplace/messages"><MessageSquare /> Message host</Link>
      </div>

      <section className="mk-section">
        <div className="mk-section__head">
          <h3 className="mk-h3">{space.unit === 'hour' ? `Rooms at ${venue.name}` : space.unit === 'day' ? 'Pick a day' : 'Start and term'}</h3>
          {space.unit !== 'month' && <button type="button" className="ls-btn ls-btn--ghost ls-btn--sm" onClick={() => setCal(true)}><CalendarDays /> View calendar</button>}
        </div>
        {space.unit === 'hour' && <DayStrip space={space} />}
        {space.unit === 'hour' ? <VenueTimeline space={space} onRoom={onRoom} dates={false} /> : space.unit === 'day' ? <DayPicker space={space} /> : <OfficeTerms space={space} />}
        {space.unit !== 'month' && <VenueCalendar open={cal} onClose={() => setCal(false)} spaces={SPACES.filter(s => s.venueId === venue.id)} venueName={venue.name} />}
      </section>

      <section className="mk-section">
        <h3 className="mk-h3">About this space</h3>
        <p className="mk-prose">{space.description} {venue.about}</p>
      </section>

      {amenitiesOf(space).length > 0 && (
      <section className="mk-section">
        <h3 className="mk-h3">What is included</h3>
        {!space.amenities.length && <p className="ls-meta" style={{ margin: '0 0 8px' }}>This space lists no amenities of its own. Across {venue.name}:</p>}
        <ul className="mk-amenities">
          {amenitiesOf(space).map(a => <li key={a}><Check aria-hidden="true" /> {a}</li>)}
        </ul>
      </section>
      )}

      {others.length > 0 && (
        <section className="mk-section">
          <div className="mk-venue__spacehead">
            <h3 className="mk-h3">Other spaces at {venue.name}</h3>
            <Link className="mk-linkbtn" to={`/marketplace/search/venue/${venue.id}`} onClick={closeListing}>View venue →</Link>
          </div>
          <ul className="mk-others">
            {others.map(o => (
              <li key={o.id}>
                <button type="button" onClick={() => openListing(o.id)}>
                  <Photo src={o.photos[0]} className="mk-others__img" />
                  <span className="mk-others__name">{o.name}</span>
                  <span className="mk-others__price">{priceLabel(o)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mk-section">
        <h3 className="mk-h3">Location</h3>
        <p className="mk-meta-line"><MapPin aria-hidden="true" /> {venue.address} · {venue.hood}</p>
        <div className="mk-minimap"><MapView spaces={[space]} activeId={space.id} focus static /></div>
        <p className="ls-meta">{venue.hours}.</p>
      </section>

      <section className="mk-section">
        <h3 className="mk-h3">Host</h3>
        <div className="mk-host mk-host--card">
          <span className="ls-avatar">{venue.host.name.split(' ').map(p => p[0]).join('').slice(0, 2)}</span>
          <div><p className="ls-label" style={{ margin: 0 }}>{venue.host.name}</p><p className="ls-meta" style={{ margin: 0 }}>{venue.host.role} · {venue.host.replies}</p></div>
          <Link className="ls-btn ls-btn--secondary ls-btn--sm" to="/marketplace/messages"><MessageSquare aria-hidden="true" /> Message host</Link>
        </div>
      </section>

      <section className="mk-section">
        <h3 className="mk-h3">Reviews</h3>
        <Reviews venue={venue} spaceId={space.id} />
      </section>

      <section className="mk-section">
        <h3 className="mk-h3">Cancellation</h3>
        {isIwg(venue.id)
          ? <p className="ls-small" style={{ margin: 0 }}>{venue.name} is run by IWG (Regus, Spaces, HQ), so IWG's own cancellation policy applies instead of the LiquidSpace one. You see the terms before you pay, and any charge goes to Northwind Labs.</p>
          : <p className="ls-small" style={{ margin: 0 }}>Free cancellation until 24 hours before the start. After that the full price is charged to {`Northwind Labs`}.</p>}
      </section>
    </div>
  );
}

/* Side sheet over search results. Keeps your place; opens the full page on request. */
export function ListingSheet() {
  const { listingId, closeListing, openCheckout, slot, openTour } = useStore();
  const space = listingId ? spaceById(listingId) : undefined;
  if (!space) return <Dialog open={false} onClose={closeListing} kind="sheet" title="">{null}</Dialog>;
  const venue = venueOf(space);
  const from = Math.max(space.openFrom, slot.from), to = Math.min(space.openTo, Math.max(from + 1, slot.to));
  const total = bookingCost(space, from, to);
  const fit = fitFor(space, slot.date, from, to);
  const blocked = isClosed(venueOf(space).id) || (space.unit === 'hour' ? fit.state !== 'free' : fit.state === 'none');
  return (
    <Dialog
      open={!!listingId}
      onClose={closeListing}
      kind="sheet"
      size="lg"
      title={<>{space.name} <span className="mk-title-at">at {venue.name}</span></>}
      sub={`${venue.address} · ${venue.hood}`}
      aside={<><b className="mk-sheet-price">{priceLabel(space)}</b><span className="mk-hide-sm">· {money(total)} {space.unit === 'hour' ? `for ${rangeLabel(from, to)}` : 'for your time'}</span></>}
      foot={<>
        <Link className="ls-btn ls-btn--secondary" to={`/marketplace/search/space/${space.id}`} onClick={closeListing}><ExternalLink /> Full page</Link>
        {space.unit === 'month' && <button type="button" className="ls-btn ls-btn--secondary" onClick={() => openTour(space.id)}><CalendarDays /> Schedule a tour</button>}
        <button type="button" className="ls-btn ls-btn--primary" data-autofocus disabled={blocked} title={blocked ? 'Pick a free time first' : undefined}
          onClick={() => openCheckout(space.id, { date: slot.date, from, to, people: Math.min(space.capacity, slot.people) })}>{space.unit === 'month' ? 'Request' : space.instant ? 'Book' : 'Request to book'}</button>
      </>}
    >
      <ListingContent key={space.id} space={space} inSheet />
    </Dialog>
  );
}
