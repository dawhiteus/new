import React, { useMemo, useState } from 'react';
import { ArrowUp, ArrowUpDown, Download } from 'lucide-react';
import { FootprintMap, BUCKET_DOT, BUCKET_TINT, GROUP_FILL } from './FootprintMap';
import { Agreement, Group, money, typeBadge, fmtShort, downloadAgreementsCsv } from './agreements';
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '../ui/dropdown-menu';

// License Tracker portfolio index: overview, footprint, dates to track, all agreements.
// v5.2 Compact: Ocean and neutrals, quiet status tints, one line per table cell. Classes in styles/license-v5.css.

const C = {
  heading: 'var(--ls-text-heading)', text: 'var(--ls-text-body)', secondary: 'var(--ls-text-secondary)', muted: 'var(--ls-text-muted)',
  border: 'var(--ls-border-line)', hair: 'var(--ls-border-hairline)', page: 'var(--ls-surface-wash)',
  ls50: 'var(--ls-ocean-50)', ls100: 'var(--ls-ocean-100)', ls500: 'var(--ls-ocean-500)', ls600: 'var(--ls-ocean-600)', navy: 'var(--ls-ocean-900)',
  red: 'var(--ls-status-danger-text)', amber: 'var(--ls-status-warning-text)',
};
const label: React.CSSProperties = { fontSize: 12, fontWeight: 600, letterSpacing: '.06em', textTransform: 'uppercase', color: C.secondary };

/** Text colour for a date: red within 30 days (or passed), amber to the given limit. */
const urgency = (d: number | null, amberTo = 90) => (d == null ? C.text : d <= 30 ? C.red : d <= amberTo ? C.amber : C.text);

