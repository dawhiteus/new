import React from 'react';
import { ChevronDown } from 'lucide-react';

/* LiquidSpace Design System v5.2 (Compact density), shared by the Operations, License Admin and
   Transaction Manager pages. Values are the v5.2 tokens (marketplace/v5/liquidspace.css) as hex, because
   charts draw them as SVG attributes, where CSS variables do not work. Nothing is set under 12px.

   Icons: use one only when it is the control itself (search, row menu, close, chevrons, sort, pager, copy),
   when it is the data (star ratings, trend arrows), or on Add / Upload / Download buttons and → links.
   No icons beside text that already says the same thing: no tiles on summary cards, page headers, tabs or labels. */

export const T = {
  // Ocean (brand blue) scale, light to dark. ls500 is Ocean 500, the link and accent blue.
  ls50: '#F3F8FB', ls100: '#E7EFF4', ls200: '#B8D2E3', ls300: '#80B0CE', ls400: '#4088B5',
  ls500: '#00609C', ls600: '#004F80', ls700: '#004369', ls900: '#00293A',
  purple: '#7A5CC2', purple50: '#F2EEFA',
  success: '#29A74A', warning: '#E3A23B', danger: '#D9534F',
  page: '#F7F9FA', card: '#FFFFFF', hairline: '#EEF2F5', border: '#DCE4E9', borderStrong: '#C5D0D7', control: '#8796A0',
  heading: '#00293A', text: '#1F2D36', secondary: '#4E5D68', muted: '#66757F', disabled: '#7A8A95',
  shadowCard: '0 1px 2px rgba(0,41,58,.05), 0 8px 24px rgba(0,41,58,.06)',
  // Tinted status pairs: [ground, line, text]. v5.2 status colour is quiet: a tint and a darker word.
  tint: {
    blue: ['#E7EFF4', '#B8D2E3', '#00609C'], green: ['#EBF5ED', '#C9E6D0', '#1E7B3C'], amber: ['#FFF1DE', '#F6D8A8', '#9A5B00'],
    red: ['#FCEBEA', '#F3C4C1', '#B3261E'], slate: ['#EEF2F5', '#DCE4E9', '#4E5D68'], purple: ['#F2EEFA', '#DCD2F1', '#5B3FA6'],
  },
} as const;

/** Categorical data palette: Ocean first, then teal, Deep Sea, amber and a light Ocean. No purple. */
export const DATA = [T.ls500, '#2E9E8B', T.ls900, '#E08A3C', T.ls200];

export const FONT = '"DM Sans", system-ui, -apple-system, "Segoe UI", sans-serif';
export const NUM: React.CSSProperties = { fontVariantNumeric: 'tabular-nums' };

export function Card({ children, pad = 20, style }: { children: React.ReactNode; pad?: number | string; style?: React.CSSProperties }) {
  return <div style={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 16, boxShadow: T.shadowCard, padding: pad, ...style }}>{children}</div>;
}

/** Uppercase section label that sits above a card or row of cards. */
export const Eyebrow = ({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) =>
  <div style={{ fontSize: 12, fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', color: T.muted, marginBottom: 10, fontFamily: FONT, ...style }}>{children}</div>;

export function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return <section><Eyebrow>{label}</Eyebrow>{children}</section>;
}

export const CardHead = ({ title, sub, right, style }: { title: string; sub?: React.ReactNode; right?: React.ReactNode; style?: React.CSSProperties }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, marginBottom: 16, flexWrap: 'wrap', ...style }}>
    <div>
      <div style={{ fontSize: 16, fontWeight: 600, color: T.heading, fontFamily: FONT }}>{title}</div>
      {sub && <div style={{ fontSize: 13, color: T.muted, marginTop: 2 }}>{sub}</div>}
    </div>
    {right && <div style={{ flexShrink: 0, maxWidth: '100%' }}>{right}</div>}
  </div>
);

/** Small tinted icon tile, as on the License Tracker overview cards. */
export const IconTile = ({ tone = 'blue', children, size = 32 }: { tone?: keyof typeof T.tint; children: React.ReactNode; size?: number }) => {
  const [bg, bd, fg] = T.tint[tone];
  return <div style={{ width: size, height: size, borderRadius: 10, background: bg, border: `1px solid ${bd}`, color: fg, display: 'grid', placeItems: 'center', flexShrink: 0 }}>{children}</div>;
};

/** Tinted badge: 50 fill, 200 border, 700 text, 11 / 600. */
export function Badge({ tone = 'blue', children, style }: { tone?: keyof typeof T.tint; children: React.ReactNode; style?: React.CSSProperties }) {
  const [bg, bd, fg] = T.tint[tone];
  return <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 600, lineHeight: '18px', background: bg, border: `1px solid ${bg}`, color: fg, borderRadius: 9999, padding: '1px 8px', whiteSpace: 'nowrap', fontFamily: FONT, ...NUM, ...style }}>{children}</span>;
}

