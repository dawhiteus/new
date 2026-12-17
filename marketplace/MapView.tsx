// A real map: Esri's Light Gray Canvas (a quiet base with a separate label layer), so price pins stand out,
// placed by plain tile maths, no map library. Price pins sit on top as real buttons, so they can be tabbed to.
// Drag to pan; wheel, double-click or the buttons to zoom. Click a pin for a preview card; pins you have opened turn grey.
import { Link } from 'react-router-dom';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { Photo, Rating } from './ui';
import { VENUES, money, priceLabel, venueOf, type Space, type Venue } from './data';

const TILE = 256;
const MIN_Z = 3, MAX_Z = 16; // Light Gray Canvas has tiles to level 16
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas';
const TILE_URL = (z: number, x: number, y: number) => `${ESRI}/World_Light_Gray_Base/MapServer/tile/${z}/${y}/${x}`;
const LABEL_URL = (z: number, x: number, y: number) => `${ESRI}/World_Light_Gray_Reference/MapServer/tile/${z}/${y}/${x}`;

// Longitude/latitude to world pixels at zoom z, and back.
const wx = (lng: number, z: number) => ((lng + 180) / 360) * TILE * 2 ** z;
const wy = (lat: number, z: number) => {
  const s = Math.sin((Math.max(-85, Math.min(85, lat)) * Math.PI) / 180);
  return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * TILE * 2 ** z;
};
const lngAt = (x: number, z: number) => (x / (TILE * 2 ** z)) * 360 - 180;
const latAt = (y: number, z: number) => { const n = Math.PI - (2 * Math.PI * y) / (TILE * 2 ** z); return (180 / Math.PI) * Math.atan(Math.sinh(n)); };

type LL = { lat: number; lng: number };
export interface Area { n: number; s: number; e: number; w: number }
const ll = (v: Venue): LL => ({ lat: v.lat ?? 37.79, lng: v.lng ?? -122.4 });
export const inArea = (v: Venue, a: Area) => { const p = ll(v); return p.lat <= a.n && p.lat >= a.s && p.lng <= a.e && p.lng >= a.w; };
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
  /** Re-fit only when this changes. Without it the map re-fits whenever the set of venues changes. */
  fitKey?: string;
  /** Called with the visible area after the person pans or zooms (not after an automatic fit). */
  onArea?: (a: Area) => void;
  /** Click a pin for a preview card instead of opening the listing straight away. */
  preview?: boolean;
  /** Extra markers drawn above the price pins, placed at a venue. */
  overlay?: (pos: (v: Venue) => { left: number; top: number }) => React.ReactNode;
  children?: React.ReactNode;
}

