// A real map: OpenStreetMap raster tiles (Web Mercator), toned down to grey with a light Arctic wash so the
// price pins carry the colour. Pins sit on top as real buttons, so they can be tabbed to and highlight the card.
// No map library: tiles are plain images placed by tile maths. Drag to pan, buttons or double-click to zoom.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { VENUES, money, venueOf, type Space, type Venue } from './data';

const TILE = 256;
const MIN_Z = 3, MAX_Z = 18;
const TILE_URL = (z: number, x: number, y: number) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;

// Longitude/latitude to world pixels at zoom z, and back.
const wx = (lng: number, z: number) => ((lng + 180) / 360) * TILE * 2 ** z;
const wy = (lat: number, z: number) => {
  const s = Math.sin((Math.max(-85, Math.min(85, lat)) * Math.PI) / 180);
  return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * TILE * 2 ** z;
};
const lngAt = (x: number, z: number) => (x / (TILE * 2 ** z)) * 360 - 180;
const latAt = (y: number, z: number) => { const n = Math.PI - (2 * Math.PI * y) / (TILE * 2 ** z); return (180 / Math.PI) * Math.atan(Math.sinh(n)); };

type LL = { lat: number; lng: number };
const ll = (v: Venue): LL => ({ lat: v.lat ?? 37.79, lng: v.lng ?? -122.4 });
const med = (ns: number[]) => { const a = [...ns].sort((p, q) => p - q); return a[Math.floor(a.length / 2)]; };

/** The core of a set of places: drops far outliers (an airport office 15 miles out) so the centre stays readable. */
function core(points: LL[]): LL[] {
  if (points.length < 4) return points;
  const mlat = med(points.map(p => p.lat)), mlng = med(points.map(p => p.lng));
  const d = points.map(p => Math.hypot(p.lat - mlat, (p.lng - mlng) * 0.79));
  const limit = Math.max(0.02, med(d) * 3);
  return points.filter((_, i) => d[i] <= limit);
}

/** The centre and the highest zoom that fits the points in a box of w by h, with padding. */
function fitView(points: LL[], w: number, h: number, pad = 56): { c: LL; z: number } {
  if (!points.length) return { c: { lat: 37.79, lng: -122.4 }, z: 13 };
  const lats = points.map(p => p.lat), lngs = points.map(p => p.lng);
  const b = { n: Math.max(...lats), s: Math.min(...lats), e: Math.max(...lngs), w: Math.min(...lngs) };
  let z = 16;
  for (; z > MIN_Z; z--) {
    if (wx(b.e, z) - wx(b.w, z) <= w - pad * 2 && wy(b.s, z) - wy(b.n, z) <= h - pad * 2) break;
  }
  const cx = (wx(b.e, z) + wx(b.w, z)) / 2, cy = (wy(b.s, z) + wy(b.n, z)) / 2;
  return { c: { lat: latAt(cy, z), lng: lngAt(cx, z) }, z };
}

interface Props {
  spaces: Space[];
  activeId?: string | null;
  onHover?: (id: string | null) => void;
  onSelect?: (id: string) => void;
  /** Centre tightly on the first space (listing mini map). */
  focus?: boolean;
  static?: boolean;
  label?: (s: Space) => string;
  /** Space at the bottom covered by a panel, kept clear when fitting the map. */
  padBottom?: number;
  /** Places to fit when there are no spaces to show (the Team map shows people, not prices). */
  fitTo?: Venue[];
  /** Extra markers drawn above the price pins, placed at a venue. */
  overlay?: (pos: (v: Venue) => { left: number; top: number }) => React.ReactNode;
}

