// Availability over several days: a 4-day strip on a listing, and a venue calendar (Day, Week, Month, Agenda)
// with the venue's bookable spaces grouped by type. Who booked what is demo state (see availability.ts).
import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MONTHS, TODAY_ISO, TYPE_PLURAL, addDays, dateLabel, hourLabel, isWeekend, isoOf, rangeLabel, shortDate, weekdaysFrom, type Space, type SpaceType } from './data';
import { bookedOn, runs, spotsLeft } from './availability';
import { useStore } from './store';
import { Dialog } from './ui';

/** Open hours still free for an hourly space on a date; for day passes, every open hour when a spot is left. */
export function freeHours(sp: Space, date: string): number[] {
  if (isWeekend(date)) return [];
  if (sp.unit === 'day') return spotsLeft(sp, date) ? Array.from({ length: sp.openTo - sp.openFrom }, (_, i) => sp.openFrom + i) : [];
  const b = new Set(bookedOn(sp, date));
  const out: number[] = [];
  for (let h = sp.openFrom; h < sp.openTo; h++) if (!b.has(h)) out.push(h);
  return out;
}
const freeText = (sp: Space, d: string) => {
  const f = freeHours(sp, d);
  if (!f.length) return 'Full';
  if (sp.unit === 'day') return sp.type === 'desk' && sp.capacity > 1 ? `${spotsLeft(sp, d)} left` : 'Free';
  return f.length === sp.openTo - sp.openFrom ? 'Free all day' : `${f.length} ${f.length === 1 ? 'hour' : 'hours'} free`;
};

/** Listing: the next four working days at a glance. Picking one moves the booking to that day. */
export function DayStrip({ space }: { space: Space }) {
  const { slot, setSlot } = useStore();
  const start = weekdaysFrom(addDays(TODAY_ISO, 1), 1)[0];
  const [from, setFrom] = useState(slot.date >= start ? slot.date : start);
  const days = weekdaysFrom(from, 4);
  const back = () => { let d = from; for (let n = 0; n < 4;) { d = addDays(d, -1); if (d < start) break; if (!isWeekend(d)) { n++; setFrom(d); } } };
  return (
    <div className="mk-strip">
      <button type="button" className="ls-btn ls-btn--ghost ls-btn--icon ls-btn--sm" aria-label="Earlier days" disabled={from <= start} onClick={back}><ChevronLeft /></button>
      <div className="mk-strip__days" role="group" aria-label="Next four days">
        {days.map(d => {
          const t = freeText(space, d);
          return (
            <button key={d} type="button" className="mk-strip__day" aria-pressed={slot.date === d} disabled={t === 'Full'} onClick={() => setSlot({ date: d })}>
              <b>{dateLabel(d)}</b><span>{t}</span>
            </button>
          );
        })}
      </div>
      <button type="button" className="ls-btn ls-btn--ghost ls-btn--icon ls-btn--sm" aria-label="Later days" onClick={() => setFrom(weekdaysFrom(days[3], 2)[1])}><ChevronRight /></button>
    </div>
  );
}

type View = 'day' | 'week' | 'month' | 'agenda';
const VIEWS: [View, string][] = [['day', 'Day'], ['week', 'Week'], ['month', 'Month'], ['agenda', 'Agenda']];
const ORDER: SpaceType[] = ['meeting', 'event', 'office', 'desk'];

