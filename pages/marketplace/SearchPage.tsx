// Search & Browse: one search bar, results and map side by side, filters in a side sheet,
// listings open in a side sheet so the results stay where they are.
import React, { startTransition, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowUpDown, ChevronDown, List, Map as MapIcon, SlidersHorizontal, X } from 'lucide-react';
import { ResultCard } from '../../marketplace/parts';
import { MapView, inArea, type Area } from '../../marketplace/MapView';
import { findTime, whenLabel } from '../../marketplace/availability';
import { SearchBar } from '../../marketplace/SearchBar';
import { SaveSearch } from '../../marketplace/SavedSearches';
import { Dialog, Menu } from '../../marketplace/ui';
import { PriceRange } from '../../marketplace/PriceRange';
import { amenitiesOf, CITIES, isClosed, isPreferred, HOODS_BY_CITY, SPACES, resolveCity, TYPE_PLURAL, bookingCost, dateLabel, rangeLabel, venueOf, type Space, type SpaceType } from '../../marketplace/data';
import { EMPTY_FILTERS, useStore, type Filters, type Search } from '../../marketplace/store';

const OFFICE = { x: 585, y: 315 };
type Sort = 'recommended' | 'price' | 'rating' | 'distance';
const SORT_LABEL: Record<Sort, string> = { recommended: 'Recommended', price: 'Price, low to high', rating: 'Rating', distance: 'Nearest the office' };

/** What the filters' price compares: the total for the time found (hourly and daily), or the monthly price. */
export const priceFor = (sp: Space, s: Search) => {
  if (sp.unit === 'month') return sp.price;
  const f = findTime(sp, s);
  return bookingCost(sp, f.from, f.to);
};

export function applyFilters(spaces: Space[], s: Search, f: Filters, left: number, area?: Area | null): Space[] {
  const q = s.where.trim().toLowerCase();
  const city = resolveCity(s.where);
  // A city name shows the whole city; anything else matches a neighbourhood, venue or street.
  const rest = city ? q.replace(city.toLowerCase(), '').replace(/[,\s]+/g, ' ').trim() : q;
  const hoodHit = city && rest ? HOODS_BY_CITY[city]?.find(h => h.toLowerCase().includes(rest)) : undefined;
  return spaces.filter(sp => {
    const v = venueOf(sp);
    if (isClosed(v.id)) return false; // not taking bookings (Pulse OpenStatus)
    // After the person moves the map, the map area is the place; otherwise the words typed are.
    if (area) { if (!inArea(v, area)) return false; }
    else if (city && v.city !== city) return false;
    if (!area && city && hoodHit && v.hood !== hoodHit) return false;
    if (!area && !city && q && !(v.hood.toLowerCase().includes(q) || v.name.toLowerCase().includes(q) || v.address.toLowerCase().includes(q))) return false;
    if ((s.mode === 'monthly') !== (sp.unit === 'month')) return false;
    if (s.type !== 'all' && sp.type !== s.type) return false;
    if (sp.capacity < s.people) return false;
    const found = findTime(sp, s);
    if (found.fit.state === 'none') return false; // only what can actually be booked
    if (f.instant && !sp.instant) return false;
    if (f.pro && !v.pro) return false;
    if (f.free && sp.price !== 0) return false;
    if (f.withinBudget && s.mode === 'hourly' && bookingCost(sp, found.from, found.to) > left) return false;
    if (f.preferred && !isPreferred(v.id)) return false;
    if (f.kinds.length && !f.kinds.includes(v.kind)) return false;
    if (f.priceMin || f.priceMax) {
      const p = sp.unit === 'month' ? sp.price : bookingCost(sp, found.from, found.to);
      if (f.priceMin && p < f.priceMin) return false;
      if (f.priceMax && p > f.priceMax) return false;
    }
    if (f.minCapacity && sp.capacity < f.minCapacity) return false;
    if (f.amenities.length && !f.amenities.every(a => amenitiesOf(sp).includes(a))) return false;
    if (f.hoods.length && !f.hoods.includes(v.hood)) return false;
    return true;
  });
}

export const filterCount = (f: Filters) =>
  [f.instant, f.withinBudget, f.pro, f.free, f.preferred, !!(f.priceMin || f.priceMax), !!f.minCapacity].filter(Boolean).length + f.amenities.length + f.hoods.length + f.kinds.length;

