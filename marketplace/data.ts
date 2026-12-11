// Marketplace data for the Search & Browse prototype.
// Venues and spaces are real listings from LiquidSpace Pulse (pulse-listings.ts): San Francisco plus 12 more US cities.
// Members, colleagues, bookings, collections and messages are made up (Northwind Labs).
import { PULSE_CITIES, PULSE_HOODS, PULSE_LABELS, PULSE_SPACES, PULSE_VENUES } from './pulse-listings';
import { PULSE_REVIEWS, PULSE_REVIEW_STATS } from './pulse-reviews';
import { PULSE_CLOSED, PULSE_IWG, PULSE_NEW } from './pulse-venue-status';

export type SpaceType = 'desk' | 'meeting' | 'office' | 'event';
export type PriceUnit = 'hour' | 'day' | 'month';
export type Scene = 'lounge' | 'desks' | 'meeting' | 'office' | 'event' | 'library';

export interface Venue {
  id: string;
  city: string;
  name: string;
  hood: string;
  address: string;
  kind: string;
  rating: number;
  reviews: number;
  pro: boolean;
  about: string;
  hours: string;
  amenities: string[];
  x: number; // position on the prototype map, 0–1000
  y: number; // 0–700
  host: { name: string; role: string; replies: string };
  lat?: number;
  lng?: number;
}

export interface Space {
  id: string;
  venueId: string;
  type: SpaceType;
  name: string;        // what the space is, place-first titles come from venue + name
  capacity: number;
  price: number;
  unit: PriceUnit;
  instant: boolean;    // false = request to book
  scene: Scene;
  /** Real photos (free Unsplash licence, see public/marketplace/photos/CREDITS.tsv). First is the cover. */
  photos: string[];
  tone: number;        // 0–3, varies the placeholder photo
  rating: number;
  reviews: number;
  amenities: string[];
  description: string;
  openFrom: number;    // first bookable hour
  openTo: number;      // last hour (exclusive)
  booked: number[];    // hours already taken on the selected day
  /** Pulse workspace id (first 8 characters) and listing photo id, for real data. */
  pulseId?: string;
  pulsePhotos?: string[];
}

export const TYPE_LABEL: Record<SpaceType, string> = {
  desk: 'Desk', meeting: 'Meeting room', office: 'Private office', event: 'Event space',
};

export const TYPE_PLURAL: Record<SpaceType, string> = {
  desk: 'Desks', meeting: 'Meeting rooms', office: 'Offices', event: 'Event spaces',
};

/** A space's own amenities from its Pulse listing; when it lists none, the venue's (all its spaces together). */
/** How many listings at the venue match this one (same type, size, price and terms): production shows "24 available". */
const LIKE_KEY = (s: Space) => [s.venueId, s.type, s.capacity, s.price, s.unit].join('|');
let LIKE: Map<string, number> | null = null;
export const likeCount = (s: Space) => {
  if (!LIKE) { LIKE = new Map(); SPACES.forEach(x => LIKE!.set(LIKE_KEY(x), (LIKE!.get(LIKE_KEY(x)) ?? 0) + 1)); }
  return LIKE.get(LIKE_KEY(s)) ?? 1;
};
/** A space with its own lockable door (from its Pulse amenities). */
export const isPrivate = (s: Space) => s.amenities.includes('Lockable door');
/** Venue status from Pulse: closed (not taking bookings), new in the last 12 months, run by IWG (Regus, Spaces). */
export const isClosed = (venueId: string) => PULSE_CLOSED.includes(venueId);
export const isNew = (venueId: string) => PULSE_NEW.includes(venueId);
export const isIwg = (venueId: string) => PULSE_IWG.includes(venueId);
/** A line about each San Francisco neighbourhood, as production shows under the address. */
export const HOOD_LINE: Record<string, string> = {
  SoMa: 'Tech offices, galleries and converted warehouses south of Market Street.',
  Embarcadero: 'The waterfront by the Ferry Building, with BART and ferries close by.',
  'Jackson Square': 'The city\'s oldest commercial district, brick buildings and design showrooms.',
  'Financial District': 'The business centre of the city, a short walk from BART and Muni.',
  'North Beach': 'Cafes and restaurants between Chinatown and Telegraph Hill.',
  'South Beach': 'Along the bay near the ballpark, with Caltrain a few blocks away.',
  'Outer Sunset': 'A quiet residential area by Ocean Beach and Golden Gate Park.',
  'Union Square': 'Shops, hotels and theatres at the centre of downtown.',
  Marina: 'Shops and parks on the northern waterfront by the Presidio.',
  'Mid Market': 'Between Civic Center and downtown, home to many tech offices.',
  Mission: 'Murals, restaurants and two BART stations along Mission Street.',
};
export const amenitiesOf = (sp: Space) => (sp.amenities.length ? sp.amenities : venueOf(sp).amenities);