function SectionLabel({ id, children }: { id: string; children: React.ReactNode }) {
  return <h2 id={id} className="ls-section-label">{children}</h2>;
}
function Toggle<V extends string>({ value, options, onChange, aria }: { value: V; options: { v: V; l: string }[]; onChange: (v: V) => void; aria: string }) {
  return (
    <div role="group" aria-label={aria} className="ls-segmented">
      {options.map(o => <button key={o.v} type="button" aria-pressed={o.v === value} onClick={() => onChange(o.v)}>{o.l}</button>)}
    </div>
  );
}
function Row({ k, v, dot, vColor }: { k: React.ReactNode; v: React.ReactNode; dot?: string; vColor?: string }) {
  return (
    <div>
      <dt>{dot && <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: '50%', background: dot, flex: 'none' }} />}{k}</dt>
      <dd style={vColor ? { color: vColor } : undefined}>{v}</dd>
    </div>
  );
}
/** v5.2 filter: a menu button showing "Label: Value", with a ticked list. */
function FilterMenu({ label: l, value, options, onChange }: { label: string; value: string; options: { v: string; l: string }[]; onChange: (v: string) => void }) {
  const cur = options.find(o => o.v === value)?.l ?? 'All';
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="ls-filter" aria-label={`${l}: ${cur}`}>{l}: <b>{cur}</b></button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" style={{ maxHeight: 320, overflowY: 'auto' }}>
        <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
          {options.map(o => <DropdownMenuRadioItem key={o.v} value={o.v}>{o.l}</DropdownMenuRadioItem>)}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ─── Overview ────────────────────────────────────────────────────────────────
function Overview({ list, onDates }: { list: Agreement[]; onDates: () => void }) {
  const total = list.reduce((s, a) => s + a.cost, 0);
  const groups = (['Traditional Lease', 'Dedicated', 'Managed Space', 'Virtual Office'] as Group[])
    .map(g => { const xs = list.filter(a => a.group === g); return { g, n: xs.length, amt: xs.reduce((s, a) => s + a.cost, 0) }; })
    .filter(x => x.n > 0);
  const passed = list.filter(a => a.ndD != null && a.ndD < 0);
  const in30 = list.filter(a => a.ndD != null && a.ndD >= 0 && a.ndD <= 30);
  const in90 = list.filter(a => a.ndD != null && a.ndD > 30 && a.ndD <= 90);
  const due = passed.length + in30.length + in90.length;
  const next = list.filter(a => a.ndD != null && a.ndD >= 0).sort((a, b) => a.ndD! - b.ndD!)[0];
  const seated = list.filter(a => a.seats);
  const seats = seated.reduce((s, a) => s + (a.seats || 0), 0);
  const seatCost = seated.reduce((s, a) => s + a.cost, 0);
  const perSeat = seated.map(a => ({ a, v: a.cost / (a.seats || 1) })).sort((x, y) => x.v - y.v);
  const smallCard: React.CSSProperties = { flex: '1 1 240px', padding: '20px 24px', display: 'flex', flexDirection: 'column' };

  return (
    <section aria-labelledby="ov-h">
      <SectionLabel id="ov-h">Portfolio overview</SectionLabel>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'stretch' }}>
        {/* Cost */}
        <div className="lt-card" style={{ flex: '2 1 460px', padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
              <div>
                <div style={label}>Total monthly cost</div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 4 }}>
                  <span className="ls-stat__value">{money(total)}</span>
                  <span style={{ fontSize: 14, color: C.muted }}>per month</span>
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 24, textAlign: 'right', flexWrap: 'wrap' }}>
              <div><div style={{ fontSize: 16, fontWeight: 600, color: C.heading }}>${(total * 12 / 1e6).toFixed(2)}M</div><div style={{ fontSize: 12, color: C.muted }}>annualized</div></div>
              <div><div style={{ fontSize: 16, fontWeight: 600, color: C.heading }}>{money(total / Math.max(1, list.length))}</div><div style={{ fontSize: 12, color: C.muted }}>avg per agreement</div></div>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', height: 10, borderRadius: 9999, overflow: 'hidden', gap: 2 }}>
              {groups.map(x => <span key={x.g} title={`${x.g} · ${money(x.amt)}`} style={{ flex: `${Math.max(x.amt / total * 100, 0.6)}`, background: GROUP_FILL[x.g] }} />)}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px 28px' }}>
              {groups.map(x => (
                <div key={x.g} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 2, marginTop: 4, flex: 'none', background: GROUP_FILL[x.g] }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><span style={{ fontWeight: 600, color: C.heading }}>{x.g}</span><span style={{ fontWeight: 600, color: C.heading }}>{money(x.amt)}</span></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 12, color: C.muted }}><span>{x.n} agreement{x.n > 1 ? 's' : ''}</span><span>{(x.amt / total * 100).toFixed(1)}%</span></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div style={{ fontSize: 12, color: C.muted, borderTop: `1px solid ${C.hair}`, paddingTop: 12, marginTop: 'auto' }}>All {list.length} agreements at current monthly rates · costs in USD</div>
        </div>

        {/* Decisions due */}
        <div className="lt-card" style={smallCard}>
          <div style={label}>Decisions due</div>
          <div className="ls-stat__value" style={{ color: due ? C.red : C.heading, marginTop: 4 }}>{due}</div>
          <div style={{ fontSize: 12, color: C.muted }}>Notice dates passed or within 90 days</div>
          <dl className="lt-kv" style={{ margin: '14px 0 0' }}>
            <Row k="Notice passed" v={passed.length} dot={BUCKET_DOT.now} vColor={passed.length ? C.red : undefined} />
            <Row k="Within 30 days" v={in30.length} dot={BUCKET_DOT.now} />
            <Row k="31–90 days" v={in90.length} dot={BUCKET_DOT.d90} />
            <Row k="Next notice date" v={next ? `${next.city} · ${fmtShort(new Date(next.noticeDate! + 'T00:00:00'))}` : '—'} />
          </dl>
          <button type="button" onClick={onDates} className="lt-link" style={{ marginTop: 12 }}>
            View dates to track ↓
          </button>
        </div>

        {/* Cost per seat */}
        <div className="lt-card" style={smallCard}>
          <div style={label}>Cost per seat</div>
          <div className="ls-stat__value" style={{ marginTop: 4 }}>
            {money(seatCost / Math.max(1, seats))} <span style={{ fontSize: 14, fontWeight: 500, color: C.muted }}>/ month</span>
          </div>
          <div style={{ fontSize: 12, color: C.muted }}>Across {seated.length} agreements with seat counts</div>
          <dl className="lt-kv" style={{ margin: '14px 0 0' }}>
            <Row k="Seats" v={seats.toLocaleString('en-US')} />
            {perSeat[0] && <Row k={`Lowest · ${perSeat[0].a.city}`} v={money(perSeat[0].v)} />}
            {perSeat.length > 1 && <Row k={`Highest · ${perSeat[perSeat.length - 1].a.city}`} v={money(perSeat[perSeat.length - 1].v)} />}
            <Row k="No seat count" v={`${list.length - seated.length} agreement${list.length - seated.length === 1 ? '' : 's'}`} />
          </dl>
        </div>
      </div>
    </section>
  );
}

