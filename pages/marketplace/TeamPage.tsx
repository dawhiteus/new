// Team Connect: see where colleagues work on a map, follow their activity, and plan a day
// to focus, cowork or collaborate, then book the space in one step.
import React, { useMemo, useRef, useState } from 'react';
import { CalendarDays, ChevronDown, ChevronUp, Search, Heart, Maximize2, Minimize2, Star, Target, Users, UsersRound, X, Zap } from 'lucide-react';
import { MapView } from '../../marketplace/MapView';
import { Menu, Photo, ratingText, useToast } from '../../marketplace/ui';
import { DATES, isClosed, PEOPLE, PHOTO_BY_INITIALS, SPACES, priceLabel, rangeLabel, spaceById, venueOf, type Space } from '../../marketplace/data';
import { useStore, type Search as SearchState } from '../../marketplace/store';
import { findTime } from '../../marketplace/availability';
import { useNavigate } from 'react-router-dom';

// Where people worked and will work. Dates are 2026; today is Thu, Dec 10.
interface Entry { personId: string; date: string; spaceId: string; from: number; to: number; following: boolean; mine?: boolean }
const FEED: Entry[] = [
  { personId: 'p5', date: '2026-12-16', spaceId: 'at-pass', from: 8, to: 16, following: false },
  { personId: 'p4', date: '2026-12-15', spaceId: 'lk-pass', from: 9, to: 15, following: true },
  { personId: 'p6', date: '2026-12-15', spaceId: 'fd-m4', from: 13, to: 15, following: true },
  { personId: 'me', date: '2026-12-15', spaceId: 'fd-m4', from: 13, to: 15, following: false, mine: true },
  { personId: 'p3', date: '2026-12-14', spaceId: 'at-pass', from: 9, to: 17, following: false },
  { personId: 'p1', date: '2026-12-11', spaceId: 'hl-pass', from: 9, to: 17, following: true },
  { personId: 'p2', date: '2026-12-11', spaceId: 'hl-pass', from: 10, to: 16, following: true },
  { personId: 'p6', date: '2026-12-09', spaceId: 'fd-m4', from: 10, to: 12, following: true },
  { personId: 'p1', date: '2026-12-08', spaceId: 'ng-m8', from: 13, to: 17, following: true },
  { personId: 'p2', date: '2026-12-08', spaceId: 'hl-pass', from: 9, to: 17, following: true },
  { personId: 'p4', date: '2026-12-07', spaceId: 'ss-pass', from: 9, to: 17, following: true },
  { personId: 'p5', date: '2026-12-04', spaceId: 'at-pass', from: 9, to: 13, following: false },
];
const TODAY = '2026-12-10';
const ME = { id: 'me', name: 'You', initials: 'AR', team: 'Product design' };
const person = (id: string) => (id === 'me' ? ME : PEOPLE.find(p => p.id === id)!);

const RANGES = [
  { id: 'two', label: 'Dec 7 to Dec 18', from: '2026-12-07', to: '2026-12-18' },
  { id: 'next', label: 'Next 7 days', from: '2026-12-10', to: '2026-12-17' },
  { id: 'last', label: 'Last 7 days', from: '2026-12-03', to: '2026-12-10' },
] as const;

// Feed headings: Today, Tomorrow, else "Monday, Dec 14".
const dayHead = (iso: string) => {
  if (iso === TODAY) return 'Today';
  if (iso === '2026-12-11') return 'Tomorrow';
  return new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
};
const firstName = (n: string) => n.split(' ')[0];
const nameList = (ns: string[]) => ns.length <= 1 ? ns.join('') : `${ns.slice(0, -1).join(', ')} and ${ns[ns.length - 1]}`;
const shortDay = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
const passLabel = (s: Space) => ({ desk: 'Day pass', meeting: 'Meeting room', office: 'Office', event: 'Event space' }[s.type]);

type Mode = 'focus' | 'cowork' | 'collaborate';
const MODES: { id: Mode; title: string; text: string; icon: React.ReactNode }[] = [
  { id: 'focus', title: 'Focus', text: 'Find a space to concentrate and get things done.', icon: <Target /> },
  { id: 'cowork', title: 'Cowork', text: 'Work with others from your team in the same place.', icon: <UsersRound /> },
  { id: 'collaborate', title: 'Collaborate', text: 'Private rooms for one-to-ones, workshops and team meetings.', icon: <Users /> },
];