export const CITIES = PULSE_CITIES;
export const HOODS_BY_CITY = PULSE_HOODS;
export const CITY_LABELS = PULSE_LABELS;
export const HOODS = PULSE_HOODS['San Francisco'];
const CITY_ALIASES: Record<string, string> = {
  sf: 'San Francisco', 'san fran': 'San Francisco', nyc: 'New York', manhattan: 'New York', 'new york city': 'New York',
  la: 'Los Angeles', dc: 'Washington', 'd.c.': 'Washington', 'washington dc': 'Washington', 'washington, dc': 'Washington',
};
/** The city a Where box value names, if any: "Chicago", "chicago, il", "NYC", "LA", "Chi" all resolve. */
export function resolveCity(where: string): string | undefined {
  const q = where.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!q) return undefined;
  if (CITY_ALIASES[q]) return CITY_ALIASES[q];
  return CITIES.find(c => q.includes(c.toLowerCase()))
    ?? (q.length >= 3 ? CITIES.find(c => c.toLowerCase().startsWith(q)) : undefined);
}

// Real listings from LiquidSpace Pulse. See pulse-listings.ts.
// Ratings and review counts come from every review of the venue in Pulse.
export const VENUES: Venue[] = PULSE_VENUES.map(v => {
  const st = PULSE_REVIEW_STATS[v.id];
  return st ? { ...v, reviews: st[0], rating: st[1] } : { ...v, reviews: 0 };
});
const STAT_OF = new Map(VENUES.map(v => [v.id, v]));
const TYPE_WORD: Record<SpaceType, string> = { desk: 'Desk space', meeting: 'Meeting room', office: 'Private office', event: 'Event space' };
export const SPACES: Space[] = PULSE_SPACES.map(sp => ({
  ...sp, photos: [], rating: STAT_OF.get(sp.venueId)!.rating, reviews: STAT_OF.get(sp.venueId)!.reviews,
  description: `${TYPE_WORD[sp.type]} for ${sp.capacity > 1 ? `up to ${sp.capacity}` : 'one'} at ${PULSE_VENUES.find(v => v.id === sp.venueId)!.name}.`,
}));

// Photos: the space's own listing photos from LiquidSpace, then other photos of the same venue, then stock.
const VENUE_PHOTOS = new Map<string, string[]>();
const PHOTO_COUNT: Record<Scene, number> = { desks: 6, lounge: 7, meeting: 9, office: 6, event: 5, library: 4 };
const photo = (scene: Scene, n: number) => `/marketplace/photos/${scene}-${(n % PHOTO_COUNT[scene]) + 1}.jpg`;
export const listingPhoto = (id: string) => `https://liquidspace.com/Picture/Index/${id}`;
{
  const own = new Map(PULSE_SPACES.map(p => [p.id, p.pulsePhotos]));
  const byVenue = new Map<string, string[]>();
  PULSE_SPACES.forEach(p => byVenue.set(p.venueId, [...(byVenue.get(p.venueId) ?? []), ...p.pulsePhotos]));
  SPACES.forEach((sp, i) => {
    const mine = own.get(sp.id) ?? [];
    const venueMates = byVenue.get(sp.venueId) ?? [];
    const real = [...mine, ...venueMates.filter(id => !mine.includes(id))].slice(0, 4).map(listingPhoto);
    const second: Scene = sp.scene === 'meeting' ? 'lounge' : 'meeting';
    const stock = [photo(sp.scene, i), photo(second, i + 3), photo(sp.scene === 'lounge' ? 'desks' : 'lounge', i + 1)];
    sp.photos = [...real, ...stock].slice(0, Math.max(3, real.length));
  });
  byVenue.forEach((ids, vid) => VENUE_PHOTOS.set(vid, Array.from(new Set(ids)).map(listingPhoto)));
}


