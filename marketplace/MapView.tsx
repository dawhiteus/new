// A drawn map of San Francisco, with venues at their real positions (lat/lng projected). Price pins sit on top as real buttons,
// so they can be tabbed to and highlight the matching card.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { CITY_LABELS, VENUES, money, venueOf, type Space } from './data';

// Bounds of the pins, ignoring far outliers (an airport office 15 miles out) so the core stays readable.
const med = (ns: number[]) => { const a = [...ns].sort((p, q) => p - q); return a[Math.floor(a.length / 2)]; };
const bounds = (vs: { x: number; y: number }[]) => {
  if (!vs.length) return { BX: [500, 800], BY: [100, 400] };
  const mx = med(vs.map(v => v.x)), my = med(vs.map(v => v.y));
  const d = vs.map(v => Math.hypot(v.x - mx, v.y - my));
  const limit = Math.max(160, med(d) * 3);
  const core = vs.filter((_, i) => d[i] <= limit);
  return { BX: [Math.min(...core.map(v => v.x)), Math.max(...core.map(v => v.x))], BY: [Math.min(...core.map(v => v.y)), Math.max(...core.map(v => v.y))] };
};
const ALL = bounds(VENUES);

const W = 1000, H = 700;

// Neighbourhood labels at their real positions (same projection as the venues).
const LABELS: [string, number, number][] = [
  ['NORTH BEACH', 630, 128], ['FINANCIAL DISTRICT', 700, 222], ['UNION SQUARE', 640, 262], ['SOMA', 700, 360], ['SOUTH BEACH', 820, 330],
  ['MID MARKET', 560, 330], ['HAYES VALLEY', 480, 372], ['MISSION', 540, 515], ['DOGPATCH', 815, 540], ['MARINA', 400, 108],
  ['GOLDEN GATE PARK', 20, 420], ['OUTER SUNSET', -110, 590], ['PACIFIC HEIGHTS', 420, 190],
];

interface Props {
  spaces: Space[];
  activeId?: string | null;
  onHover?: (id: string | null) => void;
  onSelect?: (id: string) => void;
  focus?: { x: number; y: number };
  static?: boolean;
  label?: (s: Space) => string;
  /** Extra markers drawn above the price pins, placed with map coordinates. */
  /** Space at the bottom covered by a panel, kept clear when fitting the map. */
  padBottom?: number;
  overlay?: (pos: (x: number, y: number) => { left: number; top: number }) => React.ReactNode;
}