export default function TeamPage() {
  const { openCheckout, openListing, toggleSaved, isSaved, search } = useStore();
  const navigate = useNavigate();
  const toast = useToast();
  const [range, setRange] = useState<(typeof RANGES)[number]>(RANGES[0]);
  const [feed, setFeed] = useState<'all' | 'following' | 'mine'>('all');
  const [mode, setMode] = useState<Mode | null>(null);
  const [day, setDay] = useState(DATES[0].value);
  const [hover, setHover] = useState<string | null>(null);
  const [venueFocus, setVenueFocus] = useState<string | null>(null);
  const [full, setFull] = useState(false);
  const [visible, setVisible] = useState(true);
  const [planOpen, setPlanOpen] = useState(true);
  const [showEarlier, setShowEarlier] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  const inRange = FEED.filter(e => e.date >= range.from && e.date <= range.to && (visible || !e.mine));
  const shown = inRange.filter(e => feed === 'all' || (feed === 'following' ? e.following : e.mine))
    .filter(e => !venueFocus || spaceById(e.spaceId)!.venueId === venueFocus)
    .sort((a, b) => a.date.localeCompare(b.date) || a.from - b.from);
  // Coming up runs forward from today; earlier days sit in a closed section, newest first.
  const upcoming = Array.from(new Set(shown.filter(e => e.date >= TODAY).map(e => e.date)));
  const earlier = Array.from(new Set(shown.filter(e => e.date < TODAY).map(e => e.date))).reverse();
  // Everyone at the same venue on the same day becomes one row: "Priya and Tom are working at…".
  const groupsOn = (d: string) => {
    const m = new Map<string, Entry[]>();
    shown.filter(e => e.date === d).forEach(e => { const v = spaceById(e.spaceId)!.venueId; m.set(v, [...(m.get(v) ?? []), e]); });
    return Array.from(m.values());
  };

  // One face pin per venue, with everyone who is there in the range.
  const venuePeople = useMemo(() => {
    const m = new Map<string, string[]>();
    inRange.forEach(e => { const v = spaceById(e.spaceId)!.venueId; const l = m.get(v) ?? []; if (!l.includes(e.personId)) l.push(e.personId); m.set(v, l); });
    return m;
  }, [range, visible]);

  const whoThere = (s: Space) => FEED.filter(e => e.date === day && !e.mine && spaceById(e.spaceId)!.venueId === s.venueId).map(e => person(e.personId));
  // Quick search: a short list for the activity, in the team's city, free on the day picked.
  // Anything more is a hand-off to Search & Browse with the same city, day and space type.
  const PLAN_CITY = 'San Francisco';
  const SHORTLIST = 6;
  const planMatches = useMemo(() => {
    if (!mode) return [];
    const onDay: SearchState = { ...search, where: PLAN_CITY, date: day, mode: 'hourly', flex: false };
    const fits = (s: Space) => s.unit !== 'month' && venueOf(s).city === PLAN_CITY && !isClosed(s.venueId) && findTime(s, onDay).fit.state !== 'none';
    const byRating = (a: Space, b: Space) => b.rating - a.rating;
    if (mode === 'cowork') {
      const venues = new Set(FEED.filter(e => e.date === day && !e.mine).map(e => spaceById(e.spaceId)!.venueId));
      const desks = SPACES.filter(s => s.type === 'desk' && fits(s)).sort(byRating);
      return [...desks.filter(s => venues.has(s.venueId)), ...desks.filter(s => !venues.has(s.venueId))];
    }
    if (mode === 'focus') return SPACES.filter(s => (s.type === 'desk' || s.type === 'office') && fits(s)).sort(byRating);
    return SPACES.filter(s => s.type === 'meeting' && s.capacity >= 4 && fits(s)).sort(byRating);
  }, [mode, day, search]);
  const planSpaces = planMatches.slice(0, SHORTLIST);
  const teamThere = mode === 'cowork' && planSpaces.some(s => whoThere(s).length > 0);
  // The hand-off: Search & Browse opens on the same city, day and space type.
  const searchAll = () => {
    const type = mode === 'collaborate' ? 'meeting' : 'desk';
    const q = new URLSearchParams({ where: PLAN_CITY, type, date: day, ...(mode === 'collaborate' ? { people: '4' } : {}) });
    navigate(`/marketplace/search?${q}`);
  };
  const planNoun = mode === 'collaborate' ? 'meeting rooms' : mode === 'focus' ? 'desks and offices' : 'desks';

  const workHere = (e: Entry) => {
    const s = spaceById(e.spaceId)!;
    const date = e.date > TODAY && DATES.some(d => d.value === e.date) ? e.date : DATES[0].value;
    openCheckout(s.id, { date, from: e.from, to: e.to });
  };
  const pickVenue = (vid: string) => {
    setVenueFocus(v => (v === vid ? null : vid));
    listRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  function renderDay(d: string) {
    return (
      <section key={d} className="mk-tc__day">
        <h2 className="mk-tc__date">{dayHead(d)}</h2>
        <ul>
          {groupsOn(d).map(g => {
            const s = spaceById(g[0].spaceId)!; const v = venueOf(s);
            const future = d >= TODAY;
            const withMe = g.some(e => e.mine);
            const others = g.filter(e => !e.mine);
            const names = [...others.map(e => g.length > 1 ? firstName(person(e.personId).name) : person(e.personId).name), ...(withMe ? [g.length > 1 ? 'you' : 'You'] : [])];
            const plural = g.length > 1 || (withMe && g.length === 1);
            const verb = future ? (plural ? 'are working at' : 'is working at') : 'worked at';
            const from = Math.min(...g.map(e => e.from)), to = Math.max(...g.map(e => e.to));
            const types = Array.from(new Set(g.map(e => passLabel(spaceById(e.spaceId)!))));
            return (
              <li key={v.id} className="mk-act" onMouseEnter={() => setHover(s.id)} onMouseLeave={() => setHover(null)}>
                <span className={`mk-act__avs${g.length > 1 ? ' is-many' : ''}`} aria-hidden="true">
                  {g.slice(0, 3).map(e => <span key={e.personId} className={`ls-avatar mk-act__av mk-avatar-photo${e.mine ? ' is-me' : ''}`}><img src={PHOTO_BY_INITIALS[person(e.personId).initials]} alt="" /></span>)}
                </span>
                <div className="mk-act__body">
                  <p className="mk-act__name">{nameList(names)} <span className="mk-act__verb">{verb}</span></p>
                  <button type="button" className="mk-textbtn mk-act__venue" onClick={() => openListing(s.id)}>{v.name}</button>
                  <p className="ls-meta mk-act__when">{v.hood} · {types.join(', ')} · {rangeLabel(from, to)}</p>
                  {!withMe && (
                    <button type="button" className="ls-btn ls-btn--ghost ls-btn--sm mk-act__cta" onClick={() => workHere({ ...others[0], from, to })}>
                      {others.length > 1 && future ? 'Join them' : 'Work here'}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    );
  }

  return (
    <div className={`mk-tc${full ? ' is-full' : ''}`}>
      <section className="mk-tc__map" aria-label="Where your team works">
        <MapView
          spaces={mode ? planSpaces : []}
          activeId={hover}
          onHover={setHover}
          onSelect={openListing}
          padBottom={window.innerWidth < 768 ? 0 : mode ? 380 : planOpen ? 200 : 40}
          fitTo={Array.from(venuePeople.keys()).map(vid => venueOf(SPACES.find(s => s.venueId === vid)!))}
          overlay={(pos) => Array.from(venuePeople.entries()).map(([vid, ids]) => {
            const v = venueOf(SPACES.find(s => s.venueId === vid)!);
            const p = pos(v);
            const names = ids.map(id => person(id).name).join(', ');
            return (
              <button key={vid} type="button" className={`mk-face${venueFocus === vid ? ' is-active' : ''}${mode ? ' is-quiet' : ''}`} style={p}
                aria-pressed={venueFocus === vid} aria-label={`${names} at ${v.name}`} title={`${names} · ${v.name}`} onClick={() => pickVenue(vid)}>
                {ids.slice(0, 3).map(id => <span key={id} className={`mk-face__a${id === 'me' ? ' is-me' : ''}`}><img src={PHOTO_BY_INITIALS[person(id).initials]} alt="" /></span>)}
                {ids.length > 3 && <span className="mk-face__more">+{ids.length - 3}</span>}
              </button>
            );
          })}
        />
        <div className="mk-tc__tools">
          <button type="button" className="mk-tc__tool" aria-label={full ? 'Exit full screen' : 'Full screen map'} onClick={() => setFull(f => !f)}>{full ? <Minimize2 /> : <Maximize2 />}</button>
          <Menu label="Date range" triggerClass="mk-tc__range" align="start"
            trigger={<><CalendarDays aria-hidden="true" /> {range.label} <ChevronDown aria-hidden="true" /></>}
            items={RANGES.map(r => ({ label: r.label, checked: r.id === range.id, onSelect: () => setRange(r) }))} />
          {venueFocus && (
            <button type="button" className="ls-chip mk-tc__clear" aria-pressed="true" onClick={() => setVenueFocus(null)}>
              {venueOf(SPACES.find(s => s.venueId === venueFocus)!).name} <X aria-hidden="true" />
            </button>
          )}
        </div>

        {!mode && !planOpen ? (
          <button type="button" className="mk-plan__pill" onClick={() => setPlanOpen(true)} aria-expanded="false">
            <CalendarDays aria-hidden="true" /> Plan an activity <ChevronUp aria-hidden="true" />
          </button>
        ) : (
        <div className={`mk-plan${mode ? ' is-open' : ''}`}>
          {!mode ? (<>
            <div className="mk-plan__head">
              <h2 className="mk-plan__title">Plan an activity</h2>
              <button type="button" className="ls-btn ls-btn--ghost ls-btn--sm mk-hide-sm" aria-expanded="true" onClick={() => setPlanOpen(false)}>Hide <ChevronDown aria-hidden="true" /></button>
            </div>
            <div className="mk-plan__modes">
              {MODES.map(m => (
                <button key={m.id} type="button" className="mk-plan__mode" onClick={() => setMode(m.id)}>
                  <span className="mk-plan__icon" aria-hidden="true">{m.icon}</span>
                  <span><b>{m.title}</b><span>{m.text}</span></span>
                </button>
              ))}
            </div>
          </>) : (<>
            <div className="mk-plan__head">
              <h2 className="mk-plan__title">
                {MODES.find(m => m.id === mode)!.title} on{' '}
                <label className="mk-sr" htmlFor="plan-day">Day</label>
                <select id="plan-day" className="mk-plan__day" value={day} onChange={e => setDay(e.target.value)}>
                  {DATES.map(d => <option key={d.value} value={d.value}>{shortDay(d.value)}</option>)}
                </select>{' '}in San Francisco
              </h2>
              <div className="mk-plan__headbtns">
                <button type="button" className="ls-btn ls-btn--ghost ls-btn--sm" onClick={searchAll}><Search aria-hidden="true" /> Search all {planNoun}</button>
                <button type="button" className="ls-btn ls-btn--secondary ls-btn--sm" onClick={() => setMode(null)}>Back</button>
              </div>
            </div>
            {planSpaces.length < 3 ? (
              <div className="mk-plan__none">
                <p>{planSpaces.length === 0
                  ? `Nothing free ${mode === 'cowork' ? 'near your team ' : ''}on ${shortDay(day)}.`
                  : `Only ${planSpaces.length} free on ${shortDay(day)}.`} Search shows everything in {PLAN_CITY}, with other times and days.</p>
                <button type="button" className="ls-btn ls-btn--primary ls-btn--sm" onClick={searchAll}><Search aria-hidden="true" /> Search all {planNoun}</button>
              </div>
            ) : (
            <ul className="mk-plan__row">
              {planSpaces.map(s => {
                const v = venueOf(s); const there = mode === 'cowork' ? whoThere(s) : [];
                const on = isSaved(s.id);
                return (
                  <li key={s.id} className={`mk-pcard${hover === s.id ? ' is-active' : ''}`} onMouseEnter={() => setHover(s.id)} onMouseLeave={() => setHover(null)}>
                    <div className="mk-pcard__img">
                      <Photo src={s.photos[0]} label={`${s.name} at ${v.name}`} />
                      {s.instant && <span className="mk-pcard__badge" title="Instant book"><Zap aria-label="Instant book" /></span>}
                      <button type="button" className={`mk-heart${on ? ' is-on' : ''}`} aria-pressed={on} aria-label={on ? 'Remove from Saved' : 'Save'}
                        onClick={() => { toggleSaved(s.id); toast({ tone: 'success', text: on ? 'Removed from Saved' : 'Saved' }); }}><Heart fill={on ? 'currentColor' : 'none'} /></button>
                    </div>
                    <div className="mk-pcard__body">
                      <p className="mk-pcard__top"><b>{priceLabel(s)}</b><span className="mk-pcard__rate"><Star aria-hidden="true" /> {ratingText(s.rating)}</span></p>
                      <p className="ls-meta">{s.type === 'desk' ? 'Desk' : s.name}</p>
                      <button type="button" className="mk-textbtn mk-pcard__venue" onClick={() => openListing(s.id)}>{v.name}</button>
                      <p className={`ls-meta mk-pcard__addr${there.length ? ' is-team' : ''}`}>{there.length ? `${there.map(p => p.name.split(' ')[0]).join(' and ')} ${there.length > 1 ? 'are' : 'is'} here` : v.address}</p>
                      <button type="button" className="ls-btn ls-btn--primary ls-btn--sm" onClick={() => openCheckout(s.id, { date: day })}>Work here</button>
                    </div>
                  </li>
                );
              })}
              {planMatches.length > planSpaces.length && (
                <li className="mk-pcard mk-pcard--more">
                  <button type="button" className="mk-pcard__morebtn" onClick={searchAll}>
                    <Search aria-hidden="true" />
                    <b>See all {planNoun}</b>
                    <span>in {PLAN_CITY} on {shortDay(day)}, with filters, the map and other times</span>
                  </button>
                </li>
              )}
            </ul>
            )}
            {teamThere && <p className="ls-meta mk-plan__hint">Spaces where your team is working that day come first.</p>}
          </>)}
        </div>
        )}
      </section>

      <aside className="mk-tc__feed" aria-label="Activity">
        <div className="mk-tc__feedhead">
          <h1 className="mk-h2">Activity</h1>
          <Menu label="Filter activity" triggerClass="ls-btn ls-btn--ghost ls-btn--sm" align="end"
            trigger={<>{feed === 'all' ? 'All activity' : feed === 'following' ? 'People I follow' : 'Just me'} <ChevronDown /></>}
            items={[
              { label: 'All activity', checked: feed === 'all', onSelect: () => setFeed('all') },
              { label: 'People I follow', checked: feed === 'following', onSelect: () => setFeed('following') },
              { label: 'Just me', checked: feed === 'mine', onSelect: () => setFeed('mine') },
            ]} />
        </div>
        <div className="mk-tc__list" ref={listRef}>
          {upcoming.length === 0 && earlier.length === 0 && (
            <div className="ls-empty"><p className="ls-small">No activity in this range.</p></div>
          )}
          {upcoming.length === 0 && earlier.length > 0 && <p className="ls-small mk-tc__none">Nobody has booked anything coming up in this range.</p>}
          {upcoming.map(d => renderDay(d))}
          {earlier.length > 0 && (
            <section className="mk-tc__earlier">
              <button type="button" className="mk-tc__earlierbtn" aria-expanded={showEarlier} onClick={() => setShowEarlier(o => !o)}>
                Earlier <span className="ls-meta">{earlier.length} {earlier.length === 1 ? 'day' : 'days'}</span>
                <ChevronDown aria-hidden="true" className={showEarlier ? 'is-up' : ''} />
              </button>
              {showEarlier && earlier.map(d => renderDay(d))}
            </section>
          )}
        </div>
        <label className="mk-switch mk-tc__me">
          <input type="checkbox" className="ls-toggle" checked={visible} onChange={e => { setVisible(e.target.checked); toast({ tone: 'info', text: e.target.checked ? 'Your team can see where you work' : 'You are hidden from Team' }); }} />
          <span>Show me to my team<small>Only bookings you choose to share</small></span>
        </label>
      </aside>
    </div>
  );
}