export function MapView({ spaces, activeId, onHover, onSelect, focus, static: isStatic, label, overlay, padBottom = 0, fitTo }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 600, h: 500 });
  const [view, setView] = useState<{ c: LL; z: number } | null>(null);
  const drag = useRef<{ x: number; y: number; c: LL } | null>(null);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  // The venues being shown. Re-fit when that set changes (a new city, new filters) or the box changes size a lot.
  const venues = useMemo(() => {
    const ids = Array.from(new Set(spaces.map(s => s.venueId)));
    const vs = ids.map(id => VENUES.find(v => v.id === id)!).filter(Boolean);
    return vs.length ? vs : fitTo?.length ? fitTo : VENUES.filter(v => v.city === 'San Francisco');
  }, [spaces, fitTo]);
  const key = venues.map(v => v.id).sort().join('|');
  const sizeKey = `${Math.round(size.w / 80)}x${Math.round(size.h / 80)}x${padBottom}`;
  useEffect(() => {
    if (size.w < 50) return;
    if (focus && venues[0]) { setView({ c: ll(venues[0]), z: 15 }); return; }
    const f = fitView(core(venues.map(ll)), size.w, size.h - padBottom);
    const cy = wy(f.c.lat, f.z) + padBottom / 2; // keep the fitted area clear of a panel at the bottom
    setView({ c: { lat: latAt(cy, f.z), lng: f.c.lng }, z: f.z });
  }, [key, sizeKey, !!focus]);

  const v = view ?? { c: { lat: 37.79, lng: -122.4 }, z: 13 };
  const z = v.z;
  const cx = wx(v.c.lng, z), cy = wy(v.c.lat, z);
  const pos = (p: LL) => ({ left: Math.round(wx(p.lng, z) - cx + size.w / 2), top: Math.round(wy(p.lat, z) - cy + size.h / 2) });
  const zoomTo = (nz: number, at?: LL) => setView({ c: at ?? v.c, z: Math.max(MIN_Z, Math.min(MAX_Z, nz)) });

  // Tiles covering the box.
  const n = 2 ** z;
  const x0 = Math.floor((cx - size.w / 2) / TILE), x1 = Math.floor((cx + size.w / 2) / TILE);
  const y0 = Math.max(0, Math.floor((cy - size.h / 2) / TILE)), y1 = Math.min(n - 1, Math.floor((cy + size.h / 2) / TILE));
  const tiles: { k: string; src: string; left: number; top: number }[] = [];
  for (let tx = x0; tx <= x1; tx++) for (let ty = y0; ty <= y1; ty++) {
    tiles.push({ k: `${z}/${tx}/${ty}`, src: TILE_URL(z, ((tx % n) + n) % n, ty), left: Math.round(tx * TILE - cx + size.w / 2), top: Math.round(ty * TILE - cy + size.h / 2) });
  }

  // One pin per venue showing the lowest price; pins that would overlap merge into a cluster that zooms in.
  // The active venue always keeps its own pin so the hovered card stays visible on the map.
  const byVenue = new Map<string, Space[]>();
  spaces.forEach(s => byVenue.set(s.venueId, [...(byVenue.get(s.venueId) ?? []), s]));
  type C = { at: LL; left: number; top: number; venues: { vid: string; list: Space[] }[] };
  const clusters: C[] = [];
  const activeVenue = activeId ? spaces.find(s => s.id === activeId)?.venueId : undefined;
  Array.from(byVenue.entries()).forEach(([vid, list]) => {
    const at = ll(venueOf(list[0])); const p = pos(at);
    const near = vid === activeVenue || isStatic ? undefined
      : clusters.find(c => !c.venues.some(x => x.vid === activeVenue) && Math.abs(c.left - p.left) < 70 && Math.abs(c.top - p.top) < 30);
    if (near) {
      near.venues.push({ vid, list });
      const k = near.venues.length;
      near.at = { lat: (near.at.lat * (k - 1) + at.lat) / k, lng: (near.at.lng * (k - 1) + at.lng) / k };
      const q = pos(near.at); near.left = q.left; near.top = q.top;
    } else clusters.push({ at, left: p.left, top: p.top, venues: [{ vid, list }] });
  });

  const onDown = (e: React.PointerEvent) => {
    if (isStatic || (e.target as HTMLElement).closest('button, a')) return;
    drag.current = { x: e.clientX, y: e.clientY, c: v.c };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return;
    setView({ c: { lng: lngAt(wx(d.c.lng, z) - (e.clientX - d.x), z), lat: latAt(wy(d.c.lat, z) - (e.clientY - d.y), z) }, z });
  };
  const onUp = () => { drag.current = null; };
  const onDouble = (e: React.MouseEvent) => {
    if (isStatic || (e.target as HTMLElement).closest('button, a')) return;
    const r = box.current!.getBoundingClientRect();
    zoomTo(z + 1, { lng: lngAt(cx + (e.clientX - r.left - size.w / 2), z), lat: latAt(cy + (e.clientY - r.top - size.h / 2), z) });
  };

  return (
    <div className={`mk-map${isStatic ? ' is-static' : ''}`} ref={box}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onDoubleClick={onDouble}>
      <div className="mk-map__tiles" aria-hidden="true">
        {tiles.map(t => <img key={t.k} src={t.src} alt="" draggable={false} style={{ left: t.left, top: t.top }} />)}
      </div>
      <div className="mk-map__wash" aria-hidden="true" />

      {clusters.map(c => {
        if (c.left < -60 || c.top < -30 || c.left > size.w + 60 || c.top > size.h + 30) return null;
        if (c.venues.length > 1) {
          const all = c.venues.flatMap(x => x.list);
          const cheapest = all.reduce((a, b) => (a.price <= b.price ? a : b));
          const active = all.some(s => s.id === activeId);
          return (
            <button key={c.venues[0].vid} type="button" className={`mk-pin mk-pin--cluster${active ? ' is-active' : ''}`} style={{ left: c.left, top: c.top }}
              aria-label={`${c.venues.length} venues, ${all.length} spaces, from ${money(cheapest.price)}. Zoom in`}
              onClick={() => zoomTo(z + 2, c.at)}>
              <b>{c.venues.length}</b> venues
            </button>
          );
        }
        const { vid, list } = c.venues[0];
        const ven = venueOf(list[0]);
        const cheapest = list.reduce((a, b) => (a.price <= b.price ? a : b));
        const active = list.some(s => s.id === activeId);
        const text = label ? label(cheapest) : money(cheapest.price);
        if (isStatic) return <span key={vid} className="mk-pin is-active is-dot" style={{ left: c.left, top: c.top }} aria-hidden="true" />;
        return (
          <button key={vid} type="button" className={`mk-pin${active ? ' is-active' : ''}`} style={{ left: c.left, top: c.top }}
            aria-label={`${ven.name}, from ${text}${list.length > 1 ? `, ${list.length} spaces` : ''}`}
            onMouseEnter={() => onHover?.(cheapest.id)} onMouseLeave={() => onHover?.(null)}
            onFocus={() => onHover?.(cheapest.id)} onBlur={() => onHover?.(null)}
            onClick={() => onSelect?.(active && activeId ? activeId : cheapest.id)}>
            {text}{list.length > 1 && <small>+{list.length - 1}</small>}
          </button>
        );
      })}

      {overlay?.((ven) => pos(ll(ven)))}

      {!isStatic && (
        <div className="mk-map__zoom">
          <button type="button" aria-label="Zoom in" onClick={() => zoomTo(z + 1)}><Plus /></button>
          <button type="button" aria-label="Zoom out" onClick={() => zoomTo(z - 1)}><Minus /></button>
        </div>
      )}
      <a className="mk-map__credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a>
    </div>
  );
}
