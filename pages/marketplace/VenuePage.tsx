// Venue page: everything about one building and every space in it, hourly and monthly.
import { Reviews } from '../../marketplace/Reviews';
import { VenueCalendar } from '../../marketplace/VenueCalendar';
import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BadgeCheck, CalendarDays, ChevronRight, Clock, MapPin, MessageSquare, Share2 } from 'lucide-react';
import { PhotoGrid } from '../../marketplace/Gallery';
import { VenueTimeline } from '../../marketplace/Listing';
import { MapView } from '../../marketplace/MapView';
import { ResultCard } from '../../marketplace/parts';
import { whenLabel } from '../../marketplace/availability';
import { TYPE_LABEL, money, spacesAt, venueById, venuePhotos, type SpaceType } from '../../marketplace/data';
import { useStore } from '../../marketplace/store';
import { Rating, useToast } from '../../marketplace/ui';

export default function VenuePage() {
  const { id } = useParams();
  const { search, openListing, openTour } = useStore();
  const toast = useToast();
  const venue = id ? venueById(id) : undefined;
  const spaces = venue ? spacesAt(venue.id) : [];
  const hourly = spaces.filter(s => s.unit !== 'month').sort((a, b) => a.capacity - b.capacity);
  const monthly = spaces.filter(s => s.unit === 'month').sort((a, b) => a.capacity - b.capacity);
  const [tab, setTab] = useState<'hourly' | 'monthly'>(search.mode === 'monthly' && monthly.length ? 'monthly' : hourly.length ? 'hourly' : 'monthly');
  const [more, setMore] = useState(false);
  const [cal, setCal] = useState(false);

  if (!venue) {
    return (
      <div className="mk-page">
        <div className="ls-empty mk-empty">
          <p className="ls-label">This venue is no longer listed</p>
          <Link className="ls-btn ls-btn--secondary" to="/marketplace/search">Back to search</Link>
        </div>
      </div>
    );
  }

  const rooms = hourly.filter(s => s.unit === 'hour');
  const list = tab === 'hourly' ? hourly : monthly;
  const from = (l: typeof spaces, unit: string) => { const p = l.filter(s => s.price > 0).map(s => s.price); return p.length ? `From ${money(Math.min(...p))} / ${unit}` : null; };
  const types = Array.from(new Set(spaces.map(s => s.type))) as SpaceType[];
  const long = venue.about.length > 320;

  return (
    <div className="mk-page mk-venuepage">
      <nav className="ls-crumbs" aria-label="Breadcrumb">
        <Link to="/marketplace/search">Search & Browse</Link><ChevronRight aria-hidden="true" style={{ width: 14, height: 14 }} />
        <span>{venue.city}</span><ChevronRight aria-hidden="true" style={{ width: 14, height: 14 }} />
        <span>{venue.hood}</span><ChevronRight aria-hidden="true" style={{ width: 14, height: 14 }} />
        <span aria-current="page">{venue.name}</span>
      </nav>

      <header className="mk-venuehead">
        <div>
          <h1 className="ls-page-title">{venue.name}</h1>
          <p className="mk-pagehead__sub">{venue.address} · {venue.kind}</p>
          <div className="mk-listing__facts">
            <Rating value={venue.rating} count={venue.reviews} />
            <span>{spaces.length} {spaces.length === 1 ? 'space' : 'spaces'}</span>
            {venue.pro && <span className="ls-badge ls-badge--stage"><BadgeCheck aria-hidden="true" style={{ width: 12, height: 12 }} /> PRO</span>}
          </div>
        </div>
        <div className="mk-listing__actions">
          <button type="button" className="ls-btn ls-btn--secondary ls-btn--sm" onClick={() => toast({ tone: 'success', text: 'Link copied' })}><Share2 /> Share</button>
          <Link className="ls-btn ls-btn--ghost ls-btn--sm" to="/marketplace/messages"><MessageSquare /> Message host</Link>
        </div>
      </header>

      <PhotoGrid photos={venuePhotos(venue.id)} title={venue.name} className="mk-venuegallery" />

      <div className="mk-two">
        <div>
          <section className="mk-section" id="spaces">
            <div className="mk-venue__spacehead">
              <h2 className="mk-h2">Choose a space</h2>
              {hourly.length > 0 && <button type="button" className="ls-btn ls-btn--ghost ls-btn--sm" onClick={() => setCal(true)}><CalendarDays /> View calendar</button>}
              {hourly.length > 0 && monthly.length > 0 && (
                <div className="ls-segmented" role="group" aria-label="Booking">
                  <button type="button" aria-pressed={tab === 'hourly'} onClick={() => setTab('hourly')}>Hourly and daily ({hourly.length})</button>
                  <button type="button" aria-pressed={tab === 'monthly'} onClick={() => setTab('monthly')}>Monthly ({monthly.length})</button>
                </div>
              )}
            </div>
            {tab === 'hourly' && rooms.length > 1 && (
              <>
                <h3 className="mk-h3">Rooms at your time</h3>
                <VenueTimeline space={rooms[0]} onRoom={openListing} anyRoom />
              </>
            )}
            <p className="ls-meta mk-venue__when">{tab === 'monthly' ? 'Monthly desks and offices. The host confirms the start date and term.' : `Free times for ${whenLabel({ ...search, mode: 'hourly' })}.`}</p>
            <div className="mk-grid">
              {list.map(s => <ResultCard key={s.id} space={s} />)}
            </div>
          </section>

          <section className="mk-section">
            <h3 className="mk-h3">About {venue.name}</h3>
            <p className={`mk-prose${long && !more ? ' is-clamped' : ''}`}>{venue.about}</p>
            {long && <button type="button" className="mk-linkbtn" aria-expanded={more} onClick={() => setMore(m => !m)}>{more ? 'Show less' : 'Read more'}</button>}
          </section>

          {venue.amenities.length > 0 && <section className="mk-section">
            <h3 className="mk-h3">What is included</h3>
            <ul className="mk-amenities">{venue.amenities.map(a => <li key={a}>{a}</li>)}</ul>
          </section>}

          <section className="mk-section">
            <h3 className="mk-h3">Space types</h3>
            <ul className="mk-amenities">{types.map(t => <li key={t}>{TYPE_LABEL[t]}</li>)}</ul>
          </section>

          <section className="mk-section">
            <h3 className="mk-h3">Location</h3>
            <p className="mk-meta-line"><MapPin aria-hidden="true" /> {venue.address} · {venue.hood}, {venue.city}</p>
            <div className="mk-minimap"><MapView spaces={spaces.slice(0, 1)} activeId={spaces[0]?.id} focus static /></div>
          </section>

          <section className="mk-section">
            <h3 className="mk-h3">Reviews</h3>
            <Reviews venue={venue} />
          </section>
        </div>

        <VenueCalendar open={cal} onClose={() => setCal(false)} spaces={hourly} venueName={venue.name} />
        <aside className="mk-sticky">
          <div className="mk-panel mk-venueside">
            {from(rooms, 'hour') && <p className="mk-venueside__price"><b>{from(rooms, 'hour')}</b></p>}
            {from(hourly.filter(s => s.unit === 'day'), 'day') && <p className="mk-venueside__price"><b>{from(hourly.filter(s => s.unit === 'day'), 'day')}</b> <span className="ls-meta">day pass</span></p>}
            {from(monthly, 'month') && <p className="mk-venueside__price"><b>{from(monthly, 'month')}</b> <span className="ls-meta">on a term</span></p>}
            <p className="mk-meta-line"><Clock aria-hidden="true" /> {venue.hours}</p>
            <button type="button" className="ls-btn ls-btn--primary mk-venueside__go" onClick={() => document.getElementById('spaces')?.scrollIntoView({ behavior: 'smooth' })}>See {spaces.length} {spaces.length === 1 ? 'space' : 'spaces'}</button>
            {monthly.length > 0 && <button type="button" className="ls-btn ls-btn--secondary mk-venueside__go" onClick={() => openTour(monthly[0].id)}>Schedule a tour</button>}
            <div className="mk-host">
              <span className="ls-avatar">{venue.host.name.split(' ').map(p => p[0]).join('').slice(0, 2)}</span>
              <div><p className="ls-label" style={{ margin: 0 }}>{venue.host.name}</p><p className="ls-meta" style={{ margin: 0 }}>{venue.host.role} · {venue.host.replies}</p></div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
