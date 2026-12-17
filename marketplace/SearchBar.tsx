// The one search: where, when, how many. Same fields on Home and on Search & Browse.
// "When" opens a picker: hourly and daily (a day or a flexible week, set hours or any hours) or monthly (move-in month and term).
import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, ChevronLeft, ChevronRight, MapPin, Search as SearchIcon } from 'lucide-react';
import { CITIES, HOODS_BY_CITY, MONTHS, TODAY_ISO, hourLabel, isoOf, resolveCity, spanLabel, weekdaysFrom } from './data';
import { MOVE_IN, monthName, whenLabel } from './availability';
import { TERMS } from './Listing';
import { useStore, type Search } from './store';
import { Dialog, Stepper } from './ui';

const HOURS = Array.from({ length: 15 }, (_, i) => 7 + i);
const LENGTHS = [{ h: 1, label: '1 hour' }, { h: 2, label: '2 hours' }, { h: 4, label: 'Half day' }, { h: 8, label: 'Full day' }];
const LAST_DAY = '2027-03-31';

/** A month of days, Monday first. Past days and days after March are off. */
function Calendar({ value, flex, onPick }: { value: string; flex: boolean; onPick: (v: string) => void }) {
  const [view, setView] = useState(value.slice(0, 7));
  const [y, m] = view.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const lead = (first.getDay() + 6) % 7;
  const count = new Date(y, m, 0).getDate();
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => isoOf(new Date(y, m - 1, i + 1)))];
  const week = flex ? weekdaysFrom(value, 5) : [value];
  const move = (d: number) => setView(isoOf(new Date(y, m - 1 + d, 1)).slice(0, 7));
  return (
    <div className="mk-cal">
      <div className="mk-cal__head">
        <button type="button" className="ls-btn ls-btn--ghost ls-btn--icon ls-btn--sm" aria-label="Previous month" disabled={view <= TODAY_ISO.slice(0, 7)} onClick={() => move(-1)}><ChevronLeft /></button>
        <b>{MONTHS[m - 1]} {y}</b>
        <button type="button" className="ls-btn ls-btn--ghost ls-btn--icon ls-btn--sm" aria-label="Next month" disabled={view >= LAST_DAY.slice(0, 7)} onClick={() => move(1)}><ChevronRight /></button>
      </div>
      <div className="mk-cal__grid" aria-label={`${MONTHS[m - 1]} ${y}`}>
        {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(d => <span key={d} className="mk-cal__wd" aria-hidden="true">{d}</span>)}
        {cells.map((c, i) => c === null ? <span key={'e' + i} /> : (
          <button key={c} type="button" className={`mk-cal__day${c === TODAY_ISO ? ' is-today' : ''}${week.includes(c) && c !== value ? ' is-inweek' : ''}`}
            aria-pressed={c === value} disabled={c <= TODAY_ISO || c > LAST_DAY} onClick={() => onPick(c)}>
            {+c.slice(8)}
          </button>
        ))}
      </div>
    </div>
  );
}