// ─── Footprint ───────────────────────────────────────────────────────────────
function Footprint({ list, onAll, onOpen }: { list: Agreement[]; onAll: () => void; onOpen: (rec: any) => void }) {
  const [view, setView] = useState<'us' | 'world'>('us');
  const us = list.filter(a => !a.intl);
  const usCities = new Set(us.map(a => a.city)).size;
  const allCities = new Set(list.map(a => a.city)).size;
  const countries = new Set(list.map(a => (a.intl ? String(a.place.split(',')[1] || a.city).trim() : 'US'))).size;
  const ranked = list.slice().sort((a, b) => b.cost - a.cost).slice(0, 8);
  const top = ranked[0]?.cost || 1;
  return (
    <section aria-labelledby="fp-h">
      <SectionLabel id="fp-h">Footprint</SectionLabel>
      <div className="lt-card" style={{ display: 'flex', flexWrap: 'wrap', overflow: 'hidden' }}>
        <div style={{ flex: '999 1 520px', minWidth: 0, padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
            <div>
              <h3 className="lt-card-title">{view === 'us' ? 'United States footprint' : 'Global footprint'}</h3>
              <p className="lt-card-sub">{view === 'us' ? `${us.length} agreements across ${usCities} locations` : `${list.length} agreements across ${allCities} locations in ${countries} countries`}</p>
            </div>
            <Toggle aria="Map view" value={view} onChange={setView} options={[{ v: 'us', l: 'United States' }, { v: 'world', l: 'Global' }]} />
          </div>
          <FootprintMap agreements={list} view={view} onView={setView} onOpen={onOpen} />
        </div>
        <aside aria-labelledby="rk-h" style={{ flex: '1 1 300px', maxWidth: '100%', borderLeft: `1px solid ${C.border}`, padding: '20px 24px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column' }}>
          <h3 id="rk-h" className="lt-card-title">Locations by cost</h3>
          <p className="lt-card-sub" style={{ marginBottom: 12 }}>All {list.length} agreements, US and international · USD per month</p>
          <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column' }}>
            {ranked.map((a, i) => (
              <li key={a.rec.id} style={{ display: 'grid', gridTemplateColumns: '22px 1fr auto', gap: '4px 10px', alignItems: 'center', padding: '10px 0', borderBottom: `1px solid ${C.hair}` }}>
                <span style={{ fontSize: 12, color: C.muted }}>{i + 1}</span>
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: 'block', fontWeight: 600, color: C.heading, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.place}</span>
                  <span style={{ display: 'block', fontSize: 12, color: C.muted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{typeBadge(a.type).label} · {a.operator}</span>
                </span>
                <span style={{ fontWeight: 600, color: C.heading, whiteSpace: 'nowrap' }}>{money(a.cost)}</span>
                <span />
                <span style={{ gridColumn: 'span 2', height: 4, background: C.hair, borderRadius: 9999, overflow: 'hidden' }}>
                  <span style={{ display: 'block', height: '100%', borderRadius: 9999, background: GROUP_FILL[a.group], width: `${a.cost / top * 100}%` }} />
                </span>
              </li>
            ))}
          </ol>
          <button type="button" onClick={onAll} className="lt-link" style={{ marginTop: 14 }}>See all agreements ↓</button>
        </aside>
      </div>
    </section>
  );
}

// ─── Dates to track ──────────────────────────────────────────────────────────
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dayDiff = (d: Date) => Math.round((d.getTime() - new Date(new Date().toDateString()).getTime()) / 86400000);

/** Rows shown before the list scrolls: the card keeps one height for every toggle. */
const ROW_H = 52, VISIBLE_ROWS = 8;

function DatesToTrack({ list, anchor }: { list: Agreement[]; anchor: React.RefObject<HTMLElement> }) {
  const [by, setBy] = useState<'notice' | 'end'>('notice');
  const [range, setRange] = useState<'6m' | 'all'>('6m');
  const key = by === 'end' ? 'teD' : 'ndD';

  const rows = useMemo(() => list.filter(a => {
    const v = a[key];
    if (range === 'all') return true;
    return v != null && v <= 182 && (by === 'end' ? v >= 0 : true);
  }).sort((a, b) => {
    const x = a[key], y = b[key];
    if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1; return x - y;
  }), [list, key, range, by]);

  // Axis: six weeks back, then six months ahead (or to the last term end).
  const s = -45;
  const lastEnd = Math.max(...list.map(a => a.teD ?? 0), 200);
  const e = range === '6m' ? 190 : lastEnd + 20;
  const span = e - s;
  const pos = (d: number) => Math.max(0, Math.min(100, (d - s) / span * 100));
  const months = useMemo(() => {
    const out: { l: string; d: number }[] = [];
    const now = new Date();
    const step = span > 900 ? 6 : span > 420 ? 3 : 1;
    for (let i = -2; i < 80; i++) {
      const m = new Date(now.getFullYear(), now.getMonth() + i, 1);
      const d = dayDiff(m);
      if (d < s) continue; if (d > e) break;
      if (m.getMonth() % step) continue;
      out.push({ l: m.getMonth() === 0 || !out.length ? `${MON[m.getMonth()]} ’${String(m.getFullYear()).slice(2)}` : MON[m.getMonth()], d });
    }
    return out;
  }, [s, e, span]);
  const today = new Date();
  const tp = pos(0);
  const subText = range === '6m'
    ? (by === 'end' ? `${rows.length} agreements with a term end in the next 6 months` : `${rows.length} agreements with a notice date passed or due in the next 6 months`)
    : (by === 'end' ? `All ${list.length} agreements, by term end` : `All ${list.length} agreements, by notice date`);

  return (
    <section ref={anchor as any} aria-labelledby="ud-h">
      <SectionLabel id="ud-h">Upcoming dates</SectionLabel>
      <div className="lt-card" style={{ overflow: 'hidden' }}>
        <div style={{ padding: '20px 24px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
          <div style={{ flex: '1 1 320px', minWidth: 0 }}><h3 className="lt-card-title">Dates to track</h3><p className="lt-card-sub" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={subText}>{subText}</p></div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <Toggle aria="Date to show" value={by} onChange={setBy} options={[{ v: 'notice', l: 'Notice date' }, { v: 'end', l: 'Term end' }]} />
            <Toggle aria="Date range" value={range} onChange={setRange} options={[{ v: '6m', l: 'Next 6 months' }, { v: 'all', l: 'All' }]} />
          </div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <div style={{ minWidth: 880, position: 'relative' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr 176px', height: 40, alignItems: 'end', background: C.page, borderTop: `1px solid ${C.border}`, borderBottom: `1px solid ${C.border}` }}>
              <span style={{ ...label, padding: '0 0 10px 24px' }}>Location</span>
              <div style={{ position: 'relative', height: 40 }}>
                {months.map(m => <span key={m.d} style={{ position: 'absolute', bottom: 10, left: `${pos(m.d)}%`, fontSize: 12, whiteSpace: 'nowrap', color: C.muted, paddingLeft: 4 }}>{m.l}</span>)}
              </div>
              <span style={{ ...label, color: C.ls500, padding: '0 24px 10px 16px' }}>{by === 'end' ? 'Term end' : 'Notice date'}</span>
            </div>
            <div style={{ height: ROW_H * VISIBLE_ROWS, overflowY: 'auto', overscrollBehavior: 'contain' }}>
            <div style={{ position: 'relative', minHeight: '100%' }}>
              {rows.length === 0 && <div style={{ padding: 32, textAlign: 'center', color: C.muted }}>Nothing due in this window.</div>}
              {rows.map(a => {
                const dot = BUCKET_DOT[a.bucket], tint = BUCKET_TINT[a.bucket];
                const teIn = a.teD != null && a.teD <= e;
                const ndIn = a.ndD != null && a.ndD <= e;
                const endPos = a.teD != null ? pos(a.teD) : 100;
                const focusNotice = by === 'notice';
                const ds = focusNotice ? 13 : 10;
                const keyDate = by === 'end' ? a.termLabel : a.noticeLabel;
                return (
                  <div key={a.rec.id} className="lt-dates-row">
                    <div style={{ padding: '0 12px 0 24px', minWidth: 0 }}>
                      <div style={{ fontWeight: 600, color: C.heading, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.place}</div>
                      <div style={{ fontSize: 12, color: C.muted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{typeBadge(a.type).label} · {a.operator}</div>
                    </div>
                    <div style={{ position: 'relative', height: '100%' }}>
                      {months.map(m => <span key={m.d} style={{ position: 'absolute', top: 0, bottom: 0, width: 1, background: C.hair, left: `${pos(m.d)}%` }} />)}
                      {/* Quiet track to term end; colour is kept for the notice marker. */}
                      <span style={{ position: 'absolute', top: 24, height: 4, borderRadius: 2, left: 0, width: `${endPos}%`, background: a.teD != null ? 'var(--ls-neutral-200)' : 'repeating-linear-gradient(90deg, var(--ls-neutral-200) 0 8px, transparent 8px 12px)' }} />
                      {teIn && <span title={`Term end · ${a.termLabel}`} style={{ position: 'absolute', top: focusNotice ? 17 : 14, height: focusNotice ? 18 : 24, width: focusNotice ? 2 : 3, borderRadius: 1, background: focusNotice ? 'var(--ls-neutral-400)' : C.navy, left: `calc(${endPos}% - 1px)` }} />}
                      {ndIn && <span title={`Notice date · ${a.noticeLabel}`} style={{ position: 'absolute', top: 26 - ds / 2, width: ds, height: ds, transform: 'rotate(45deg)', background: focusNotice ? dot : '#fff', border: focusNotice ? 0 : `2px solid ${dot}`, boxSizing: 'border-box', left: `calc(${pos(a.ndD!)}% - ${ds / 2}px)`, boxShadow: '0 0 0 2px #fff' }} />}
                      {(a.teD == null || a.teD > e) && <span aria-hidden="true" style={{ position: 'absolute', right: 4, top: 17, fontSize: 12, lineHeight: '18px', color: C.muted, background: 'var(--ls-surface-card)', padding: '0 3px' }}>→</span>}
                    </div>
                    <div style={{ padding: '0 24px 0 16px', display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontWeight: 600, color: C.heading, whiteSpace: 'nowrap' }}>{keyDate}</span>
                      {by === 'end'
                        ? <span style={{ fontSize: 12, color: a.teD != null && a.teD <= 30 ? urgency(a.teD, 30) : C.muted }}>{a.termSub}</span>
                        : <span className="lt-pill" style={{ alignSelf: 'flex-start', marginTop: 2, background: tint[0], color: tint[1] }}>
                            {a.ndD == null ? (a.rolling ? 'Rolling agreement' : 'Add a notice period') : a.ndD < 0 ? `Passed ${-a.ndD} days ago` : a.noticeSub}
                          </span>}
                    </div>
                  </div>
                );
              })}
              {rows.length > 0 && (
                <span style={{ position: 'absolute', top: 0, bottom: 0, left: `calc(240px + (100% - 416px) * ${tp / 100})`, borderLeft: `1.5px dashed ${C.ls500}`, pointerEvents: 'none' }} />
              )}
            </div>
            </div>
            <div style={{ position: 'relative', height: 30 }}>
              {rows.length > 0 && (
                <span style={{ position: 'absolute', top: 6, left: `calc(240px + (100% - 416px) * ${tp / 100})`, transform: 'translateX(-50%)', fontSize: 12, fontWeight: 600, color: C.ls600, background: C.ls100, borderRadius: 9999, padding: '0 8px', whiteSpace: 'nowrap' }}>Today · {fmtShort(today)}</span>
              )}
            </div>
          </div>
        </div>
        <div className="lt-card-foot">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}><span style={{ width: 9, height: 9, background: BUCKET_DOT.now, transform: 'rotate(45deg)', display: 'inline-block' }} />Notice date, coloured by urgency</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}><span style={{ width: 3, height: 14, background: C.navy, display: 'inline-block', borderRadius: 1 }} />Term end</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}><span style={{ width: 0, height: 14, borderLeft: `1.5px dashed ${C.ls500}`, display: 'inline-block' }} />Today</span>
          <span style={{ marginLeft: 'auto' }}>Notice date = term end minus notice period, unless the agreement states a date</span>
        </div>
      </div>
    </section>
  );
}

// ─── All agreements ──────────────────────────────────────────────────────────
type SortKey = 'place' | 'operator' | 'type' | 'seats' | 'cost' | 'rvm' | 'teD' | 'ndD';
function Agreements({ list, anchor, onOpen, renderActions, renderRate, renderCollection }: {
  list: Agreement[]; anchor: React.RefObject<HTMLElement>; onOpen: (rec: any) => void;
  renderActions: (rec: any) => React.ReactNode; renderRate: (a: Agreement) => React.ReactNode; renderCollection: (rec: any) => React.ReactNode;
}) {
  const [fType, setFType] = useState('all');
  const [fEnd, setFEnd] = useState('all');
  const [fOp, setFOp] = useState('all');
  const [sort, setSort] = useState<{ k: SortKey; dir: 1 | -1 }>({ k: 'ndD', dir: 1 });
  const types = Array.from(new Set(list.map(a => a.type)));
  const ops = Array.from(new Set(list.map(a => a.operator))).sort((a, b) => a.localeCompare(b));
  const any = fType !== 'all' || fEnd !== 'all' || fOp !== 'all';
  const clear = () => { setFType('all'); setFEnd('all'); setFOp('all'); };

  const rows = list.filter(a => {
    if (fType !== 'all' && a.type !== fType) return false;
    if (fOp !== 'all' && a.operator !== fOp) return false;
    if (fEnd === '6m' && !(a.teD != null && a.teD >= 0 && a.teD <= 182)) return false;
    if (fEnd === '12m' && !(a.teD != null && a.teD >= 0 && a.teD <= 365)) return false;
    if (fEnd === 'later' && !(a.teD != null && a.teD > 365)) return false;
    if (fEnd === 'rolling' && a.teD != null) return false;
    return true;
  }).sort((x, y) => {
    const val = (a: Agreement): any => sort.k === 'type' ? typeBadge(a.type).label : sort.k === 'place' ? a.place : sort.k === 'operator' ? a.operator : a[sort.k];
    const p = val(x), q = val(y);
    if (p == null && q == null) return 0; if (p == null) return 1; if (q == null) return -1;
    return (typeof p === 'string' ? p.localeCompare(q) : p - q) * sort.dir;
  });

  const H: { k: SortKey; l: string; align: 'left' | 'right' | 'center'; w?: number }[] = [
    { k: 'place', l: 'Agreement', align: 'left', w: 200 },
    { k: 'operator', l: 'Operator', align: 'left', w: 170 },
    { k: 'type', l: 'Type', align: 'left', w: 180 },
    { k: 'seats', l: 'Seats', align: 'right', w: 80 },
    { k: 'cost', l: 'Cost / month', align: 'right', w: 130 },
    { k: 'rvm', l: 'Vs market', align: 'right', w: 110 },
    { k: 'teD', l: 'Term end', align: 'left', w: 120 },
    { k: 'ndD', l: 'Notice date', align: 'left', w: 200 },
  ];

  return (
    <section ref={anchor as any} aria-labelledby="ag-h">
      <SectionLabel id="ag-h">All agreements</SectionLabel>
      <div className="lt-card">
        <div style={{ padding: '20px 24px 16px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
          <div>
            <h3 className="lt-card-title">License table</h3>
            <p className="lt-card-sub">{rows.length === list.length ? `All ${list.length} agreements` : `Showing ${rows.length} of ${list.length} agreements`} · sorted by {H.find(h => h.k === sort.k)!.l.toLowerCase()}</p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <FilterMenu label="Type" value={fType} onChange={setFType}
              options={[{ v: 'all', l: 'All' }, ...types.map(t => ({ v: t, l: typeBadge(t).label }))]} />
            <FilterMenu label="Term end" value={fEnd} onChange={setFEnd}
              options={[{ v: 'all', l: 'All' }, { v: '6m', l: 'In 6 months' }, { v: '12m', l: 'In 12 months' }, { v: 'later', l: 'After 12 months' }, { v: 'rolling', l: 'Rolling' }]} />
            <FilterMenu label="Operator" value={fOp} onChange={setFOp}
              options={[{ v: 'all', l: 'All' }, ...ops.map(o => ({ v: o, l: o }))]} />
            {any && <button type="button" onClick={clear} className="ls-btn ls-btn--ghost ls-btn--sm">Clear filters</button>}
            <button type="button" onClick={() => downloadAgreementsCsv(rows, any ? 'license-table-filtered.csv' : 'license-table.csv')} disabled={rows.length === 0}
              title={any ? `Download the ${rows.length} agreements shown` : 'Download all agreements'} className="ls-btn ls-btn--secondary ls-btn--sm">
              <Download aria-hidden="true" />Download CSV
            </button>
          </div>
        </div>
        <div style={{ overflowX: 'auto', borderTop: `1px solid ${C.border}` }}>
          <table className="ls-table lt-table">
            <colgroup>
              {H.map(h => <col key={h.k} style={{ width: h.w }} />)}
              <col style={{ width: 170 }} />
              <col style={{ width: 56 }} />
            </colgroup>
            <thead>
              <tr>
                {H.map(h => {
                  const on = sort.k === h.k;
                  return (
                    <th key={h.k} scope="col" aria-sort={on ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'} style={{ textAlign: h.align }}>
                      <button type="button" onClick={() => setSort(on ? { k: h.k, dir: sort.dir === 1 ? -1 : 1 } : { k: h.k, dir: h.k === 'cost' ? -1 : 1 })}>
                        {h.l}{on ? <ArrowUp size={12} aria-hidden="true" style={{ transform: sort.dir === -1 ? 'rotate(180deg)' : undefined }} /> : <ArrowUpDown size={12} aria-hidden="true" color="var(--ls-neutral-300)" />}
                      </button>
                    </th>
                  );
                })}
                <th scope="col">Collection</th>
                <th scope="col"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map(a => {
                const tb = typeBadge(a.type);
                const ndColor = urgency(a.ndD);
                const teColor = urgency(a.teD, 30);
                return (
                  <tr key={a.rec.id} onClick={() => onOpen(a.rec)}>
                    <td title={`${a.place} · ${a.id}`}><strong>{a.place}</strong></td>
                    <td title={a.operator}>{a.operator}</td>
                    <td><span className="ls-badge" title={tb.label}>{tb.label}</span></td>
                    <td className="ls-num" style={{ color: a.seats ? C.text : C.muted }}>{a.seats ? a.seats.toLocaleString('en-US') : '—'}</td>
                    <td className="ls-num"><strong>{money(a.cost)}</strong></td>
                    <td style={{ textAlign: 'right', overflow: 'visible' }} onClick={e => e.stopPropagation()}>{renderRate(a)}</td>
                    <td title={`${a.termLabel} · ${a.termSub}`}>
                      <span style={{ fontWeight: 500, color: teColor }}>{a.termLabel}</span>
                    </td>
                    <td title={`${a.noticeLabel} · ${a.noticeSub}`}>
                      <span style={{ fontWeight: a.ndD != null && a.ndD <= 90 ? 600 : 500, color: ndColor }}>{a.noticeLabel}</span>
                      <span className="lt-sub" style={a.ndD != null && a.ndD <= 30 ? { color: C.red } : undefined}>{a.noticeSub}</span>
                    </td>
                    <td style={{ overflow: 'visible' }} onClick={e => e.stopPropagation()}>{renderCollection(a.rec)}</td>
                    <td style={{ textAlign: 'right', overflow: 'visible' }} onClick={e => e.stopPropagation()}>{renderActions(a.rec)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {rows.length === 0 && (
            <div className="ls-empty">
              <strong style={{ color: C.heading, fontSize: 14 }}>No agreements match these filters</strong>
              <span>Try a different type, term end or operator.</span>
              <button type="button" onClick={clear} className="ls-btn ls-btn--secondary ls-btn--sm">Clear filters</button>
            </div>
          )}
        </div>
        <div className="lt-card-foot">
          Costs in USD per month. Red marks a notice date that has passed or falls within 30 days; amber, within 90 days.
        </div>
      </div>
    </section>
  );
}

export function LicenseIndex({ agreements, onOpen, renderActions, renderRate, renderCollection }: {
  agreements: Agreement[]; onOpen: (rec: any) => void; renderActions: (rec: any) => React.ReactNode; renderRate: (a: Agreement) => React.ReactNode; renderCollection: (rec: any) => React.ReactNode;
}) {
  const datesRef = React.useRef<HTMLElement>(null);
  const tableRef = React.useRef<HTMLElement>(null);
  const go = (r: React.RefObject<HTMLElement>) => r.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  return (
    <div className="lt-index">
      <Overview list={agreements} onDates={() => go(datesRef)} />
      <Footprint list={agreements} onAll={() => go(tableRef)} onOpen={onOpen} />
      <DatesToTrack list={agreements} anchor={datesRef} />
      <Agreements list={agreements} anchor={tableRef} onOpen={onOpen} renderActions={renderActions} renderRate={renderRate} renderCollection={renderCollection} />
    </div>
  );
}
