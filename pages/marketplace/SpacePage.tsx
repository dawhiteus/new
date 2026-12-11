// Full listing page: the same content as the side sheet, with the booking panel beside it.
import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { BookingPanel, ListingContent, useRoomSwitch } from '../../marketplace/Listing';
import { priceLabel, spaceById, venueOf } from '../../marketplace/data';
import { useStore } from '../../marketplace/store';

export default function SpacePage() {
  const { id } = useParams();
  const { openCheckout, slot, openTour } = useStore();
  const onRoom = useRoomSwitch(false);
  const space = id ? spaceById(id) : undefined;
  if (!space) {
    return (
      <div className="mk-page">
        <div className="ls-empty mk-empty">
          <p className="ls-label">This space is no longer listed</p>
          <Link className="ls-btn ls-btn--secondary" to="/marketplace/search">Back to search</Link>
        </div>
      </div>
    );
  }
  const venue = venueOf(space);
  return (
    <div className="mk-page mk-spacepage">
      <nav className="ls-crumbs" aria-label="Breadcrumb">
        <Link to="/marketplace/search">Search & Browse</Link><ChevronRight aria-hidden="true" style={{ width: 14, height: 14 }} />
        <span>{venue.city}</span><ChevronRight aria-hidden="true" style={{ width: 14, height: 14 }} />
        <span>{venue.hood}</span><ChevronRight aria-hidden="true" style={{ width: 14, height: 14 }} />
        <Link to={`/marketplace/search/venue/${venue.id}`}>{venue.name}</Link><ChevronRight aria-hidden="true" style={{ width: 14, height: 14 }} />
        <span aria-current="page">{space.name}</span>
      </nav>
      <header className="mk-spacehead">
        <h1 className="ls-page-title">{space.name} <span className="mk-title-at">at <Link to={`/marketplace/search/venue/${venue.id}`}>{venue.name}</Link></span></h1>
        <p className="mk-pagehead__sub">{venue.address} · {venue.kind}</p>
      </header>
      <div className="mk-two mk-spacepage__body">
        <div key={space.id}><ListingContent space={space} /></div>
        <aside className="mk-sticky"><BookingPanel key={space.id} space={space} onRoom={onRoom} /></aside>
      </div>
      <div className="mk-phonebook">
        <span><b>{priceLabel(space)}</b></span>
        {space.unit === 'month' && <button type="button" className="ls-btn ls-btn--secondary" onClick={() => openTour(space.id)}>Tour</button>}
        <button type="button" className="ls-btn ls-btn--primary" onClick={() => openCheckout(space.id, { date: slot.date, from: slot.from, to: slot.to, people: slot.people })}>{space.unit === 'month' ? 'Request' : space.instant ? 'Book' : 'Request to book'}</button>
      </div>
    </div>
  );
}
