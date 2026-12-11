// Price range: a histogram of what the matching spaces cost, with a low and a high handle.
// Prices spread from a few dollars to thousands, so the scale is logarithmic. The ends mean "no limit".
import React from 'react';
import { money } from './data';

const STEPS = 100;
const BINS = 28;
const nice = (v: number) => (v < 100 ? Math.round(v) : v < 1000 ? Math.round(v / 5) * 5 : Math.round(v / 50) * 50);

export function PriceRange({ prices, min, max, onChange, unit }: {
  prices: number[]; min: number; max: number; onChange: (min: number, max: number) => void; unit: string;
}) {
  const paid = prices.filter(p => p > 0);
  if (paid.length < 2) return <p className="ls-meta" style={{ margin: 0 }}>Not enough prices to compare here.</p>;
  const lo = Math.max(1, Math.min(...paid)), hi = Math.max(...paid);
  const at = (t: number) => lo * Math.pow(hi / lo, t / STEPS);
  const posOf = (v: number) => Math.round((Math.log(v / lo) / Math.log(hi / lo)) * STEPS);
  const a = min ? Math.max(0, Math.min(STEPS, posOf(min))) : 0;
  const b = max ? Math.max(0, Math.min(STEPS, posOf(max))) : STEPS;
  const bins = Array(BINS).fill(0);
  paid.forEach(p => { bins[Math.min(BINS - 1, Math.floor((Math.log(p / lo) / Math.log(hi / lo)) * BINS))]++; });
  const tallest = Math.max(...bins);
  const avg = paid.reduce((x, y) => x + y, 0) / paid.length;
  const set = (na: number, nb: number) => onChange(na <= 0 ? 0 : nice(at(na)), nb >= STEPS ? 0 : nice(at(nb)));

  return (
    <div className="mk-range">
      <p className="ls-meta mk-range__avg">Average {money(nice(avg))}{unit}</p>
      <div className="mk-range__hist" aria-hidden="true">
        {bins.map((n, i) => {
          const mid = ((i + .5) / BINS) * STEPS;
          return <i key={i} className={mid >= a && mid <= b ? 'is-in' : ''} style={{ height: `${n ? Math.max(6, (n / tallest) * 100) : 0}%` }} />;
        })}
      </div>
      <div className="mk-range__track">
        <span className="mk-range__fill" style={{ left: `${a}%`, right: `${STEPS - b}%` }} />
        <input type="range" min={0} max={STEPS} value={a} aria-label="Lowest price" aria-valuetext={a ? money(nice(at(a))) : 'No minimum'}
          onChange={e => set(Math.min(+e.target.value, b - 2), b)} />
        <input type="range" min={0} max={STEPS} value={b} aria-label="Highest price" aria-valuetext={b < STEPS ? money(nice(at(b))) : 'No maximum'}
          onChange={e => set(a, Math.max(+e.target.value, a + 2))} />
      </div>
      <div className="mk-range__ends">
        <span><small>Minimum</small><b>{a ? money(nice(at(a))) : money(nice(lo))}</b></span>
        <span><small>Maximum</small><b>{b < STEPS ? money(nice(at(b))) : `${money(nice(hi))}+`}</b></span>
      </div>
    </div>
  );
}