export const btn = {
  primary: { display: 'inline-flex', alignItems: 'center', gap: 8, height: 36, padding: '0 14px', borderRadius: 6, fontSize: 14, fontWeight: 600, background: T.ls900, color: '#fff', border: `1px solid ${T.ls900}`, cursor: 'pointer', fontFamily: FONT, whiteSpace: 'nowrap' } as React.CSSProperties,
  secondary: { display: 'inline-flex', alignItems: 'center', gap: 8, height: 36, padding: '0 14px', borderRadius: 6, fontSize: 14, fontWeight: 600, background: '#fff', color: T.heading, border: `1px solid ${T.ls900}`, cursor: 'pointer', fontFamily: FONT, whiteSpace: 'nowrap' } as React.CSSProperties,
  link: { display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 14, fontWeight: 600, color: T.ls500, background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontFamily: FONT } as React.CSSProperties,
};

/** Header filter control for the light page header: label: value with a chevron. */
export function FilterButton({ label, value, icon, onClick }: { label?: string; value: string; icon?: React.ReactNode; onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick} className="wm-filter" style={{ ...btn.secondary, borderColor: T.control, fontWeight: 500 }}>
      {icon}
      {label && <span style={{ color: T.muted }}>{label}:</span>}
      <span style={{ fontWeight: 600, color: T.heading }}>{value}</span>
      <ChevronDown style={{ width: 14, height: 14, color: T.muted }} />
    </button>
  );
}

/** v4 table header cell + body cell styles. */
export const th: React.CSSProperties = { height: 40, padding: '0 12px', textAlign: 'left', fontSize: 12, fontWeight: 600, letterSpacing: '.06em', textTransform: 'uppercase', color: T.secondary, whiteSpace: 'nowrap', background: T.page, borderBottom: `1px solid ${T.border}`, fontFamily: FONT };
export const td: React.CSSProperties = { height: 44, padding: '0 12px', fontSize: 13, color: T.text, borderBottom: `1px solid ${T.hairline}`, whiteSpace: 'nowrap', fontFamily: FONT, ...NUM };

/** Thin progress bar (6px). */
export const Bar = ({ pct, color = T.ls500 }: { pct: number; color?: string }) => (
  <div style={{ height: 6, background: T.hairline, borderRadius: 9999, overflow: 'hidden' }}>
    <div style={{ width: `${Math.min(100, pct)}%`, height: '100%', background: color, borderRadius: 9999 }} />
  </div>
);

export const axisTick = { fontSize: 12, fill: T.muted, fontFamily: FONT };
export const tooltipStyle: React.CSSProperties = { borderRadius: 10, border: `1px solid ${T.border}`, fontSize: 12, fontFamily: FONT, boxShadow: '0 2px 6px rgba(0,41,58,.06), 0 16px 36px rgba(0,41,58,.11)' };

// ─── Shared list-page parts (Requirements, Tasks, License Admin) ──────────────

type Tone = keyof typeof T.tint;
const TONES: Record<string, Tone> = {
  active: 'green', completed: 'green', paid: 'green', executed: 'green', approved: 'green', 'on track': 'green',
  draft: 'slate', archived: 'slate', inactive: 'slate', cancelled: 'slate', unassigned: 'slate', 'month-to-month': 'slate',
  // Pipeline stages are progress, not warnings: they share the quiet Ocean tint (v5.2 restrained colour).
  intake: 'blue', 'in progress': 'blue', future: 'blue', scheduled: 'blue', open: 'blue', upcoming: 'blue',
  evaluation: 'blue', proposal: 'blue', negotiation: 'blue', shortlist: 'blue', review: 'blue', contracting: 'blue', execution: 'blue',
  pending: 'amber', due: 'amber', 'not started': 'amber', 'expiring soon': 'amber', 'renewal due': 'amber',
  overdue: 'red', expired: 'red', failed: 'red', 'at risk': 'red',
};
export const toneFor = (label: string): Tone => TONES[label.trim().toLowerCase()] ?? 'slate';

/** Pipeline stage pill: one Ocean ramp that deepens as a requirement moves on (matches the board's
 *  column chips), so stages read apart at a glance without a rainbow. Status (Active, At risk) stays
 *  a separate badge with its own status colours. */
const STAGE_PILL: Record<string, [string, string]> = {
  intake: ['#EEF2F5', '#4E5D68'],
  evaluation: ['#E7EFF4', '#00609C'],
  proposal: ['#B8D2E3', '#004369'],
  contracting: ['#80B0CE', '#00293A'],
  execution: ['#00293A', '#FFFFFF'],
};
export function StageBadge({ stage }: { stage: string }) {
  const c = STAGE_PILL[stage.trim().toLowerCase()];
  if (!c) return <StatusBadge label={stage} />;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', height: 22, padding: '0 10px', borderRadius: 9999, background: c[0], color: c[1],
      font: `600 12px/1 ${FONT}`, whiteSpace: 'nowrap' }}>{stage}</span>
  );
}

