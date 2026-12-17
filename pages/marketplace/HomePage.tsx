// Member home on white: greeting with a slim budget meter, the search bar, the next booking as one row,
// four spaces to explore (map on request), and the team's week as a row of cards.
import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Clock, Map as MapIcon, MapPin, Users } from 'lucide-react';
import { SearchBar } from '../../marketplace/SearchBar';
import { ResultCard } from '../../marketplace/parts';
import { Avatar, Dialog, Photo } from '../../marketplace/ui';
import { MapView } from '../../marketplace/MapView';
import { COMPANY, DATES, MEMBER, PEOPLE, SPACES, TEAM_WEEK, money, rangeLabel, spaceById, venueOf, type Space } from '../../marketplace/data';
import { useStore } from '../../marketplace/store';

const NEAR = ['hl-pass', 'at-m6', 'fd-m4', 'lk-pass'];
type Explore = 'nearby' | 'recent' | 'favorites';
/** One space per venue, so the row shows places rather than four rooms in one building. */
const perVenue = (l: Space[], n: number) => { const seen = new Set<string>(); return l.filter(s => !seen.has(s.venueId) && seen.add(s.venueId)).slice(0, n); };

export default function HomePage() {
  const { bookings, spent, budget, left, openListing, openCheckout, collections } = useStore();
  const [tab, setTab] = useState<Explore>('nearby');
  const [bigMap, setBigMap] = useState(false);
  const lists = useMemo<Record<Explore, Space[]>>(() => {
    const anchor = venueOf(spaceById(NEAR[0])!);
    const d = (s: Space) => { const v = venueOf(s); return ((v.lat ?? 0) - (anchor.lat ?? 0)) ** 2 + ((v.lng ?? 0) - (anchor.lng ?? 0)) ** 2; };
    const nearby = perVenue([...NEAR.map(id => spaceById(id)!), ...SPACES.filter(s => venueOf(s).city === anchor.city && s.unit !== 'month').sort((a, b) => d(a) - d(b))], 6);
    const recent = perVenue(bookings.slice().sort((a, b) => b.date.localeCompare(a.date)).map(b => spaceById(b.spaceId)!).filter(Boolean), 6);
    const favorites = (collections.find(c => c.id === 'c-saved')?.spaceIds ?? []).map(id => spaceById(id)!).filter(Boolean).slice(0, 6);
    return { nearby, recent, favorites };
  }, [bookings, collections]);
  const shown = lists[tab];
  const allLink = tab === 'favorites' ? '/marketplace/collections' : tab === 'recent' ? '/marketplace/reservations' : '/marketplace/search?where=Mid%20Market';
  const next = bookings
    .filter(b => (b.status === 'Confirmed' || b.status === 'Requested') && b.date >= '2026-12-10')
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  const nextSpace = next ? spaceById(next.spaceId) : undefined;
  const pct = Math.min(100, (spent / budget) * 100);

  return (
    <div className="mk-page mk-home">
      <header className="mk-homehead">
        <div>
          <h1 className="ls-page-title">Good morning, {MEMBER.first}</h1>
          <p className="mk-pagehead__sub">Thursday, Dec 10 · Find somewhere to work or meet, paid for by {COMPANY.name}.</p>
        </div>
        {/* Budget as a slim meter, not a card: the figure, the bar, one line. */}
        <div className="mk-budgetmini" title={`${money(spent)} used in December. Bookings over budget go to ${COMPANY.approver} for approval.`}>
          <p className="mk-budgetmini__fig"><b>{money(left)}</b> left of {money(budget)} this month</p>
          <div className="ls-meter" role="meter" aria-label="Budget used" aria-valuemin={0} aria-valuemax={budget} aria-valuenow={spent}><i style={{ width: `${pct}%` }} /></div>
          <p className="ls-meta">Resets Jan 1 · over budget goes to {COMPANY.approver}</p>
        </div>
      </header>

      <section className="mk-homesearch is-open" aria-label="Find a space">
        <SearchBar goTo="/marketplace/search" />
        <div className="mk-quicktypes">
          <Link className="ls-chip" to="/marketplace/search?type=desk">Day passes</Link>
          <Link className="ls-chip" to="/marketplace/search?type=meeting">Meeting rooms</Link>
          <Link className="ls-chip" to="/marketplace/search?type=event">Team days</Link>
          <Link className="ls-chip" to="/marketplace/search?where=Mid%20Market">Near the office</Link>
        </div>
      </section>

      <section className="mk-homesec" aria-labelledby="next-h">
        <div className="mk-sechead"><h2 className="mk-h2" id="next-h">Your next booking</h2><Link to="/marketplace/reservations">All reservations <ArrowRight aria-hidden="true" /></Link></div>
        {next && nextSpace ? (
          <div className="mk-next mk-next--open">
            <Photo src={nextSpace.photos[0]} className="mk-next__img" />
            <div className="mk-next__body">
              <p className="mk-next__when"><Calendar aria-hidden="true" /> {next.dateLabel} · {rangeLabel(next.from, next.to)}</p>
              <p className="mk-next__name">{nextSpace.name} at {venueOf(nextSpace).name}</p>
              <p className="mk-meta-line"><MapPin aria-hidden="true" /> {venueOf(nextSpace).address}</p>
            </div>
            <div className="mk-next__actions">
              <span className={`ls-status ${next.status === 'Confirmed' ? 'ls-status--success' : 'ls-status--warning'}`}>{next.status}</span>
              <button type="button" className="ls-btn ls-btn--secondary ls-btn--sm" onClick={() => openListing(nextSpace.id)}>Details</button>
              <Link className="ls-btn ls-btn--ghost ls-btn--sm" to="/marketplace/messages">Message host</Link>
            </div>
          </div>
        ) : (
          <div className="ls-empty" style={{ padding: 24 }}>
            <p className="ls-small">Nothing booked yet.</p>
            <Link className="ls-btn ls-btn--secondary ls-btn--sm" to="/marketplace/search">Find a space</Link>
          </div>
        )}
      </section>

      <section className="mk-homesec" aria-labelledby="near-h">
        <div className="mk-sechead">
          <h2 className="mk-h2" id="near-h">Explore locations</h2>
          <div className="mk-sechead__end">
            <button type="button" className="ls-btn ls-btn--secondary ls-btn--sm" onClick={() => setBigMap(true)} disabled={!shown.length} aria-label="Show map"><MapIcon aria-hidden="true" /> <span className="mk-hide-phone">Show map</span></button>
            <Link to={allLink}>View all <ArrowRight aria-hidden="true" /></Link>
          </div>
        </div>
        <div className="ls-tabs mk-exploretabs" role="tablist" aria-label="Explore">
          {([['nearby', 'Nearby'], ['recent', 'Recent'], ['favorites', 'Favorites']] as const).map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l} ({lists[k].length})</button>
          ))}
        </div>
        <div role="tabpanel">
          {shown.length ? (
            <div className="mk-grid mk-homecards">
              {shown.slice(0, 4).map(sp => <ResultCard key={sp.id} space={sp} />)}
            </div>
          ) : (
            <div className="ls-empty mk-explore__empty">
              <p className="ls-small">{tab === 'favorites' ? 'Save spaces with the heart and they appear here.' : 'Spaces you book appear here.'}</p>
              <Link className="ls-btn ls-btn--secondary ls-btn--sm" to="/marketplace/search">Find a space</Link>
            </div>
          )}
        </div>
        <Dialog open={bigMap} onClose={() => setBigMap(false)} size="lg" title="Map" sub={`${shown.length} ${tab === 'nearby' ? 'spaces near the office' : tab === 'recent' ? 'places you have booked' : 'saved spaces'}`} className="mk-mapdlg">
          {bigMap && <div className="mk-mapdlg__map"><MapView spaces={shown} onSelect={id => { setBigMap(false); openListing(id); }} /></div>}
        </Dialog>
      </section>

      <section className="mk-homesec" aria-labelledby="team-h">
        <div className="mk-sechead"><h2 className="mk-h2" id="team-h">Your team this week</h2><Link to="/marketplace/team">Team Connect <ArrowRight aria-hidden="true" /></Link></div>
        {/* One card per person and day, in a row you can scroll sideways. */}
        <ul className="mk-teamcards">
          {TEAM_WEEK.map(t => {
            const p = PEOPLE.find(x => x.id === t.personId)!;
            const s = spaceById(t.spaceId)!;
            return (
              <li key={t.personId + t.day} className="mk-teamcard">
                <p className="mk-teamcard__day">{t.day}</p>
                <span className="mk-teamcard__who"><Avatar initials={p.initials} size={44} /><span><b>{p.name}</b><span className="ls-meta mk-block">{p.team}</span></span></span>
                <p className="mk-meta-line"><MapPin aria-hidden="true" /> <span className="mk-ellipsis">{venueOf(s).name}</span></p>
                <p className="mk-meta-line"><Clock aria-hidden="true" /> {rangeLabel(t.from, t.to)}</p>
                <button type="button" className="ls-btn ls-btn--secondary ls-btn--sm mk-teamcard__join" onClick={() => openCheckout(s.id, { from: t.from, to: t.to, date: DATES.find(d => d.label === t.day)?.value })}>
                  <Users aria-hidden="true" /> Join {p.name.split(' ')[0]}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
