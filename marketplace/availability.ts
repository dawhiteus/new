// Availability for the prototype. Spaces and prices are real (Pulse); who has booked what is demo state,
// generated the same way every time from the space and the date so it is stable across pages.
import { MONTHS, SPACES, addDays, dateLabel, hourLabel, rangeLabel, spanLabel, weekdaysFrom, type Space } from './data';
import type { Search } from './store';

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

/** Hours already booked for an hourly space on a date. */
export function bookedOn(sp: Space, date: string): number[] {
  if (sp.unit !== 'hour') return [];
  const h = hash(sp.id + date);
  const span = Math.max(1, sp.openTo - sp.openFrom);
  const out = new Set<number>();
  for (let i = 0; i < h % 4; i++) {
    const start = sp.openFrom + ((h >>> (i * 7 + 3)) % span);
    const len = 1 + ((h >>> (i * 5 + 1)) % 2);
    for (let k = 0; k < len; k++) if (start + k < sp.openTo) out.add(start + k);
  }
  return Array.from(out).sort((a, b) => a - b);
}

/** Desks and day passes: spots left on a date (1 or 0 for a single desk or a room let by the day). */
export function spotsLeft(sp: Space, date: string): number {
  const h = hash(sp.id + date + 'd');
  if (sp.type !== 'desk' || sp.capacity <= 1) return h % 6 === 0 ? 0 : 1;
  if (h % 9 === 0) return 0; // some days are full
  return Math.max(1, sp.capacity - Math.floor(sp.capacity * (((h >>> 4) % 90) / 100)));
}

/** Tours: hours the host already has a tour or is away (demo state, stable per space and day). */
export const tourTaken = (spaceId: string, date: string, h: number) => hash(spaceId + date + 't' + h) % 4 === 0;

/** Monthly spaces: when they can start. */
export const availableFrom = (sp: Space) => ['now', 'Jan 4', 'Feb 1'][hash(sp.id) % 3];
const AVAILABLE_ISO: Record<string, string> = { now: '2026-12-10', 'Jan 4': '2027-01-04', 'Feb 1': '2027-02-01' };
/** The months a monthly search can move in: this one and the next three. */
export const MOVE_IN = ['2026-12', '2027-01', '2027-02', '2027-03'];
export const monthName = (ym: string) => MONTHS[+ym.slice(5) - 1];

export type FitState = 'free' | 'partial' | 'none';
export interface Fit { state: FitState; clash: number[]; best?: [number, number]; text: string }

/** Turn a list of hours into ranges: [9, 10, 14] -> [[9, 11], [14, 15]]. */
export const runs = (hours: number[]): [number, number][] => {
  const out: [number, number][] = [];
  hours.forEach(h => { const last = out[out.length - 1]; if (last && last[1] === h) last[1] = h + 1; else out.push([h, h + 1]); });
  return out;
};
export const runsLabel = (hours: number[]) => runs(hours).map(([a, b]) => rangeLabel(a, b)).join(', ');

/** Does this space work for the date and hours asked for, and if not, what part of it does. */
export function fitFor(sp: Space, date: string, from: number, to: number): Fit {
  if (sp.unit === 'month') { const a = availableFrom(sp); return { state: 'free', clash: [], text: a === 'now' ? 'Available now' : `Available from ${a}` }; }
  if (sp.unit === 'day') {
    const n = spotsLeft(sp, date);
    if (!n) return { state: 'none', clash: [], text: 'Full on this day' };
    return { state: 'free', clash: [], text: sp.type === 'desk' && sp.capacity > 1 ? `${n} of ${sp.capacity} spots left` : 'Free all day' };
  }
  const a = Math.max(from, sp.openFrom), b = Math.min(to, sp.openTo);
  const booked = bookedOn(sp, date);
  const want = Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i);
  const clash = want.filter(h => booked.includes(h));
  const free = runs(want.filter(h => !booked.includes(h)));
  const best = free.sort((p, q) => (q[1] - q[0]) - (p[1] - p[0]))[0];
  if (!best) return { state: 'none', clash, text: 'Booked for your time' };
  if (!clash.length && a === from && b === to) return { state: 'free', clash, best, text: `Free ${rangeLabel(a, b)}` };
  const text = best[0] === a && a === from ? `Free until ${hourLabel(best[1])}` : best[1] === b && b === to ? `Free from ${hourLabel(best[0])}` : `Free ${rangeLabel(best[0], best[1])}`;
  return { state: 'partial', clash, best, text };
}

export interface Suggestion { spaceId: string; date: string; from: number; to: number; label: string; kind: 'time' | 'room' | 'day' }