/** Venue calendar: every bookable space, grouped by type. Clicking free time opens that space on that day. */
export function VenueCalendar({ open, onClose, spaces, venueName }: { open: boolean; onClose: () => void; spaces: Space[]; venueName: string }) {
  const { setSlot, openListing, slot } = useStore();
  const [view, setView] = useState<View>('week');
  const first = weekdaysFrom(addDays(TODAY_ISO, 1), 1)[0];
  const [date, setDate] = useState(slot.date >= first ? slot.date : first);
  const groups = useMemo(() => ORDER.map(t => [t, spaces.filter(s => s.type === t && s.unit !== 'month')] as const).filter(([, l]) => l.length), [spaces]);
  const pick = (sp: Space, d: string, h?: number) => {
    const f = freeHours(sp, d);
    if (!f.length) return;
    const from = h ?? f[0];
    setSlot(sp.unit === 'hour' ? { date: d, from, to: Math.min(from + 2, sp.openTo) } : { date: d });
    onClose(); openListing(sp.id);
  };
  const step = (n: number) => {
    if (view === 'month') { const m = new Date(date + 'T12:00:00'); m.setMonth(m.getMonth() + n, 1); setDate(isoOf(m) < first ? first : isoOf(m)); return; }
    const k = view === 'day' ? 1 : 5;
    let d = date;
    for (let i = 0; i < k;) { d = addDays(d, n); if (!isWeekend(d)) i++; }
    setDate(d < first ? first : d);
  };
  const week = weekdaysFrom(isWeekend(date) ? weekdaysFrom(date, 2)[1] : date, 5);
  const title = view === 'day' ? dateLabel(date) : view === 'month' ? `${MONTHS[+date.slice(5, 7) - 1]} ${date.slice(0, 4)}` : `${shortDate(week[0])} to ${shortDate(week[4])}`;
  const hours = useMemo(() => {
    const a = Math.min(...spaces.map(s => s.openFrom)), b = Math.max(...spaces.map(s => s.openTo));
    return Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i);
  }, [spaces]);

  return (
    <Dialog open={open} onClose={onClose} size="lg" title="Calendar" sub={venueName} className="mk-vcal">
      <div className="mk-vcal__bar">
        <div className="ls-segmented" role="group" aria-label="View">
          {VIEWS.map(([v, l]) => <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}>{l}</button>)}
        </div>
        <div className="mk-vcal__nav">
          <button type="button" className="ls-btn ls-btn--ghost ls-btn--icon ls-btn--sm" aria-label="Previous" disabled={date <= first && view !== 'month'} onClick={() => step(-1)}><ChevronLeft /></button>
          <b aria-live="polite">{title}</b>
          <button type="button" className="ls-btn ls-btn--ghost ls-btn--icon ls-btn--sm" aria-label="Next" onClick={() => step(1)}><ChevronRight /></button>
        </div>
      </div>

      {view === 'day' && (
        <div className="mk-vcal__scroll">
          <table className="mk-vcal__grid mk-vcal__grid--day">
            <thead><tr><th scope="col">Space</th>{hours.map(h => <th key={h} scope="col">{hourLabel(h).replace(':00', '')}</th>)}</tr></thead>
            {groups.map(([t, list]) => (
              <tbody key={t}>
                <tr className="mk-vcal__group"><th colSpan={hours.length + 1} scope="rowgroup">{TYPE_PLURAL[t]}</th></tr>
                {list.map(sp => {
                  const f = new Set(freeHours(sp, date));
                  return (
                    <tr key={sp.id}>
                      <th scope="row">{sp.name}</th>
                      {hours.map(h => {
                        const open = h >= sp.openFrom && h < sp.openTo;
                        return <td key={h}>{open && (f.has(h)
                          ? <button type="button" className="mk-vcal__cell is-free" aria-label={`${sp.name}, ${hourLabel(h)}, free`} onClick={() => pick(sp, date, sp.unit === 'hour' ? h : undefined)} />
                          : <span className="mk-vcal__cell is-booked" aria-label={`${hourLabel(h)}, booked`} />)}</td>;
                      })}
                    </tr>
                  );
                })}
              </tbody>
            ))}
          </table>
        </div>
      )}

      {view === 'week' && (
        <div className="mk-vcal__scroll">
          <table className="mk-vcal__grid">
            <thead><tr><th scope="col">Space</th>{week.map(d => <th key={d} scope="col">{dateLabel(d)}</th>)}</tr></thead>
            {groups.map(([t, list]) => (
              <tbody key={t}>
                <tr className="mk-vcal__group"><th colSpan={6} scope="rowgroup">{TYPE_PLURAL[t]}</th></tr>
                {list.map(sp => (
                  <tr key={sp.id}>
                    <th scope="row">{sp.name}</th>
                    {week.map(d => {
                      const txt = freeText(sp, d);
                      return <td key={d}>{txt === 'Full'
                        ? <span className="mk-vcal__tag is-full">Full</span>
                        : <button type="button" className="mk-vcal__tag" onClick={() => pick(sp, d)}>{txt}</button>}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      )}

      {view === 'month' && <MonthGrid date={date} first={first} spaces={spaces.filter(s => s.unit !== 'month')} onPick={d => { setDate(d); setView('day'); }} />}

      {view === 'agenda' && (
        <ol className="mk-vcal__agenda">
          {weekdaysFrom(date, 5).map(d => (
            <li key={d}>
              <h4>{dateLabel(d)}</h4>
              <ul>
                {groups.flatMap(([, l]) => l).map(sp => {
                  const f = freeHours(sp, d);
                  if (!f.length) return null;
                  return (
                    <li key={sp.id}>
                      <button type="button" className="mk-vcal__agendarow" onClick={() => pick(sp, d)}>
                        <b>{sp.name}</b>
                        <span>{sp.unit === 'day' ? freeText(sp, d) : runs(f).map(([a, b]) => rangeLabel(a, b)).join(', ')}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ol>
      )}
      <p className="ls-meta" style={{ margin: '12px 0 0' }}>Weekends are closed. Pick free time to book it.</p>
    </Dialog>
  );
}

function MonthGrid({ date, first, spaces, onPick }: { date: string; first: string; spaces: Space[]; onPick: (d: string) => void }) {
  const start = `${date.slice(0, 7)}-01`;
  const lead = (new Date(start + 'T12:00:00').getDay() + 6) % 7;
  const days: (string | null)[] = Array(lead).fill(null);
  for (let d = start; d.slice(0, 7) === start.slice(0, 7); d = addDays(d, 1)) days.push(d);
  return (
    <div className="mk-vcal__month" role="grid" aria-label="Month">
      {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(w => <span key={w} className="mk-vcal__wd" role="columnheader">{w}</span>)}
      {days.map((d, i) => {
        if (!d) return <span key={i} />;
        const past = d < first, closed = isWeekend(d);
        const n = past || closed ? 0 : spaces.filter(sp => freeHours(sp, d).length).length;
        return (
          <button key={d} type="button" className="mk-vcal__mday" disabled={past || closed} onClick={() => onPick(d)}>
            <b>{+d.slice(8)}</b>
            {!past && !closed && <span>{n} of {spaces.length} free</span>}
          </button>
        );
      })}
    </div>
  );
}