function sortSpaces(list: Space[], sort: Sort, fitOf: (s: Space) => string = () => 'free'): Space[] {
  const d = (s: Space) => { const v = venueOf(s); return Math.hypot(v.x - OFFICE.x, v.y - OFFICE.y); };
  const c = [...list];
  if (sort === 'price') c.sort((a, b) => a.price - b.price);
  else if (sort === 'rating') c.sort((a, b) => b.rating - a.rating);
  else if (sort === 'distance') c.sort((a, b) => d(a) - d(b));
  else c.sort((a, b) => (Number(venueOf(b).pro) - Number(venueOf(a).pro)) || (b.rating - a.rating));
  // Spaces free for the whole time asked for come before ones free for part of it.
  if (sort !== 'price') c.sort((a, b) => Number(fitOf(a) === 'partial') - Number(fitOf(b) === 'partial'));
  return c;
}

function FiltersSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { filters, setFilters, search, left } = useStore();
  const [draft, setDraft] = useState<Filters>(filters);
  useEffect(() => { if (open) setDraft(filters); }, [open]);
  const count = applyFilters(SPACES, search, draft, left).length;
  // Counts and prices come from what the other filters leave, so every option shows what picking it would give.
  const without = (patch: Partial<Filters>) => applyFilters(SPACES, search, { ...draft, ...patch }, left);
  const pricePool = useMemo(() => without({ priceMin: 0, priceMax: 0, free: false }).map(sp => priceFor(sp, search)), [open, draft.instant, draft.pro, draft.preferred, draft.withinBudget, draft.minCapacity, draft.kinds, draft.amenities, draft.hoods, search]);
  const kindPool = without({ kinds: [] });
  const kindCounts = new Map<string, number>(); kindPool.forEach(sp => { const k = venueOf(sp).kind; kindCounts.set(k, (kindCounts.get(k) ?? 0) + 1); });
  const amenPool = without({ amenities: [] });
  const amenCounts = new Map<string, number>(); amenPool.forEach(sp => amenitiesOf(sp).forEach(a => amenCounts.set(a, (amenCounts.get(a) ?? 0) + 1)));
  const amenities = Array.from(new Set([...Array.from(amenCounts.keys()), ...draft.amenities])).sort((x, y) => (amenCounts.get(y) ?? 0) - (amenCounts.get(x) ?? 0));
  const toggle = (k: 'amenities' | 'hoods' | 'kinds', v: string) =>
    setDraft(d => ({ ...d, [k]: d[k].includes(v) ? d[k].filter(x => x !== v) : [...d[k], v] }));

  return (
    <Dialog open={open} onClose={onClose} kind="sheet" title="Filters" sub={`${count} ${count === 1 ? 'space matches' : 'spaces match'}`}
      aside={<button type="button" className="ls-btn ls-btn--ghost" onClick={() => setDraft(EMPTY_FILTERS)}>Clear all</button>}
      foot={<button type="button" className="ls-btn ls-btn--primary" disabled={count === 0} onClick={() => { setFilters(draft); onClose(); }}>
        {count === 0 ? 'No spaces match' : `Show ${count} ${count === 1 ? 'space' : 'spaces'}`}
      </button>}
    >
      <div className="ls-form-section">
        <h4>Booking</h4>
        <div className="mk-checks">
          <label className="mk-switch"><input type="checkbox" className="ls-toggle" checked={draft.instant} onChange={e => setDraft({ ...draft, instant: e.target.checked })} /><span>Instant book<small>Booked straight away, no wait for the host</small></span></label>
          <label className="mk-switch"><input type="checkbox" className="ls-toggle" checked={draft.withinBudget} onChange={e => setDraft({ ...draft, withinBudget: e.target.checked })} /><span>Within my budget<small>Fits the ${left} left this month for your times</small></span></label>
          <label className="mk-switch"><input type="checkbox" className="ls-toggle" checked={draft.preferred} onChange={e => setDraft({ ...draft, preferred: e.target.checked })} /><span>Preferred by Northwind Labs<small>Venues your company has chosen for its people</small></span></label>
          <label className="mk-switch"><input type="checkbox" className="ls-toggle" checked={draft.pro} onChange={e => setDraft({ ...draft, pro: e.target.checked })} /><span>PRO venues<small>Checked by LiquidSpace for quality and service</small></span></label>
          <label className="mk-switch"><input type="checkbox" className="ls-toggle" checked={draft.free} onChange={e => setDraft({ ...draft, free: e.target.checked })} /><span>Free for members<small>Library and partner rooms at no cost</small></span></label>
        </div>
      </div>
      <div className="ls-form-section">
        <h4>{search.mode === 'monthly' ? 'Price per month' : 'Price for your time'}</h4>
        <PriceRange prices={pricePool} min={draft.priceMin} max={draft.priceMax} unit={search.mode === 'monthly' ? ' / month' : ''}
          onChange={(a, b) => setDraft(d => ({ ...d, priceMin: a, priceMax: b }))} />
      </div>
      <div className="ls-form-section">
        <h4>Size</h4>
        <div className="ls-field">
          <label htmlFor="f-cap">Room for at least</label>
          <select id="f-cap" className="ls-select" value={draft.minCapacity} onChange={e => setDraft({ ...draft, minCapacity: +e.target.value })}>
            <option value={0}>Any size</option>
            {[2, 4, 6, 10, 20].map(p => <option key={p} value={p}>{p} people</option>)}
          </select>
        </div>
      </div>
      <div className="ls-form-section">
        <h4>Environment</h4>
        <div className="mk-chipwrap">
          {Array.from(kindCounts.entries()).sort((x, y) => y[1] - x[1]).map(([k, n]) => (
            <button key={k} type="button" className="ls-chip" aria-pressed={draft.kinds.includes(k)} onClick={() => toggle('kinds', k)}>{k} <span className="mk-chipcount">{n}</span></button>
          ))}
        </div>
      </div>
      <div className="ls-form-section">
        <h4>Neighbourhood</h4>
        <div className="mk-chipwrap">
          {(HOODS_BY_CITY[resolveCity(search.where) ?? 'San Francisco'] ?? []).map(h => <button key={h} type="button" className="ls-chip" aria-pressed={draft.hoods.includes(h)} onClick={() => toggle('hoods', h)}>{h}</button>)}
        </div>
      </div>
      <div className="ls-form-section">
        <h4>Amenities</h4>
        <div className="mk-checkgrid">
          {amenities.map(a => (
            <label key={a} className="ls-check"><input type="checkbox" checked={draft.amenities.includes(a)} onChange={() => toggle('amenities', a)} /> {a} <span className="mk-chipcount">{amenCounts.get(a) ?? 0}</span></label>
          ))}
        </div>
      </div>
    </Dialog>
  );
}