const VENUE_BY_ID = new Map(VENUES.map(v => [v.id, v]));
export const venueOf = (s: Space) => VENUE_BY_ID.get(s.venueId)!;
export const venueById = (id: string) => VENUE_BY_ID.get(id);
/** Venues Northwind Labs prefers for its people (demo company setting): its PRO venues and about one in four others. */
const PREFERRED = new Set(VENUES.filter((v, i) => v.pro || (v.id.length * 7 + i) % 4 === 0).map(v => v.id));
export const isPreferred = (venueId: string) => PREFERRED.has(venueId);
export const spacesAt = (venueId: string) => SPACES.filter(s => s.venueId === venueId);
/** Every photo of a venue (all its listings), or its spaces' photos when it has none of its own. */
export const venuePhotos = (venueId: string) => {
  const own = VENUE_PHOTOS.get(venueId) ?? [];
  return own.length ? own : Array.from(new Set(spacesAt(venueId).flatMap(s => s.photos)));
};
/** A listing's full gallery: its own photos first, then the rest of the venue's. */
export const galleryOf = (s: Space) => { const own = s.photos; return [...own, ...venuePhotos(s.venueId).filter(p => !own.includes(p))]; };
const SPACE_BY_ID = new Map(SPACES.map(s => [s.id, s]));
export const spaceById = (id: string) => SPACE_BY_ID.get(id);

// Member and company
export const MEMBER = { first: 'Alex', last: 'Rivera', initials: 'AR', email: 'alex.rivera@northwindlabs.example', team: 'Product design', office: 'Northwind Labs HQ, Mid Market' };
export const COMPANY = { name: 'Northwind Labs', budget: 400, spentBefore: 49, approver: 'Morgan Lee' };

export interface Person { id: string; name: string; initials: string; team: string; }

// Stock headshots (free Unsplash licence, see public/marketplace/people/CREDITS.tsv), by initials.
export const PHOTO_BY_INITIALS: Record<string, string> = {
  AR: '/marketplace/people/me.jpg', PS: '/marketplace/people/p1.jpg', TB: '/marketplace/people/p2.jpg', AD: '/marketplace/people/p3.jpg',
  KM: '/marketplace/people/p4.jpg', LN: '/marketplace/people/p5.jpg', ML: '/marketplace/people/p6.jpg',
};
export const PEOPLE: Person[] = [
  { id: 'p1', name: 'Priya Shah', initials: 'PS', team: 'Engineering' },
  { id: 'p2', name: 'Tom Becker', initials: 'TB', team: 'Product design' },
  { id: 'p3', name: 'Ana Duarte', initials: 'AD', team: 'Sales' },
  { id: 'p4', name: 'Kofi Mensah', initials: 'KM', team: 'Engineering' },
  { id: 'p5', name: 'Lena Novak', initials: 'LN', team: 'Finance' },
  { id: 'p6', name: 'Morgan Lee', initials: 'ML', team: 'Product design' },
];

export interface TeamPlan { personId: string; day: string; spaceId: string; from: number; to: number; }
export const TEAM_WEEK: TeamPlan[] = [
  { personId: 'p1', day: 'Fri, Dec 11', spaceId: 'hl-pass', from: 9, to: 17 },
  { personId: 'p2', day: 'Fri, Dec 11', spaceId: 'hl-pass', from: 10, to: 16 },
  { personId: 'p3', day: 'Mon, Dec 14', spaceId: 'at-pass', from: 9, to: 17 },
  { personId: 'p4', day: 'Tue, Dec 15', spaceId: 'lk-pass', from: 9, to: 15 },
  { personId: 'p6', day: 'Tue, Dec 15', spaceId: 'fd-m4', from: 13, to: 15 },
  { personId: 'p5', day: 'Wed, Dec 16', spaceId: 'at-pass', from: 8, to: 16 },
];

export interface Activity { personId: string; when: string; text: string; spaceId: string; following: boolean; mine?: boolean; }
export const ACTIVITY: Activity[] = [
  { personId: 'p1', when: 'Dec 9', text: 'booked a day pass for Friday', spaceId: 'hl-pass', following: true },
  { personId: 'p6', when: 'Dec 8', text: 'worked from', spaceId: 'fd-m4', following: true },
  { personId: 'p3', when: 'Dec 8', text: 'rated 5 stars', spaceId: 'at-pass', following: false },
  { personId: 'p4', when: 'Dec 7', text: 'saved to Collections', spaceId: 'lk-pass', following: true },
  { personId: 'p5', when: 'Dec 4', text: 'worked from', spaceId: 'at-pass', following: false },
];