/** When the time asked for is taken: the same room at the nearest free time, other rooms here at that time, the next free day. */
export function suggestions(sp: Space, date: string, from: number, to: number, people: number): Suggestion[] {
  const out: Suggestion[] = [];
  const len = Math.max(1, to - from);
  const freeAt = (s: Space, d: string, a: number) => a >= s.openFrom && a + len <= s.openTo && !bookedOn(s, d).some(h => h >= a && h < a + len);
  const starts = Array.from({ length: sp.openTo - sp.openFrom }, (_, i) => sp.openFrom + i).filter(a => a !== from && freeAt(sp, date, a))
    .sort((p, q) => Math.abs(p - from) - Math.abs(q - from)).slice(0, 2).sort((p, q) => p - q);
  starts.forEach(a => out.push({ spaceId: sp.id, date, from: a, to: a + len, kind: 'time', label: `This room, ${rangeLabel(a, a + len)}` }));
  SPACES.filter(s => s.venueId === sp.venueId && s.id !== sp.id && s.unit === 'hour' && s.capacity >= people && freeAt(s, date, from))
    .sort((p, q) => p.capacity - q.capacity).slice(0, 2)
    .forEach(s => out.push({ spaceId: s.id, date, from, to, kind: 'room', label: `${s.name}, up to ${s.capacity}, at your time` }));
  const next = weekdaysFrom(addDays(date, 1), 10).find(d => freeAt(sp, d, from));
  if (next) out.push({ spaceId: sp.id, date: next, from, to, kind: 'day', label: `${dateLabel(next)}, same time` });
  return out;
}

/** The days a search covers: one, or five working days when it is flexible. */
export const searchDays = (s: Pick<Search, 'date' | 'flex'>) => (s.flex ? weekdaysFrom(s.date, 5) : [s.date]);

/** The search's "when", in words: "Fri, Dec 11 · 9 AM to 5 PM", "Dec 11 to 17 · any 2 hours", "Move in January · 12 months". */
export function whenLabel(s: Search): string {
  if (s.mode === 'monthly') return `${s.moveIn === 'any' ? 'Move in anytime' : `Move in ${monthName(s.moveIn)}`} · ${s.term.toLowerCase()}`;
  const days = searchDays(s);
  const day = s.flex ? spanLabel(days[0], days[days.length - 1]) : dateLabel(s.date);
  const time = s.anyTime ? (s.length >= 8 ? 'a full day' : `any ${s.length} ${s.length === 1 ? 'hour' : 'hours'}`) : rangeLabel(s.from, s.to);
  return `${day} · ${time}`;
}

export interface Found { date: string; from: number; to: number; fit: Fit }

/**
 * The best time a space has for the search. An exact search checks that day and those hours. A flexible one
 * looks through the week, and "any time" looks for the hours needed anywhere in the day, so the card can say when.
 */
export function findTime(sp: Space, s: Search): Found {
  const days = searchDays(s);
  if (sp.unit === 'month') {
    const a = availableFrom(sp);
    const ok = s.moveIn === 'any' || AVAILABLE_ISO[a] <= `${s.moveIn}-31`;
    return { date: s.date, from: sp.openFrom, to: sp.openTo, fit: { state: ok ? 'free' : 'partial', clash: [], text: a === 'now' ? 'Available now' : `Available from ${a}` } };
  }
  if (sp.unit === 'day') {
    const d = days.find(x => spotsLeft(sp, x) > 0);
    const f = fitFor(sp, d ?? days[0], s.from, s.to);
    return { date: d ?? days[0], from: sp.openFrom, to: sp.openTo, fit: d ? { ...f, text: s.flex ? `${dateLabel(d)}: ${f.text.replace('Free all day', 'free all day')}` : f.text } : { ...f, text: s.flex ? 'Full all week' : f.text } };
  }
  if (s.anyTime) {
    const len = Math.min(s.length, sp.openTo - sp.openFrom);
    for (const d of days) {
      const booked = bookedOn(sp, d);
      // Start from the hour they usually start (the search's From), then try earlier hours.
      const starts = Array.from({ length: sp.openTo - len - sp.openFrom + 1 }, (_, i) => sp.openFrom + i)
        .sort((p, q) => Number(p < s.from) - Number(q < s.from) || (p < s.from ? q - p : p - q));
      for (const a of starts) {
        if (!booked.some(h => h >= a && h < a + len)) {
          return { date: d, from: a, to: a + len, fit: { state: 'free', clash: [], best: [a, a + len], text: `Free ${s.flex ? `${dateLabel(d)}, ` : ''}${rangeLabel(a, a + len)}` } };
        }
      }
    }
    return { date: days[0], from: s.from, to: s.to, fit: { state: 'none', clash: [], text: s.flex ? 'Booked all week' : 'Booked all day' } };
  }
  let partial: Found | null = null;
  for (const d of days) {
    const f = fitFor(sp, d, s.from, s.to);
    if (f.state === 'free') return { date: d, from: Math.max(s.from, sp.openFrom), to: Math.min(s.to, sp.openTo), fit: { ...f, text: s.flex ? `Free ${dateLabel(d)}, ${f.text.replace(/^Free /, '')}` : f.text } };
    if (f.state === 'partial' && !partial) partial = { date: d, from: s.from, to: s.to, fit: { ...f, text: s.flex ? `${dateLabel(d)}: ${f.text.toLowerCase()}` : f.text } };
  }
  return partial ?? { date: days[0], from: s.from, to: s.to, fit: fitFor(sp, days[0], s.from, s.to) };
}