function WhenPicker({ draft, set, onDone }: { draft: Search; set: (p: Partial<Search>) => void; onDone: () => void }) {
  const week = weekdaysFrom(draft.date, 5);
  // Keep the picker on screen: shift it left when the field sits near the right edge.
  const ref = useRef<HTMLDivElement>(null);
  const [shift, setShift] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current; if (!el || getComputedStyle(el).position === 'fixed') return;
    const over = el.getBoundingClientRect().right - (window.innerWidth - 16);
    if (over > 0) setShift(s => s - over);
  }, [draft.mode]);
  return (
    <div className="mk-whenpop" role="dialog" aria-label="When" ref={ref} style={shift ? { left: shift } : undefined}>
      <div className="ls-segmented mk-whenpop__mode" role="group" aria-label="Booking">
        <button type="button" aria-pressed={draft.mode === 'hourly'} onClick={() => set({ mode: 'hourly' })}>Hourly and daily</button>
        <button type="button" aria-pressed={draft.mode === 'monthly'} onClick={() => set({ mode: 'monthly', type: draft.type === 'meeting' || draft.type === 'event' ? 'all' : draft.type })}>Monthly</button>
      </div>

      {draft.mode === 'hourly' ? (
        <div className="mk-whenpop__body">
          <Calendar value={draft.date} flex={draft.flex} onPick={(v) => set({ date: v })} />
          <div className="mk-whenpop__side">
            <div className="ls-field">
              <span className="mk-whenpop__label">Day</span>
              <div className="mk-chips" role="group" aria-label="Day">
                <button type="button" className="ls-chip" aria-pressed={!draft.flex} onClick={() => set({ flex: false })}>Just this day</button>
                <button type="button" className="ls-chip" aria-pressed={draft.flex} onClick={() => set({ flex: true })}>Any day {spanLabel(week[0], week[4])}</button>
              </div>
            </div>
            <div className="ls-field">
              <span className="mk-whenpop__label">Time</span>
              <div className="mk-chips" role="group" aria-label="Time">
                <button type="button" className="ls-chip" aria-pressed={!draft.anyTime} onClick={() => set({ anyTime: false })}>Set hours</button>
                <button type="button" className="ls-chip" aria-pressed={draft.anyTime} onClick={() => set({ anyTime: true })}>Any time</button>
              </div>
            </div>
            {draft.anyTime ? (
              <div className="ls-field">
                <span className="mk-whenpop__label">For how long</span>
                <div className="mk-chips" role="group" aria-label="For how long">
                  {LENGTHS.map(l => <button key={l.h} type="button" className="ls-chip" aria-pressed={draft.length === l.h} onClick={() => set({ length: l.h })}>{l.label}</button>)}
                </div>
              </div>
            ) : (
              <div className="mk-timepair">
                <select className="ls-select" aria-label="From" value={draft.from} onChange={e => { const f = +e.target.value; set({ from: f, to: Math.max(draft.to, f + 1) }); }}>
                  {HOURS.slice(0, -1).map(h => <option key={h} value={h}>{hourLabel(h)}</option>)}
                </select>
                <span aria-hidden="true">to</span>
                <select className="ls-select" aria-label="To" value={draft.to} onChange={e => set({ to: +e.target.value })}>
                  {HOURS.filter(h => h > draft.from).map(h => <option key={h} value={h}>{hourLabel(h)}</option>)}
                </select>
              </div>
            )}
            <p className="ls-meta mk-whenpop__note">{draft.flex || draft.anyTime ? 'Each space shows the first time it has free.' : 'Spaces free for only part of it show after the rest.'}</p>
          </div>
        </div>
      ) : (
        <div className="mk-whenpop__month">
          <div className="ls-field">
            <span className="mk-whenpop__label">Move in</span>
            <div className="mk-chips" role="group" aria-label="Move in">
              <button type="button" className="ls-chip" aria-pressed={draft.moveIn === 'any'} onClick={() => set({ moveIn: 'any' })}>Anytime</button>
              {MOVE_IN.map(ym => <button key={ym} type="button" className="ls-chip" aria-pressed={draft.moveIn === ym} onClick={() => set({ moveIn: ym })}>{monthName(ym)}</button>)}
            </div>
          </div>
          <div className="ls-field">
            <span className="mk-whenpop__label">Term</span>
            <div className="mk-chips" role="group" aria-label="Term">
              {TERMS.map(t => <button key={t} type="button" className="ls-chip" aria-pressed={draft.term === t} onClick={() => set({ term: t })}>{t}</button>)}
            </div>
          </div>
          <p className="ls-meta mk-whenpop__note">Desks and offices on a monthly term. Longer terms usually get a lower price; the host confirms it.</p>
        </div>
      )}

      <div className="mk-whenpop__foot">
        <span className="ls-meta">{whenLabel(draft)}</span>
        <button type="button" className="ls-btn ls-btn--primary ls-btn--sm" onClick={onDone}>Done</button>
      </div>
    </div>
  );
}

/** True under 768px, kept up to date as the window changes size. */
function usePhone() {
  const q = '(max-width: 767px)';
  const [phone, setPhone] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setPhone(m.matches);
    m.addEventListener('change', on); on();
    return () => m.removeEventListener('change', on);
  }, []);
  return phone;
}

const peopleLabel = (d: Search) => `${d.people} ${d.mode === 'monthly' ? (d.people === 1 ? 'seat' : 'seats') : (d.people === 1 ? 'person' : 'people')}`;