/** Written reviews from Pulse: first names only. spaceId is null when the reviewed space is not in the demo. */
export interface Review { name: string; date: string; rating: number; text: string; venueId: string; spaceId: string | null; }
export const REVIEWS: Review[] = PULSE_REVIEWS;
export const reviewsOf = (venueId: string) => REVIEWS.filter(r => r.venueId === venueId);
export const longDate = (iso: string) => `${MONTHS[+iso.slice(5, 7) - 1].slice(0, 3)} ${+iso.slice(8, 10)}, ${iso.slice(0, 4)}`;

// Fill in thread venues and subjects from the bookings they belong to.
export interface Booking {
  id: string; spaceId: string; date: string; dateLabel: string; from: number; to: number; people: number;
  total: number; status: 'Confirmed' | 'Requested' | 'Completed' | 'Cancelled' | 'Did not attend'; visible: boolean; note?: string;
  /** A tour of a monthly space rather than a booking. */
  kind?: 'tour'; tourBy?: 'In person' | 'Video call';
}

export const INITIAL_BOOKINGS: Booking[] = [
  { id: 'b-301', spaceId: 'fd-m4', date: '2026-12-15', dateLabel: 'Tue, Dec 15', from: 13, to: 15, people: 3, total: 96, status: 'Confirmed', visible: true },
  { id: 'b-288', spaceId: 'at-pass', date: '2026-11-24', dateLabel: 'Tue, Nov 24', from: 9, to: 17, people: 1, total: 55, status: 'Completed', visible: true },
  { id: 'b-276', spaceId: 'hl-m6', date: '2026-11-17', dateLabel: 'Tue, Nov 17', from: 10, to: 11, people: 4, total: 65, status: 'Completed', visible: true },
  { id: 'b-262', spaceId: 'lk-pass', date: '2026-11-05', dateLabel: 'Thu, Nov 5', from: 9, to: 17, people: 1, total: 30, status: 'Completed', visible: false },
  { id: 'b-251', spaceId: 'gw-m4', date: '2026-10-22', dateLabel: 'Thu, Oct 22', from: 14, to: 16, people: 2, total: 0, status: 'Cancelled', visible: false },
  { id: 'b-240', spaceId: 'ss-pass', date: '2026-10-09', dateLabel: 'Fri, Oct 9', from: 9, to: 17, people: 1, total: 25, status: 'Completed', visible: true },
];

export type CollectionSection = 'shortlist' | 'favorites' | 'recommended';
/** spaceIds are Favorites. Shortlist holds the top candidates; Recommended is suggested by LiquidSpace. */
export interface Collection {
  id: string; name: string; spaceIds: string[]; shared: string[]; note: string;
  shortlist: string[]; recommended: string[]; description?: string; notes?: Record<string, string>;
}
export const INITIAL_COLLECTIONS: Collection[] = [
  { id: 'c-saved', name: 'Saved', spaceIds: ['hl-pass', 'fd-m4', 'at-m6'], shared: [], note: 'Spaces you save with the heart', shortlist: [], recommended: ['ss-pass', 'gw-m4'] },
  { id: 'c-offsite', name: 'Q1 offsite options', spaceIds: ['p9-e80', 'at-m16', 'hl-m12'], shared: ['p6', 'p3'], note: 'Shared with Morgan and Ana',
    shortlist: ['fd-e40'], recommended: ['gw-m10', 'fd-m10', 'ng-m8'], description: 'Two days in late January for 30 to 40 people. Needs a main room and two breakouts.',
    notes: { 'fd-e40': 'Morgan visited, good light and catering on site', 'p9-e80': 'Bigger than we need' } },
  { id: 'c-west', name: 'Near home', spaceIds: ['ss-pass', 'lk-pass'], shared: [], note: 'Only you', shortlist: [], recommended: ['ss-m4'] },
  { id: 'c-team', name: 'Design team days', spaceIds: ['lk-m6', 'by-m8'], shared: ['p2', 'p6'], note: 'Shared with Tom and Morgan', shortlist: ['hl-m6'], recommended: ['at-m6', 'ng-m8'] },
];