/** Status / stage badge: tinted, 12 / 600, tone picked from the label. */
export function StatusBadge({ label, tone }: { label: string; tone?: Tone }) {
  return <Badge tone={tone ?? toneFor(label)} style={{ padding: '1px 10px' }}>{label}</Badge>;
}

const CHEVRON = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%236B7280' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`;

/** v5.2 native select (form fields and short filters): 36 high, radius 10 like .ls-input, control border. */
export const selectStyle: React.CSSProperties = {
  appearance: 'none', WebkitAppearance: 'none', height: 36, padding: '0 32px 0 12px', borderRadius: 10,
  border: `1px solid ${T.control}`, background: `#fff ${CHEVRON} no-repeat right 10px center`, color: T.text,
  fontSize: 13, fontWeight: 500, fontFamily: FONT, cursor: 'pointer', outline: 'none',
};

export function SelectFilter({ value, onChange, allLabel, options }: { value: string; onChange: (v: string) => void; allLabel: string; options: string[] }) {
  return (
    <select value={value} onChange={e => onChange(e.target.value)} style={{ ...selectStyle, color: value ? T.ls500 : T.text, borderColor: value ? T.ls500 : T.control, background: `${value ? T.ls100 : '#fff'} ${CHEVRON} no-repeat right 10px center` }}>
      <option value="">{allLabel}</option>
      {options.map(o => <option key={o} value={o}>{o}</option>)}
    </select>
  );
}

/** Table footer: rows-per-page and range on the left, compact pager on the right. */
export function Pager({ pageSize, onPageSize, page, totalPages, onPage, start, count, total }: {
  pageSize: number; onPageSize: (n: number) => void; page: number; totalPages: number; onPage: (p: number) => void; start: number; count: number; total: number;
}) {
  const pb = (on: boolean, disabled = false): React.CSSProperties => ({ minWidth: 32, height: 32, padding: '0 10px', borderRadius: 6, border: on ? `1px solid ${T.ls500}` : `1px solid transparent`, background: on ? T.ls100 : 'transparent', color: on ? T.ls500 : disabled ? T.disabled : T.text, fontSize: 13, fontWeight: on ? 600 : 500, fontFamily: FONT, cursor: disabled ? 'default' : 'pointer' });
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, padding: '12px 20px', borderTop: `1px solid ${T.border}`, fontSize: 13, color: T.muted, fontFamily: FONT, ...NUM }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span>Rows per page</span>
        <select value={pageSize} onChange={e => onPageSize(Number(e.target.value))} style={{ ...selectStyle, height: 32 }}>
          {[10, 25, 50].map(n => <option key={n} value={n}>{n}</option>)}
        </select>
        <span>{total === 0 ? '0' : `${start + 1}–${start + count}`} of {total}</span>
      </div>
      <div style={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
        <button onClick={() => onPage(Math.max(1, page - 1))} disabled={page === 1} style={pb(false, page === 1)}>Previous</button>
        {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => <button key={p} onClick={() => onPage(p)} style={pb(p === page)}>{p}</button>)}
        <button onClick={() => onPage(Math.min(totalPages, page + 1))} disabled={page === totalPages} style={pb(false, page === totalPages)}>Next</button>
      </div>
    </div>
  );
}

/** Label-first stat card with a tinted icon tile (as on the Dashboard). */
export function StatCard({ label, value, detail, icon, tone = 'blue', valueColor }: { label: string; value: React.ReactNode; detail?: React.ReactNode; icon?: React.ReactNode; tone?: Tone; valueColor?: string }) {
  return (
    <Card pad="20px 22px">
      {icon && <IconTile tone={tone}>{icon}</IconTile>}
      <div style={{ fontSize: 12, fontWeight: 600, letterSpacing: '.06em', textTransform: 'uppercase', color: T.muted, marginTop: icon ? 14 : 0, fontFamily: FONT }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 700, color: valueColor ?? T.heading, lineHeight: 1.15, margin: '4px 0 2px', letterSpacing: '-0.02em', fontFamily: FONT, ...NUM }}>{value}</div>
      {detail && <div style={{ fontSize: 12, color: T.muted, lineHeight: 1.45 }}>{detail}</div>}
    </Card>
  );
}

/** Table header cell for sortable list tables. */
export const thList: React.CSSProperties = { ...th, padding: '0 16px', cursor: 'pointer', userSelect: 'none' };
export const tdList: React.CSSProperties = { height: 44, padding: '0 16px', fontSize: 13, color: T.text, fontFamily: FONT, borderTop: `1px solid ${T.hairline}`, whiteSpace: 'nowrap', ...NUM };
