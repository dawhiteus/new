// Reservations: what is next as photo cards, then past bookings as a quiet list grouped by month, each with a row menu.
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, CalendarPlus, Clock, Eye, FileText, MapPin, MessageSquare, MoreHorizontal, Pencil, RotateCcw, Star, XCircle } from 'lucide-react';
import { PageHead } from '../../marketplace/parts';
import { Dialog, Menu, Photo, useToast } from '../../marketplace/ui';
import { hourLabel, money, rangeLabel, spaceById, venueOf, type Booking } from '../../marketplace/data';
import { useStore } from '../../marketplace/store';

const BADGE: Record<Booking['status'], string> = {
  Confirmed: 'ls-status--success', Requested: 'ls-status--warning', Completed: '', Cancelled: 'ls-status--danger', 'Did not attend': 'ls-status--warning',
};

export default function ReservationsPage() {
  const { bookings, cancelBooking, missedBooking, openListing, openCheckout, openTour } = useStore();
  const toast = useToast();
  const [tab, setTab] = useState<'upcoming' | 'past' | 'cancelled'>('upcoming');
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [rated, setRated] = useState(0);
  const [attended, setAttended] = useState<boolean | null>(null);
  const [range, setRange] = useState({ from: '', to: '' });
  const [shownPast, setShownPast] = useState(10);
  const [details, setDetails] = useState<Booking | null>(null);

  const upcoming = bookings.filter(b => (b.status === 'Confirmed' || b.status === 'Requested') && b.date >= '2026-12-10').sort((a, b) => a.date.localeCompare(b.date));
  const allPast = bookings.filter(b => b.status === 'Completed' || b.status === 'Did not attend').sort((a, b) => b.date.localeCompare(a.date));
  const past = allPast.filter(b => (!range.from || b.date >= range.from) && (!range.to || b.date <= range.to));
  const cancelled = bookings.filter(b => b.status === 'Cancelled');
  const lastPast = allPast.find(b => b.status === 'Completed');
  const toCancel = bookings.find(b => b.id === cancelId);

  const rowMenu = (b: Booking) => {
    const s = spaceById(b.spaceId)!;
    const live = b.status === 'Confirmed' || b.status === 'Requested';
    return (
      <Menu label={`Actions for ${s.name}`} trigger={<MoreHorizontal />} align="end" items={[
        { label: 'View details', icon: <Eye />, onSelect: () => setDetails(b) },
        ...(live ? [
          { label: 'Add to calendar', icon: <CalendarPlus />, onSelect: () => toast({ tone: 'success', text: 'Added to your calendar' }) },
          { label: 'Change time', icon: <Pencil />, onSelect: () => (b.kind === 'tour' ? openTour(s.id) : openCheckout(s.id, { date: b.date, from: b.from, to: b.to, people: b.people })) },
        ] : [
          { label: 'Book again', icon: <RotateCcw />, onSelect: () => openCheckout(s.id, { from: b.from, to: b.to, people: b.people }) },
          { label: 'Download receipt', icon: <FileText />, onSelect: () => toast({ tone: 'info', text: 'Receipt is ready', small: 'In the prototype nothing is downloaded' }) },
        ]),
        { label: 'Message host', icon: <MessageSquare />, onSelect: () => toast({ tone: 'info', text: 'Opens Messages with the host' }) },
        ...(live ? [{ divider: true, label: '' }, { label: b.kind === 'tour' ? 'Cancel tour' : 'Cancel booking', icon: <XCircle />, danger: true, onSelect: () => setCancelId(b.id) }] : []),
      ]} />
    );
  };

  return (
    <div className="mk-page">
      <PageHead title="Reservations" sub="Bookings paid by Northwind Labs. Free cancellation until 24 hours before."
        actions={<Link className="ls-btn ls-btn--blue" to="/marketplace/search">Find a space</Link>} />

      <div className="ls-tabs" role="tablist" aria-label="Reservations">
        {([['upcoming', `Upcoming (${upcoming.length})`], ['past', `Past (${allPast.length})`], ['cancelled', `Cancelled (${cancelled.length})`]] as const).map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      {tab === 'upcoming' && (
        upcoming.length === 0 ? (
          <div className="ls-empty mk-empty">
            <div className="ls-icon-tile"><Clock /></div>
            <p className="ls-label">Nothing booked</p>
            <p className="ls-small">Your next booking shows here.</p>
            <Link className="ls-btn ls-btn--secondary" to="/marketplace/search">Find a space</Link>
          </div>
        ) : (
          <ul className="mk-upcoming">
            {upcoming.map(b => {
              const s = spaceById(b.spaceId)!; const v = venueOf(s);
              return (
                <li key={b.id} className="mk-upc">
                  <Photo src={s.photos[0]} className="mk-upc__img" />
                  <div className="mk-upc__body">
                    <p className="mk-upc__when"><CalendarDays aria-hidden="true" /> {b.dateLabel} · {b.kind === 'tour' ? `${hourLabel(b.from)} · ${b.tourBy}` : <>{s.unit === 'hour' ? rangeLabel(b.from, b.to) : 'All day'} · {b.people} {b.people === 1 ? 'person' : 'people'}</>}</p>
                    <p className="mk-upc__name">{b.kind === 'tour' ? 'Tour of ' : ''}{s.name} at {v.name}</p>
                    <p className="mk-meta-line"><MapPin aria-hidden="true" /> {v.address}</p>
                    <div className="mk-upc__foot">
                      <span className={`ls-status ${BADGE[b.status]}`}>{b.status === 'Requested' ? (b.kind === 'tour' ? 'Waiting for the host' : 'Waiting for approval') : b.status}</span>
                      <span className="mk-upc__cost">{b.kind === 'tour' ? 'Tour' : money(b.total)}</span>
                      <span className="mk-upc__actions">
                        <button type="button" className="ls-btn ls-btn--secondary ls-btn--sm" onClick={() => openListing(s.id)}>View space</button>
                        {rowMenu(b)}
                      </span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )
      )}

      {tab === 'past' && (<>
        {lastPast && rated === 0 && attended === null && (
          <div className="mk-panel mk-rate">
            <p><b>Did you attend {spaceById(lastPast.spaceId)!.name} at {venueOf(spaceById(lastPast.spaceId)!).name}?</b><span className="ls-meta mk-block">{lastPast.dateLabel}</span></p>
            <div className="mk-rate__ask">
              <button type="button" className="ls-btn ls-btn--secondary ls-btn--sm" onClick={() => setAttended(true)}>Yes, I went</button>
              <button type="button" className="ls-btn ls-btn--ghost ls-btn--sm" onClick={() => { setAttended(false); missedBooking(lastPast.id); toast({ tone: 'success', text: 'Marked as did not attend', small: 'The host has been told. Your company may follow up.' }); }}>No, I didn't go</button>
            </div>
          </div>
        )}
        {lastPast && rated === 0 && attended === true && (
          <div className="mk-panel mk-rate">
            <p><b>How was {spaceById(lastPast.spaceId)!.name} at {venueOf(spaceById(lastPast.spaceId)!).name}?</b><span className="ls-meta mk-block">{lastPast.dateLabel}</span></p>
            <div className="mk-stars" role="radiogroup" aria-label="Rate it">
              {[1, 2, 3, 4, 5].map(n => (
                <button key={n} type="button" role="radio" aria-checked={false} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => { setRated(n); toast({ tone: 'success', text: 'Thanks for rating', small: 'Your rating helps colleagues choose' }); }}><Star /></button>
              ))}
            </div>
          </div>
        )}
        <div className="mk-datefilter" role="group" aria-label="Filter by date">
          <div className="ls-field"><label htmlFor="past-from">From</label><input id="past-from" type="date" className="ls-input" value={range.from} max={range.to || '2026-12-10'} onChange={e => setRange({ ...range, from: e.target.value })} /></div>
          <div className="ls-field"><label htmlFor="past-to">To</label><input id="past-to" type="date" className="ls-input" value={range.to} min={range.from} max="2026-12-10" onChange={e => setRange({ ...range, to: e.target.value })} /></div>
          {(range.from || range.to) && <button type="button" className="ls-btn ls-btn--ghost ls-btn--sm" onClick={() => setRange({ from: '', to: '' })}>Clear dates</button>}
          <p className="ls-meta mk-datefilter__count">{past.length} of {allPast.length}</p>
        </div>
        <BookingTable rows={past.slice(0, shownPast)} menu={rowMenu} empty={allPast.length ? 'No bookings between these dates.' : undefined} />
        {past.length > shownPast && <button type="button" className="ls-btn ls-btn--secondary mk-showmore" onClick={() => setShownPast(n => n + 10)}>Show more</button>}
      </>)}

      {tab === 'cancelled' && <BookingTable rows={cancelled} menu={rowMenu} />}

      <Dialog open={!!toCancel} onClose={() => setCancelId(null)} size="sm" title="Cancel this booking?"
        foot={<>
          <button type="button" className="ls-btn ls-btn--secondary" onClick={() => setCancelId(null)} data-autofocus>Keep it</button>
          <button type="button" className="ls-btn ls-btn--danger" onClick={() => { cancelBooking(cancelId!); setCancelId(null); toast({ tone: 'success', text: 'Booking cancelled', small: 'No charge. The host has been told.' }); }}>Cancel booking</button>
        </>}>
        {toCancel && <p className="ls-small">{spaceById(toCancel.spaceId)!.name} at {venueOf(spaceById(toCancel.spaceId)!).name}, {toCancel.dateLabel}. It is more than 24 hours away, so there is no charge.</p>}
      </Dialog>

      <Dialog open={!!details} onClose={() => setDetails(null)} title="Reservation details" sub={details ? `Booking ${details.id.toUpperCase()}` : ''}
        foot={<button type="button" className="ls-btn ls-btn--primary" onClick={() => setDetails(null)}>Close</button>}>
        {details && (() => {
          const s = spaceById(details.spaceId)!; const v = venueOf(s);
          return (
            <div className="mk-co">
              <div className="mk-co__space">
                <Photo src={s.photos[0]} className="mk-co__thumb" />
                <div><p className="mk-co__name">{s.name}</p><p className="mk-meta-line">{v.name} · {v.hood}</p></div>
              </div>
              <dl className="ls-kv mk-kv-left">
                <dt>Status</dt><dd><span className={`ls-status ${BADGE[details.status]}`}>{details.status}</span></dd>
                <dt>When</dt><dd>{details.dateLabel}, {s.unit === 'hour' ? rangeLabel(details.from, details.to) : 'all day'}</dd>
                <dt>Where</dt><dd>{v.address}</dd>
                <dt>People</dt><dd>{details.people}</dd>
                <dt>Cost</dt><dd>{money(details.total)}</dd>
                <dt>Visible to team</dt><dd>{details.visible ? 'Yes' : 'No'}</dd>
                <dt>Host</dt><dd>{v.host.name}</dd>
                <dt>Getting in</dt><dd>Show this booking at reception</dd>
              </dl>
            </div>
          );
        })()}
      </Dialog>
    </div>
  );
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthOf = (d: string) => `${MONTHS[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}`;

/** Past and cancelled bookings: one quiet row each, grouped by month. */
function BookingTable({ rows, menu, empty }: { rows: Booking[]; menu: (b: Booking) => React.ReactNode; empty?: string }) {
  if (!rows.length) return <div className="ls-empty mk-empty"><p className="ls-small">{empty ?? 'Nothing here yet.'}</p></div>;
  const groups: { month: string; rows: Booking[] }[] = [];
  rows.forEach(b => { const m = monthOf(b.date); const g = groups[groups.length - 1]; if (g && g.month === m) g.rows.push(b); else groups.push({ month: m, rows: [b] }); });
  return (
    <div className="mk-pastlist">
      {groups.map(g => (
        <section key={g.month} aria-label={g.month}>
          <h2 className="mk-pastlist__month">{g.month}</h2>
          <ul>
            {g.rows.map(b => {
              const s = spaceById(b.spaceId)!; const v = venueOf(s);
              return (
                <li key={b.id} className="mk-pastrow">
                  <Photo src={s.photos[0]} className="mk-pastrow__img" w={160} />
                  <div className="mk-pastrow__body">
                    <p className="mk-pastrow__name">{s.name} <span>at {v.name}</span></p>
                    <p className="ls-meta">{b.dateLabel} · {s.unit === 'hour' ? rangeLabel(b.from, b.to) : 'All day'}</p>
                  </div>
                  {b.status !== 'Completed' && <span className={`ls-status ${BADGE[b.status]}`}>{b.status}</span>}
                  <span className="mk-pastrow__cost">{money(b.total)}</span>
                  {menu(b)}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