export function MapView({ spaces, activeId, onHover, onSelect, focus, static: isStatic, label, overlay, padBottom = 0, fitTo, fitKey, onArea, preview, children }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 600, h: 500 });
  const [view, setView] = useState<{ c: LL; z: number } | null>(null);
  const [pop, setPop] = useState<string | null>(null);
  const [seen, setSeen] = useState<Set<string>>(() => new Set());
  const drag = useRef<{ x: number; y: number; c: LL; moved: boolean } | null>(null);
  const wheel = useRef(0);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  const venues = useMemo(() => {
    const ids = Array.from(new Set(spaces.map(s => s.venueId)));
    const vs = ids.map(id => VENUES.find(v => v.id === id)!).filter(Boolean);
    return vs.length ? vs : fitTo?.length ? fitTo : VENUES.filter(v => v.city === 'San Francisco');
  }, [spaces, fitTo]);
  const key = fitKey ?? venues.map(v => v.id).sort().join('|');
  const sizeKey = `${Math.round(size.w / 80)}x${Math.round(size.h / 80)}x${padBottom}`;
  useEffect(() => {
    if (size.w < 50) return;
    setPop(null);
    if (focus && venues[0]) { setView({ c: ll(venues[0]), z: 15 }); return; }
    const f = fitView(core(venues.map(ll)), size.w, size.h - padBottom);
    const cy = wy(f.c.lat, f.z) + padBottom / 2; // keep the fitted area clear of a panel at the bottom
    setView({ c: { lat: latAt(cy, f.z), lng: f.c.lng }, z: f.z });
  }, [key, sizeKey, !!focus]);

  const v = view ?? { c: { lat: 37.79, lng: -122.4 }, z: 13 };
  const z = v.z;
  const cx = wx(v.c.lng, z), cy = wy(v.c.lat, z);
  const pos = (p: LL) => ({ left: Math.round(wx(p.lng, z) - cx + size.w / 2), top: Math.round(wy(p.lat, z) - cy + size.h / 2) });
  const areaOf = (c: LL, zz: number): Area => {
    const x = wx(c.lng, zz), y = wy(c.lat, zz);
    return { n: latAt(y - size.h / 2, zz), s: latAt(y + size.h / 2 - padBottom, zz), w: lngAt(x - size.w / 2, zz), e: lngAt(x + size.w / 2, zz) };
  };
  // Every move the person makes goes through here, so search-as-I-move hears about it.
  const moveTo = (c: LL, nz: number) => {
    const zz = Math.max(MIN_Z, Math.min(MAX_Z, nz));
    setView({ c, z: zz });
    onArea?.(areaOf(c, zz));
  };
  // Zoom keeping the point under the pointer still (or the centre, from the buttons).
  const zoomAt = (nz: number, px?: number, py?: number) => {
    const zz = Math.max(MIN_Z, Math.min(MAX_Z, nz));
    if (px === undefined || py === undefined) return moveTo(v.c, zz);
    const at = { lng: lngAt(cx + px - size.w / 2, z), lat: latAt(cy + py - size.h / 2, z) };
    const ncx = wx(at.lng, zz) - (px - size.w / 2), ncy = wy(at.lat, zz) - (py - size.h / 2);
    moveTo({ lng: lngAt(ncx, zz), lat: latAt(ncy, zz) }, zz);
  };

  // Wheel zoom needs a non-passive listener to stop the page scrolling.
  const latest = useRef({ zoomAt, z });
  latest.current = { zoomAt, z };
  useEffect(() => {
    const el = box.current; if (!el || isStatic) return;
    const on = (e: WheelEvent) => {
      e.preventDefault();
      wheel.current += e.deltaY;
      if (Math.abs(wheel.current) < 60) return;
      const r = el.getBoundingClientRect();
      latest.current.zoomAt(latest.current.z + (wheel.current < 0 ? 1 : -1), e.clientX - r.left, e.clientY - r.top);
      wheel.current = 0;
    };
    el.addEventListener('wheel', on, { passive: false });
    return () => el.removeEventListener('wheel', on);
  }, [isStatic]);

  // Tiles covering the box.
  const n = 2 ** z;
  const x0 = Math.floor((cx - size.w / 2) / TILE), x1 = Math.floor((cx + size.w / 2) / TILE);
  const y0 = Math.max(0, Math.floor((cy - size.h / 2) / TILE)), y1 = Math.min(n - 1, Math.floor((cy + size.h / 2) / TILE));
  const tiles: { k: string; src: string; label: string; left: number; top: number }[] = [];
  for (let tx = x0; tx <= x1; tx++) for (let ty = y0; ty <= y1; ty++) {
    tiles.push({ k: `${z}/${tx}/${ty}`, src: TILE_URL(z, ((tx % n) + n) % n, ty), label: LABEL_URL(z, ((tx % n) + n) % n, ty), left: Math.round(tx * TILE - cx + size.w / 2), top: Math.round(ty * TILE - cy + size.h / 2) });
  }

  // One pin per venue showing the lowest price; pins that would overlap merge into a cluster that zooms in.
  // The active and previewed venues always keep their own pin.
  const byVenue = new Map<string, Space[]>();
  spaces.forEach(s => byVenue.set(s.venueId, [...(byVenue.get(s.venueId) ?? []), s]));
  type C = { at: LL; left: number; top: number; venues: { vid: string; list: Space[] }[] };
  const clusters: C[] = [];
  const activeVenue = activeId ? spaces.find(s => s.id === activeId)?.venueId : undefined;
  const keep = (vid: string) => vid === activeVenue || vid === pop;
  Array.from(byVenue.entries()).forEach(([vid, list]) => {
    const at = ll(venueOf(list[0])); const p = pos(at);
    const near = keep(vid) || isStatic ? undefined
      : clusters.find(c => !c.venues.some(x => keep(x.vid)) && Math.abs(c.left - p.left) < 70 && Math.abs(c.top - p.top) < 30);
    if (near) {
      near.venues.push({ vid, list });
      const k = near.venues.length;
      near.at = { lat: (near.at.lat * (k - 1) + at.lat) / k, lng: (near.at.lng * (k - 1) + at.lng) / k };
      const q = pos(near.at); near.left = q.left; near.top = q.top;
    } else clusters.push({ at, left: p.left, top: p.top, venues: [{ vid, list }] });
  });

  const onDown = (e: React.PointerEvent) => {
    if (isStatic || (e.target as HTMLElement).closest('button, a, .mk-mappop')) return;
    drag.current = { x: e.clientX, y: e.clientY, c: v.c, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true;
    setView({ c: { lng: lngAt(wx(d.c.lng, z) - dx, z), lat: latAt(wy(d.c.lat, z) - dy, z) }, z });
  };
  const onUp = () => {
    const d = drag.current; drag.current = null;
    if (!d) return;
    if (d.moved) onArea?.(areaOf(v.c, z)); else setPop(null); // a plain click on the map closes the preview
  };
  const onDouble = (e: React.MouseEvent) => {
    if (isStatic || (e.target as HTMLElement).closest('button, a, .mk-mappop')) return;
    const r = box.current!.getBoundingClientRect();
    zoomAt(z + 1, e.clientX - r.left, e.clientY - r.top);
  };

  const openPin = (vid: string, id: string) => {
    setSeen(s => new Set(s).add(vid));
    if (preview) setPop(p => (p === vid ? null : vid)); else onSelect?.(id);
  };

  // Preview card for the clicked pin, kept inside the map.
  const popList = pop ? byVenue.get(pop) : undefined;
  let popCard: React.ReactNode = null;
  if (pop && popList) {
    const ven = venueOf(popList[0]);
    const p = pos(ll(ven));
    const W = Math.min(300, size.w - 24);
    const left = Math.max(12, Math.min(size.w - W - 12, p.left - W / 2));
    const above = p.top > 330;
    const cheapest = popList.reduce((a, b) => (a.price <= b.price ? a : b));
    popCard = (
      <div className="mk-mappop" style={{ left, width: W, ...(above ? { bottom: size.h - p.top + 40 } : { top: p.top + 12 }) }} role="dialog" aria-label={ven.name}>
        <button type="button" className="mk-mappop__x" aria-label="Close" onClick={() => setPop(null)}><X /></button>
        <button type="button" className="mk-mappop__main" onClick={() => onSelect?.(cheapest.id)}>
          <Photo src={cheapest.photos[0]} className="mk-mappop__img" />
          <span className="mk-mappop__body">
            <b>{ven.name}</b>
            <span className="mk-mappop__meta">{ven.hood} · <Rating value={ven.rating} compact /></span>
          </span>
        </button>
        <ul className="mk-mappop__list">
          {popList.slice(0, 4).map(s => (
            <li key={s.id}><button type="button" onClick={() => onSelect?.(s.id)} onMouseEnter={() => onHover?.(s.id)} onMouseLeave={() => onHover?.(null)}>
              <span>{s.name}</span><b>{priceLabel(s)}</b>
            </button></li>
          ))}
          <li className="mk-mappop__venue"><Link to={`/marketplace/search/venue/${ven.id}`}>{popList.length > 4 ? `See all ${popList.length} spaces here` : 'View venue'} →</Link></li>
        </ul>
      </div>
    );
  }

  return (
    <div className={`mk-map${isStatic ? ' is-static' : ''}`} ref={box}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => { drag.current = null; }} onDoubleClick={onDouble}>
      <div className="mk-map__tiles" aria-hidden="true">
        {tiles.map(t => <img key={t.k} src={t.src} alt="" draggable={false} style={{ left: t.left, top: t.top }} />)}
        {tiles.map(t => <img key={'l' + t.k} className="mk-map__label" src={t.label} alt="" draggable={false} style={{ left: t.left, top: t.top }} />)}
      </div>

      {clusters.map(c => {
        if (c.left < -60 || c.top < -30 || c.left > size.w + 60 || c.top > size.h + 30) return null;
        if (c.venues.length > 1) {
          const all = c.venues.flatMap(x => x.list);
          const cheapest = all.reduce((a, b) => (a.price <= b.price ? a : b));
          const active = all.some(s => s.id === activeId);
          return (
            <button key={c.venues[0].vid} type="button" className={`mk-pin mk-pin--cluster${active ? ' is-active' : ''}`} style={{ left: c.left, top: c.top }}
              aria-label={`${c.venues.length} venues, ${all.length} spaces, from ${money(cheapest.price)}. Zoom in`}
              onClick={() => moveTo(c.at, z + 2)}>
              <b>{c.venues.length}</b> venues
            </button>
          );
        }
        const { vid, list } = c.venues[0];
        const ven = venueOf(list[0]);
        const cheapest = list.reduce((a, b) => (a.price <= b.price ? a : b));
        const active = list.some(s => s.id === activeId) || pop === vid;
        const text = label ? label(cheapest) : money(cheapest.price);
        if (isStatic) return <span key={vid} className="mk-pin is-active is-dot" style={{ left: c.left, top: c.top }} aria-hidden="true" />;
        return (
          <button key={vid} type="button" className={`mk-pin${active ? ' is-active' : ''}${seen.has(vid) && !active ? ' is-seen' : ''}`} style={{ left: c.left, top: c.top }}
            aria-label={`${ven.name}, from ${text}${list.length > 1 ? `, ${list.length} spaces` : ''}`} aria-expanded={preview ? pop === vid : undefined}
            onMouseEnter={() => onHover?.(cheapest.id)} onMouseLeave={() => onHover?.(null)}
            onFocus={() => onHover?.(cheapest.id)} onBlur={() => onHover?.(null)}
            onClick={() => openPin(vid, active && activeId ? activeId : cheapest.id)}>
            {text}{list.length > 1 && <small>+{list.length - 1}</small>}
          </button>
        );
      })}

      {overlay?.((ven) => pos(ll(ven)))}
      {popCard}
      {children}

      {!isStatic && (
        <div className="mk-map__zoom">
          <button type="button" aria-label="Zoom in" onClick={() => zoomAt(z + 1)}><Plus /></button>
          <button type="button" aria-label="Zoom out" onClick={() => zoomAt(z - 1)}><Minus /></button>
        </div>
      )}
      <span className="mk-map__credit">Tiles © Esri, HERE, Garmin, FAO, NOAA, USGS · © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a></span>
    </div>
  );
}