// The one search: a rounded bar with Where, When and People (GUIDE: search bar). On a phone it shrinks to a
// one-line summary that opens the full form in a sheet, so results start near the top of the screen.
export function SearchBar({ compact = false, goTo }: { compact?: boolean; goTo?: string }) {
  const { search, setSearch } = useStore();
  const navigate = useNavigate();
  const phone = usePhone();
  const [draft, setDraft] = useState(search);
  const [open, setOpen] = useState(false);
  const [sheet, setSheet] = useState(false);
  const whenRef = useRef<HTMLDivElement>(null);
  const list = useId();
  useEffect(() => setDraft(search), [search]);

  // Close the picker on a click outside it or on Escape (desktop; in the phone sheet it sits inline).
  useEffect(() => {
    if (!open || sheet) return;
    const down = (e: MouseEvent) => { if (!whenRef.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', down); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key); };
  }, [open, sheet]);

  const set = (p: Partial<Search>) => setDraft(d => ({ ...d, ...p }));
  const apply = (d: Search) => {
    const { where, date, from, to, people, mode, flex, anyTime, length, moveIn, term, type } = d;
    setSearch({ where, date, from, to, people, mode, flex, anyTime, length, moveIn, term, type });
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault(); setOpen(false); setSheet(false);
    apply(draft);
    if (goTo) navigate(goTo);
  };
  // On the search page the results follow the picker straight away; on Home they wait for Search.
  const done = () => { setOpen(false); if (compact && !sheet) apply(draft); };

  const whereInput = (cls: string) => (
    <>
      <input id={`${list}-w`} className={cls} list={list} value={draft.where} placeholder="City, neighbourhood or address"
        onChange={e => set({ where: e.target.value })} />
      <datalist id={list}>
        {CITIES.map(c => <option key={c} value={c} />)}
        {(HOODS_BY_CITY[resolveCity(draft.where) ?? 'San Francisco'] ?? []).filter(h => !['Downtown', 'North side', 'South side', 'East side', 'West side'].includes(h)).map(h => <option key={h} value={h} />)}
      </datalist>
    </>
  );
  const whenLabelText = draft.mode === 'monthly' ? 'When · monthly' : 'When';
  const peopleText = draft.mode === 'monthly' ? 'Team size' : 'People';

  if (phone) {
    return (
      <>
        <button type="button" className="mk-pillsum" aria-haspopup="dialog" onClick={() => { setDraft(search); setSheet(true); }}>
          <SearchIcon aria-hidden="true" />
          <span className="mk-pillsum__text">
            <b>{search.where.trim() || 'Anywhere'}</b>
            <span>{whenLabel(search)} · {peopleLabel(search)}</span>
          </span>
          <span className="mk-sr">Change search</span>
        </button>
        <Dialog open={sheet} onClose={() => { setSheet(false); setOpen(false); }} kind="sheet" title="Find a space" className="mk-searchsheet">
          <form className="mk-searchbar is-sheet" onSubmit={submit} role="search" aria-label="Find a space">
            <div className="ls-field mk-sb-where">
              <label htmlFor={`${list}-w`}>Where</label>
              <div className="mk-inputicon"><MapPin aria-hidden="true" />{whereInput('ls-input')}</div>
            </div>
            <div className="ls-field mk-sb-when" ref={whenRef}>
              <label htmlFor={`${list}-when`}>{whenLabelText}</label>
              <button id={`${list}-when`} type="button" className="ls-input mk-sb-whenbtn" aria-expanded={open} onClick={() => setOpen(o => !o)}>
                <CalendarDays aria-hidden="true" /><span>{whenLabel(draft)}</span>
              </button>
              {open && <WhenPicker draft={draft} set={set} onDone={done} />}
            </div>
            <div className="ls-field mk-sb-people">
              <label>{peopleText}</label>
              <Stepper value={draft.people} max={80} onChange={n => set({ people: n })} label="People" />
            </div>
            <button type="submit" className="ls-btn ls-btn--blue mk-sb-go"><SearchIcon /> Search</button>
          </form>
        </Dialog>
      </>
    );
  }

  return (
    <form className={`mk-pillbar${compact ? ' is-compact' : ''}`} onSubmit={submit} role="search" aria-label="Find a space">
      <div className="mk-pillbar__seg mk-sb-where">
        <label htmlFor={`${list}-w`}>Where</label>
        {whereInput('mk-pillbar__input')}
      </div>
      <div className="mk-pillbar__seg mk-sb-when" ref={whenRef}>
        <label htmlFor={`${list}-when`}>{whenLabelText}</label>
        <button id={`${list}-when`} type="button" className="mk-pillbar__input mk-pillbar__value" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(o => !o)}>
          {whenLabel(draft)}
        </button>
        {open && <WhenPicker draft={draft} set={set} onDone={done} />}
      </div>
      <div className="mk-pillbar__seg mk-sb-people">
        <span className="mk-pillbar__label" id={`${list}-p`}>{peopleText}</span>
        <Stepper value={draft.people} max={80} onChange={n => set({ people: n })} label="People" />
      </div>
      <button type="submit" className="mk-pillbar__go" aria-label="Search"><SearchIcon aria-hidden="true" />{!compact && <span>Search</span>}</button>
    </form>
  );
}