export interface Message { from: 'me' | 'them'; text: string; at: string; }
export interface Thread { id: string; who: string; venueId: string; subject: string; bookingId?: string; unread: boolean; messages: Message[]; }
export const INITIAL_THREADS: Thread[] = [
  { id: 't1', who: '', venueId: '', subject: '', bookingId: 'b-301', unread: true, messages: [
    { from: 'me', text: 'Hi, could we have a screen with HDMI in the room on Tuesday?', at: 'Dec 9, 4:12 PM' },
    { from: 'them', text: 'Yes, the room has a screen with HDMI and USB-C. Ask at the front desk for the clicker.', at: 'Dec 9, 4:40 PM' },
  ] },
  { id: 't2', who: '', venueId: '', subject: '', bookingId: 'b-288', unread: false, messages: [
    { from: 'me', text: 'Is there somewhere to leave a bike?', at: 'Nov 23, 9:02 AM' },
    { from: 'them', text: 'Yes, there is bike parking in the building. Show your booking at reception.', at: 'Nov 23, 9:30 AM' },
  ] },
  { id: 't3', who: 'LiquidSpace support', venueId: '', subject: 'Your monthly budget', unread: false, messages: [
    { from: 'them', text: 'Northwind Labs gives you $400 a month for workspace. Bookings over that go to Morgan Lee for approval.', at: 'Nov 2, 10:00 AM' },
  ] },
];

// Helpers
export const money = (n: number) => n === 0 ? 'Free' : '$' + n.toLocaleString('en-US', Number.isInteger(n) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const unitShort: Record<PriceUnit, string> = { hour: ' / hour', day: ' / day', month: ' / month' };
export const priceLabel = (s: Space) => s.price === 0 ? 'Free' : money(s.price) + unitShort[s.unit];
export const hourLabel = (h: number) => {
  const hh = h % 24; const ap = hh < 12 ? 'AM' : 'PM'; const v = hh % 12 === 0 ? 12 : hh % 12;
  return `${v} ${ap}`;
};
export const rangeLabel = (a: number, b: number) => `${hourLabel(a)} to ${hourLabel(b)}`;
export const spaceTitle = (s: Space) => s.name;
// Dates. "Today" in the demo is Thu, Dec 10, 2026; any later day can be searched.
export const TODAY_ISO = '2026-12-10';
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const asDate = (v: string) => new Date(v + 'T12:00:00');
export const isoOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (v: string, n: number) => { const d = asDate(v); d.setDate(d.getDate() + n); return isoOf(d); };
export const isWeekend = (v: string) => [0, 6].includes(asDate(v).getDay());
/** n working days starting at v (v itself is always included). */
export function weekdaysFrom(v: string, n: number): string[] {
  const out = [v]; let d = v;
  while (out.length < n) { d = addDays(d, 1); if (!isWeekend(d)) out.push(d); }
  return out;
}
export const shortDate = (v: string) => { const d = asDate(v); return `${MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}`; };
export const dateLabel = (v: string) => `${WD[asDate(v).getDay()]}, ${shortDate(v)}`;
/** "Dec 14 to 18", or "Dec 28 to Jan 1" across a month. */
export const spanLabel = (a: string, b: string) => a.slice(0, 7) === b.slice(0, 7) ? `${shortDate(a)} to ${asDate(b).getDate()}` : `${shortDate(a)} to ${shortDate(b)}`;
export const DATES = weekdaysFrom('2026-12-11', 6).map(v => ({ value: v, label: dateLabel(v) }));
/** The day chips to show: the usual next six working days, or six from the day picked if it is further out. */
export const dayList = (selected: string) => (DATES.some(d => d.value === selected) ? DATES : weekdaysFrom(selected, 6).map(v => ({ value: v, label: dateLabel(v) })));

export function bookingCost(s: Space, from: number, to: number): number {
  if (s.price === 0) return 0;
  if (s.unit === 'hour') return s.price * Math.max(1, to - from);
  return s.price; // day pass or first month
}

// Threads and bookings point at real spaces, so derive the venue, host and totals from them.
INITIAL_BOOKINGS.forEach(b => { const sp = spaceById(b.spaceId)!; if (b.status !== 'Cancelled' || b.total) b.total = bookingCost(sp, b.from, b.to); });
INITIAL_THREADS.forEach(t => {
  const b = INITIAL_BOOKINGS.find(x => x.id === t.bookingId); if (!b) return;
  const sp = spaceById(b.spaceId)!; const v = venueOf(sp);
  t.venueId = v.id; t.who = v.host.name; t.subject = `${sp.name} · ${b.dateLabel}`;
});