export default function SearchPage() {
  const { search, setSearch, filters, setFilters, left, openListing, listingId, setSlot } = useStore();
  const [params] = useSearchParams();
  const [hover, setHover] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>('recommended');
  const [showMap, setShowMap] = useState(true);
  const [phoneView, setPhoneView] = useState<'list' | 'map'>('list');
  const [shown, setShown] = useState(10);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  // Search as I move the map: on by default, as on Airbnb. Off, a move offers "Search this area" instead.
  const [area, setArea] = useState<Area | null>(null);
  // Map moves arrive many times a second. Let the map repaint first, then update the results once it settles,
  // as a background update, so panning and zooming never wait for the list.
  const areaTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(areaTimer.current), []);
  const [pending, setPending] = useState<Area | null>(null);
  const [follow, setFollow] = useState(true);
  const [refit, setRefit] = useState(0);
  useEffect(() => { setArea(null); setPending(null); }, [search.where]);
  const showWhole = () => { setArea(null); setPending(null); setRefit(n => n + 1); };

  // Home page search hands over its fields in the URL.
  useEffect(() => {
    const t = params.get('type') as Search['type'] | null;
    const where = params.get('where');
    // Team Connect's quick search also hands over the day and group size.
    const date = params.get('date');
    const people = Number(params.get('people')) || 0;
    if (t || where || date) setSearch({
      ...(t ? { type: t } : {}), ...(t === 'meeting' || t === 'event' || date ? { mode: 'hourly' as const } : {}),
      ...(where ? { where } : {}), ...(date ? { date, flex: false } : {}), ...(people ? { people } : {}),
    });
  }, []);

  const results = useMemo(() => sortSpaces(applyFilters(SPACES, search, filters, left, area), sort, s => findTime(s, search).fit.state), [search, filters, left, sort, area]);
  const active = hover ?? listingId;
  const nf = filterCount(filters);

  const selectFromMap = (id: string) => {
    const el = listRef.current?.querySelector(`[data-space="${id}"]`);
    el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const sp = SPACES.find(x => x.id === id);
    if (sp) { const f = findTime(sp, search); setSlot(sp.unit === 'hour' ? { date: f.date, from: f.from, to: f.to } : { date: f.date }); }
    openListing(id);
  };

  const quick: { key: keyof Filters; label: string }[] = [
    { key: 'instant', label: 'Instant book' },
    ...(search.mode === 'hourly' ? [{ key: 'withinBudget' as const, label: 'Within budget' }] : []),
    { key: 'preferred', label: 'Company preferred' },
    { key: 'pro', label: 'PRO' },
    ...(search.mode === 'hourly' ? [{ key: 'free' as const, label: 'Free' }] : []),
  ];

  const where = search.where.trim() || 'San Francisco';
  const types: ('all' | SpaceType)[] = search.mode === 'monthly' ? ['all', 'desk', 'office'] : ['all', 'desk', 'meeting', 'office', 'event'];

  return (
    <div className={`mk-search${showMap ? '' : ' no-map'} is-${phoneView}`}>
      <div className="mk-search__top">
        <SearchBar compact />
        <div className="mk-toolbar">
          <div className="ls-segmented mk-types" role="group" aria-label="Space type">
            {types.map(t => (
              <button key={t} type="button" aria-pressed={search.type === t} onClick={() => setSearch({ type: t })}>
                {t === 'all' ? 'All' : TYPE_PLURAL[t]}
              </button>
            ))}
          </div>
          <div className="mk-chiprow" role="group" aria-label="Quick filters">
            {quick.map(q => (
              <button key={q.key} type="button" className="ls-chip" aria-pressed={!!filters[q.key]}
                onClick={() => setFilters({ ...filters, [q.key]: !filters[q.key] })}>{q.label}</button>
            ))}
            <button type="button" className="ls-chip mk-filters-btn" onClick={() => setFiltersOpen(true)} aria-haspopup="dialog">
              <SlidersHorizontal aria-hidden="true" style={{ width: 16, height: 16 }} /> Filters{nf > 0 && <span className="mk-count">{nf}</span>}
            </button>
          </div>
        </div>
      </div>

      <div className="mk-search__body">
        <div className="mk-results" ref={listRef}>
          <div className="mk-results__head">
            <p className="mk-results__count" aria-live="polite">
              <b>{results.length} {results.length === 1 ? 'space' : 'spaces'}</b> {area ? 'in this map area' : `in ${where}`} · {whenLabel(search)}
              {area && <> · <button type="button" className="mk-linkbtn" onClick={showWhole}>Show all of {where}</button></>}
            </p>
            <div className="mk-results__tools">
              <SaveSearch />
              <Menu label="Sort results" align="end" triggerClass="ls-btn ls-btn--ghost ls-btn--sm"
                trigger={<><ArrowUpDown aria-hidden="true" /> {SORT_LABEL[sort]} <ChevronDown aria-hidden="true" /></>}
                items={(Object.keys(SORT_LABEL) as Sort[]).map(k => ({ label: SORT_LABEL[k], checked: sort === k, onSelect: () => setSort(k) }))} />
              <button type="button" className="ls-btn ls-btn--ghost ls-btn--sm mk-hide-phone" onClick={() => setShowMap(m => !m)} aria-pressed={showMap}>
                <MapIcon /> {showMap ? 'Hide map' : 'Show map'}
              </button>
            </div>
          </div>

          {nf > 0 && (
            <div className="mk-applied" aria-label="Filters applied">
              {quick.filter(q => filters[q.key]).map(q => (
                <button key={q.key} type="button" className="mk-applied__x" onClick={() => setFilters({ ...filters, [q.key]: false })}>{q.label} <X aria-label={`Remove ${q.label}`} /></button>
              ))}
              {filters.hoods.map(h => <button key={h} type="button" className="mk-applied__x" onClick={() => setFilters({ ...filters, hoods: filters.hoods.filter(x => x !== h) })}>{h} <X aria-label={`Remove ${h}`} /></button>)}
              {filters.amenities.map(a => <button key={a} type="button" className="mk-applied__x" onClick={() => setFilters({ ...filters, amenities: filters.amenities.filter(x => x !== a) })}>{a} <X aria-label={`Remove ${a}`} /></button>)}
              {!!(filters.priceMin || filters.priceMax) && <button type="button" className="mk-applied__x" onClick={() => setFilters({ ...filters, priceMin: 0, priceMax: 0 })}>
                {filters.priceMin && filters.priceMax ? `$${filters.priceMin.toLocaleString()} to $${filters.priceMax.toLocaleString()}` : filters.priceMin ? `$${filters.priceMin.toLocaleString()} and up` : `Up to $${filters.priceMax.toLocaleString()}`}{search.mode === 'monthly' ? ' / month' : ''} <X aria-label="Remove price" /></button>}
              {filters.kinds.map(k => <button key={k} type="button" className="mk-applied__x" onClick={() => setFilters({ ...filters, kinds: filters.kinds.filter(x => x !== k) })}>{k} <X aria-label={`Remove ${k}`} /></button>)}
              {!!filters.minCapacity && <button type="button" className="mk-applied__x" onClick={() => setFilters({ ...filters, minCapacity: 0 })}>{filters.minCapacity}+ people <X aria-label="Remove size" /></button>}
              <button type="button" className="ls-btn ls-btn--ghost ls-btn--sm" onClick={() => setFilters(EMPTY_FILTERS)}>Clear all</button>
            </div>
          )}

          {results.length === 0 ? (
            <div className="ls-empty mk-empty">
              <div className="ls-icon-tile"><SlidersHorizontal /></div>
              <p className="ls-label" style={{ margin: 0 }}>No spaces match all of these</p>
              <p className="ls-small" style={{ margin: 0 }}>Try fewer filters, another type or a wider area.</p>
              <button type="button" className="ls-btn ls-btn--secondary" onClick={() => { setFilters(EMPTY_FILTERS); setSearch({ type: 'all', where: 'San Francisco' }); }}>Clear filters</button>
            </div>
          ) : (
            <>
              <div className="mk-grid">
                {results.slice(0, shown).map(s => (
                  <ResultCard key={s.id} space={s} active={active === s.id} onHover={setHover} />
                ))}
              </div>
              {results.length > shown && (
                <div className="mk-more">
                  <p className="ls-meta">Showing {shown} of {results.length}</p>
                  <button type="button" className="ls-btn ls-btn--secondary" onClick={() => setShown(n => n + 10)}>Show more spaces</button>
                </div>
              )}
            </>
          )}
        </div>

        {showMap && (
          <div className="mk-mappane">
            <MapView spaces={results} activeId={active} onHover={setHover} onSelect={selectFromMap} preview
              fitKey={`${search.where}|${search.mode}|${search.type}|${search.people}|${JSON.stringify(filters)}|${refit}`}
              onArea={(a) => {
                window.clearTimeout(areaTimer.current);
                areaTimer.current = window.setTimeout(() => startTransition(() => { setShown(10); if (follow) setArea(a); else setPending(a); }), 250);
              }}>
              <div className="mk-mapfollow">
                {!follow && pending
                  ? <button type="button" className="mk-mapfollow__go" onClick={() => { setArea(pending); setPending(null); }}>Search this area</button>
                  : <label className="mk-mapfollow__toggle"><input type="checkbox" checked={follow} onChange={(e) => setFollow(e.target.checked)} /> Search as I move the map</label>}
              </div>
            </MapView>
          </div>
        )}
      </div>

      <button type="button" className="ls-btn ls-btn--primary mk-phone-toggle" onClick={() => setPhoneView(v => v === 'list' ? 'map' : 'list')}>
        {phoneView === 'list' ? <><MapIcon /> Map</> : <><List /> List</>}
      </button>

      <FiltersSheet open={filtersOpen} onClose={() => setFiltersOpen(false)} />
    </div>
  );
}