export function MapView({ spaces, activeId, onHover, onSelect, focus, static: isStatic, label, overlay, padBottom = 0 }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 600, h: 500 });
  const [zoom, setZoom] = useState(focus ? 2.2 : 1);
  const [center, setCenter] = useState<{ x: number; y: number } | null>(null);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  // Fit the drawing to the pins being shown (cover when focused), then zoom around the focus or the centre.
  const shown = Array.from(new Set(spaces.map(s => s.venueId))).map(id => VENUES.find(v => v.id === id)!).filter(Boolean);
  // One city at a time: the most common city among the pins. Its pins set the view.
  const counts = new Map<string, number>(); shown.forEach(v => counts.set(v.city, (counts.get(v.city) ?? 0) + 1));
  const city = Array.from(counts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'San Francisco';
  const sf = city === 'San Francisco';
  const inCity = shown.filter(v => v.city === city);
  const { BX, BY } = inCity.length ? bounds(inCity) : ALL;
  const fit = focus
    ? Math.max(size.w / W, size.h / H)
    : Math.min(size.w / (BX[1] - BX[0] + 220), (size.h - padBottom) / (BY[1] - BY[0] + 160));
  const base = fit * zoom;
  const cx = center?.x ?? focus?.x ?? (BX[0] + BX[1]) / 2, cy = center?.y ?? focus?.y ?? (BY[0] + BY[1]) / 2 + 10;
  const ox = size.w / 2 - cx * base;
  const oy = (size.h - padBottom) / 2 - cy * base;
  const pos = (x: number, y: number) => ({ left: ox + x * base, top: oy + y * base });

  // Group spaces at the same venue into one pin showing the lowest price.
  const byVenue = new Map<string, Space[]>();
  spaces.forEach(s => { const k = s.venueId; if (venueOf(s).city !== city) return; byVenue.set(k, [...(byVenue.get(k) ?? []), s]); });

  // Venues whose pins would overlap at this zoom merge into one cluster; clicking it zooms in.
  // The active venue always keeps its own pin so the hovered card stays visible on the map.
  type C = { x: number; y: number; left: number; top: number; venues: { vid: string; list: Space[] }[] };
  const clusters: C[] = [];
  const activeVenue = activeId ? spaces.find(s => s.id === activeId)?.venueId : undefined;
  Array.from(byVenue.entries()).forEach(([vid, list]) => {
    const v = venueOf(list[0]); const p = pos(v.x, v.y);
    const near = vid === activeVenue || isStatic ? undefined : clusters.find(c => !c.venues.some(x => x.vid === activeVenue) && Math.abs(c.left - p.left) < 74 && Math.abs(c.top - p.top) < 30);
    if (near) {
      near.venues.push({ vid, list });
      const n = near.venues.length;
      near.x = (near.x * (n - 1) + v.x) / n; near.y = (near.y * (n - 1) + v.y) / n;
      const q = pos(near.x, near.y); near.left = q.left; near.top = q.top;
    } else clusters.push({ x: v.x, y: v.y, left: p.left, top: p.top, venues: [{ vid, list }] });
  });

  return (
    <div className={`mk-map${isStatic ? ' is-static' : ''}`} ref={box}>
      <svg className="mk-map__svg" width={size.w} height={size.h} aria-hidden="true">
        <g transform={`translate(${ox} ${oy}) scale(${base})`}>
          <rect x="-6000" y="-6000" width={W + 12000} height={H + 12000} fill="#F7F9FA" />
          {!sf && (
            <g stroke="#fff" strokeLinecap="round">
              <g strokeWidth="6">
                {Array.from({ length: 100 }, (_, i) => <path key={'gv' + i} d={`M${60 * (i - 50) + 20} -3000 L${60 * (i - 50) + 20} 3700`} />)}
                {Array.from({ length: 100 }, (_, i) => <path key={'gh' + i} d={`M-3000 ${60 * (i - 50) + 10} L4000 ${60 * (i - 50) + 10}`} />)}
              </g>
              <g strokeWidth="14"><path d="M-3000 330 L4000 330" /><path d="M600 -3000 L600 3700" /><path d="M-2400 -2000 L3600 2600" /></g>
            </g>
          )}
          {sf && <>
          <path d="M800 -600 L1600 -600 L1600 1300 L850 1300 L850 700 Q842 560 842 430 L828 290 Q818 220 795 180 L770 120 Q735 75 660 68 L560 80 L380 88 L-600 80 L-600 -600 Z" fill="#DCEAF2" />
          <path d="M-600 80 L380 88 L560 80 L660 68 Q735 75 770 120 L795 180 Q818 220 828 290 L842 430 Q842 560 850 700 L850 1300 L-600 1300 Z" fill="#F7F9FA" />
          <path d="M-243 373 L264 370 L266 452 L-240 455 Z" fill="#E3F1EC" />
          <path d="M478 488 L512 487 L514 515 L480 516 Z" fill="#E3F1EC" />
          <path d="M350 150 L400 148 L402 180 L352 182 Z" fill="#E3F1EC" />
          </>}
          {sf && <g stroke="#fff" strokeLinecap="round">
            <g strokeWidth="14">
              <path d="M783 183 L421 479" /><path d="M539 80 L539 700" /><path d="M-600 300 L700 290" />
              <path d="M500 80 L500 700" /><path d="M-600 500 L850 500" />
            </g>
            <g strokeWidth="6" opacity=".95">
              {Array.from({ length: 26 }, (_, i) => <path key={'v' + i} d={`M${60 * (i - 10) + 20} 40 L${60 * (i - 10) + 20} 1300`} />)}
              {Array.from({ length: 21 }, (_, i) => <path key={'h' + i} d={`M-600 ${60 * i + 90} L840 ${60 * i + 90}`} />)}
              {Array.from({ length: 8 }, (_, i) => <path key={'d' + i} d={`M${560 + i * 36} 300 L${780 + i * 8} ${520 + i * 10}`} />)}
            </g>
          </g>}
          {sf && <path d="M-243 373 L264 370 L266 452 L-240 455 Z" fill="#E3F1EC" opacity=".85" />}
          <g fill="#8796A0" fontFamily="DM Sans, sans-serif" fontWeight="600" fontSize="11" letterSpacing="1.4" textAnchor="middle">
            {(sf ? LABELS : CITY_LABELS[city] ?? []).map(([t, x, y]) => <text key={t} x={x} y={y}>{t}</text>)}
          </g>
          {sf && <text x="900" y="110" fill="#80B0CE" fontFamily="DM Sans, sans-serif" fontSize="13" fontStyle="italic" textAnchor="end">San Francisco Bay</text>}
        </g>
      </svg>

      {clusters.map(c => {
        if (c.left < -40 || c.top < -20 || c.left > size.w + 40 || c.top > size.h + 20) return null;
        if (c.venues.length > 1 && !isStatic) {
          const all = c.venues.flatMap(v => v.list);
          const cheapest = all.reduce((a, b) => (a.price <= b.price ? a : b));
          const active = all.some(s => s.id === activeId);
          return (
            <button key={c.venues[0].vid} type="button" className={`mk-pin mk-pin--cluster${active ? ' is-active' : ''}`} style={{ left: c.left, top: c.top }}
              aria-label={`${c.venues.length} venues, ${all.length} spaces, from ${money(cheapest.price)}. Zoom in`}
              onClick={() => { setCenter({ x: c.x, y: c.y }); setZoom(z => Math.min(6, z * 2)); }}>
              <b>{c.venues.length}</b> venues
            </button>
          );
        }
        const { vid, list } = c.venues[0];
        const v = venueOf(list[0]);
        const cheapest = list.reduce((a, b) => (a.price <= b.price ? a : b));
        const active = list.some(s => s.id === activeId);
        const text = label ? label(cheapest) : money(cheapest.price);
        if (isStatic) return <span key={vid} className="mk-pin is-active is-dot" style={{ left: c.left, top: c.top }} aria-hidden="true" />;
        return (
          <button
            key={vid}
            type="button"
            className={`mk-pin${active ? ' is-active' : ''}`}
            style={{ left: c.left, top: c.top }}
            aria-label={`${v.name}, from ${text}${list.length > 1 ? `, ${list.length} spaces` : ''}`}
            onMouseEnter={() => onHover?.(cheapest.id)}
            onMouseLeave={() => onHover?.(null)}
            onFocus={() => onHover?.(cheapest.id)}
            onBlur={() => onHover?.(null)}
            onClick={() => onSelect?.(active && activeId ? activeId : cheapest.id)}
          >
            {text}{list.length > 1 && <small>+{list.length - 1}</small>}
          </button>
        );
      })}

      {overlay?.(pos)}

      {!isStatic && (
        <div className="mk-map__zoom">
          <button type="button" aria-label="Zoom in" onClick={() => setZoom(z => Math.min(6, z * 1.4))}><Plus /></button>
          <button type="button" aria-label="Zoom out" onClick={() => { setZoom(z => Math.max(0.8, z / 1.4)); if (zoom / 1.4 <= 1.05) setCenter(null); }}><Minus /></button>
        </div>
      )}
    </div>
  );
}
