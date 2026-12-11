// Prototype state for the member experience: bookings, collections, messages,
// the current search, and the two overlays any page can open (listing sheet and checkout).
import React, { createContext, useContext, useMemo, useState } from 'react';
import {
  COMPANY, INITIAL_BOOKINGS, INITIAL_COLLECTIONS, INITIAL_THREADS,
  type Booking, type Collection, type CollectionSection, type SpaceType, type Thread,
} from './data';

export interface Search {
  where: string;
  date: string;
  from: number;
  to: number;
  people: number;
  type: 'all' | SpaceType;
  /** Hourly and daily bookings, or monthly ones (desks and offices on a term). */
  mode: 'hourly' | 'monthly';
  /** Any working day in the five from `date`, not only that day. */
  flex: boolean;
  /** Any free hours of `length` within opening hours, not only `from` to `to`. */
  anyTime: boolean;
  length: number;
  /** Monthly: 'any', or the month to move in, as YYYY-MM. */
  moveIn: string;
  term: string;
}

export interface Filters {
  instant: boolean;
  withinBudget: boolean;
  pro: boolean;
  free: boolean;
  /** Company-preferred venues only (set by Northwind Labs). */
  preferred: boolean;
  /** Price for your time (hourly and daily) or per month (monthly); 0 = no bound. */
  priceMin: number;
  priceMax: number;
  minCapacity: number;
  /** Venue environment: Coworking, Serviced offices, Hotel. */
  kinds: string[];
  amenities: string[];
  hoods: string[];
}

export const EMPTY_FILTERS: Filters = { instant: false, withinBudget: false, pro: false, free: false, preferred: false, priceMin: 0, priceMax: 0, kinds: [], minCapacity: 0, amenities: [], hoods: [] };

export interface Slot { date: string; from: number; to: number; people: number; }
export type AlertFreq = 'daily' | 'weekly' | 'off';
export interface SavedSearch { id: string; name: string; search: Search; filters: Filters; alert: AlertFreq; created: string; fresh: number; }
export interface CheckoutPreset { date?: string; from?: number; to?: number; people?: number; }

interface Store {
  search: Search; setSearch: (s: Partial<Search>) => void;
  filters: Filters; setFilters: (f: Filters) => void;
  bookings: Booking[]; addBooking: (b: Booking) => void; cancelBooking: (id: string) => void; missedBooking: (id: string) => void;
  collections: Collection[]; toggleSaved: (spaceId: string) => void; isSaved: (spaceId: string) => boolean;
  addToCollection: (cid: string, spaceId: string) => void; createCollection: (name: string, spaceId?: string) => string;
  renameCollection: (cid: string, name: string) => void; copyCollection: (cid: string, name: string) => string; deleteCollection: (cid: string) => void;
  removeFromCollection: (cid: string, spaceId: string) => void;
  moveInCollection: (cid: string, spaceId: string, to: CollectionSection, index?: number) => void;
  setSpaceNote: (cid: string, spaceId: string, note: string) => void;
  setCollectionDescription: (cid: string, text: string) => void;
  threads: Thread[]; sendMessage: (tid: string, text: string) => void; markRead: (tid: string) => void;
  spent: number; budget: number; left: number;
  listingId: string | null; openListing: (id: string) => void; closeListing: () => void;
  /** The date, hours and group size being considered on a listing. Starts from the search; moving between rooms keeps it. */
  slot: Slot; setSlot: (s: Partial<Slot>) => void;
  tourId: string | null; openTour: (spaceId: string) => void; closeTour: () => void;
  supportOpen: boolean; setSupportOpen: (open: boolean) => void;
  savedSearches: SavedSearch[]; saveSearch: (name: string, alert: AlertFreq) => string;
  updateSavedSearch: (id: string, p: Partial<Pick<SavedSearch, 'name' | 'alert'>>) => void; deleteSavedSearch: (id: string) => void;
  runSavedSearch: (id: string) => void;
  checkout: { spaceId: string; preset: CheckoutPreset; fromListing?: boolean } | null; openCheckout: (spaceId: string, preset?: CheckoutPreset) => void; closeCheckout: () => void; backToListing: () => void;
}

const Ctx = createContext<Store | null>(null);
export const useStore = () => {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore outside MarketplaceProvider');
  return s;
};

const search0: Search = { where: 'San Francisco', date: '2026-12-11', from: 9, to: 17, people: 1, type: 'all', mode: 'hourly', flex: false, anyTime: false, length: 2, moveIn: 'any', term: 'Month to month' };
// Two searches Alex saved earlier (made-up).
const INITIAL_SAVED: { id: string; name: string; search: Partial<Search>; filters: Partial<Filters>; alert: AlertFreq; created: string; fresh: number }[] = [
  { id: 'ss-1', name: 'Meeting rooms for 6 in SoMa', search: { type: 'meeting', people: 6 }, filters: { hoods: ['SoMa'] }, alert: 'weekly', created: 'Nov 18', fresh: 2 },
  { id: 'ss-2', name: 'Monthly offices for the design team', search: { mode: 'monthly', type: 'office', people: 4, moveIn: '2027-01', term: '12 months' }, filters: {}, alert: 'daily', created: 'Dec 2', fresh: 5 },
];

export function MarketplaceProvider({ children }: { children: React.ReactNode }) {
  const [search, setSearchState] = useState<Search>(search0);
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [bookings, setBookings] = useState<Booking[]>(INITIAL_BOOKINGS);
  const [collections, setCollections] = useState<Collection[]>(INITIAL_COLLECTIONS);
  const [threads, setThreads] = useState<Thread[]>(INITIAL_THREADS);
  const [listingId, setListingId] = useState<string | null>(null);
  const [checkout, setCheckout] = useState<Store['checkout']>(null);
  const [tourId, setTourId] = useState<string | null>(null);
  const [supportOpen, setSupportOpen] = useState(false);
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>(() => INITIAL_SAVED.map(x => ({ ...x, search: { ...search0, ...x.search }, filters: { ...EMPTY_FILTERS, ...x.filters } })));
  const [slot, setSlotState] = useState<Slot>({ date: '2026-12-11', from: 9, to: 17, people: 1 });

  const spent = useMemo(() => COMPANY.spentBefore + bookings
    .filter(b => b.date.startsWith('2026-12') && (b.status === 'Confirmed' || b.status === 'Requested'))
    .reduce((a, b) => a + b.total, 0), [bookings]);

  const value: Store = {
    search, setSearch: (s) => {
      setSearchState(prev => ({ ...prev, ...s }));
      setSlotState(prev => ({ date: s.date ?? prev.date, from: s.from ?? prev.from, to: s.to ?? prev.to, people: s.people ?? prev.people }));
    },
    slot, setSlot: (s) => setSlotState(prev => ({ ...prev, ...s })),
    filters, setFilters,
    bookings,
    addBooking: (b) => setBookings(prev => [b, ...prev]),
    cancelBooking: (id) => setBookings(prev => prev.map(b => b.id === id ? { ...b, status: 'Cancelled' } : b)),
    missedBooking: (id) => setBookings(prev => prev.map(b => b.id === id ? { ...b, status: 'Did not attend' } : b)),
    collections,
    isSaved: (sid) => collections.some(c => c.id === 'c-saved' && c.spaceIds.includes(sid)),
    toggleSaved: (sid) => setCollections(prev => prev.map(c => c.id !== 'c-saved' ? c
      : { ...c, spaceIds: c.spaceIds.includes(sid) ? c.spaceIds.filter(x => x !== sid) : [sid, ...c.spaceIds] })),
    addToCollection: (cid, sid) => setCollections(prev => prev.map(c => c.id === cid && !c.spaceIds.includes(sid) ? { ...c, spaceIds: [...c.spaceIds, sid] } : c)),
    removeFromCollection: (cid, sid) => setCollections(prev => prev.map(c => c.id === cid ? { ...c, spaceIds: c.spaceIds.filter(x => x !== sid), shortlist: c.shortlist.filter(x => x !== sid), recommended: c.recommended.filter(x => x !== sid) } : c)),
    // Take the space out of whichever section holds it and put it in another, at a position if given.
    moveInCollection: (cid, sid, to, index) => setCollections(prev => prev.map(c => {
      if (c.id !== cid) return c;
      const strip = (l: string[]) => l.filter(x => x !== sid);
      const next = { ...c, spaceIds: strip(c.spaceIds), shortlist: strip(c.shortlist), recommended: strip(c.recommended) };
      const key = to === 'favorites' ? 'spaceIds' : to;
      const list = [...next[key]]; list.splice(index ?? list.length, 0, sid);
      return { ...next, [key]: list };
    })),
    setSpaceNote: (cid, sid, note) => setCollections(prev => prev.map(c => c.id === cid ? { ...c, notes: { ...(c.notes ?? {}), [sid]: note } } : c)),
    setCollectionDescription: (cid, text) => setCollections(prev => prev.map(c => c.id === cid ? { ...c, description: text } : c)),
    createCollection: (name, sid) => {
      const id = 'c-' + Date.now();
      setCollections(prev => [...prev, { id, name, spaceIds: sid ? [sid] : [], shared: [], note: 'Only you', shortlist: [], recommended: [] }]);
      return id;
    },
    copyCollection: (cid, name) => {
      const id = 'c-' + Date.now();
      setCollections(prev => { const c = prev.find(x => x.id === cid); return c ? [...prev, { ...c, id, name, shared: [], note: 'Only you', notes: { ...(c.notes ?? {}) } }] : prev; });
      return id;
    },
    renameCollection: (cid, name) => setCollections(prev => prev.map(c => c.id === cid ? { ...c, name } : c)),
    deleteCollection: (cid) => setCollections(prev => prev.filter(c => c.id !== cid)),
    threads,
    sendMessage: (tid, text) => setThreads(prev => prev.map(t => t.id === tid ? { ...t, messages: [...t.messages, { from: 'me', text, at: 'Just now' }] } : t)),
    markRead: (tid) => setThreads(prev => prev.map(t => t.id === tid ? { ...t, unread: false } : t)),
    spent, budget: COMPANY.budget, left: Math.max(0, COMPANY.budget - spent),
    listingId, openListing: (id) => setListingId(id), closeListing: () => setListingId(null),
    checkout,
    // Booking replaces the listing panel rather than stacking a modal on it.
    openCheckout: (spaceId, preset = {}) => { const fromListing = listingId === spaceId; setListingId(null); setCheckout({ spaceId, preset, fromListing }); },
    closeCheckout: () => setCheckout(null),
    supportOpen, setSupportOpen,
    tourId, openTour: (id) => { setListingId(null); setTourId(id); }, closeTour: () => setTourId(null),
    savedSearches,
    saveSearch: (name, alert) => {
      const id = 'ss-' + Date.now();
      setSavedSearches(prev => [{ id, name, search, filters, alert, created: 'Dec 10', fresh: 0 }, ...prev]);
      return id;
    },
    updateSavedSearch: (id, p) => setSavedSearches(prev => prev.map(x => x.id === id ? { ...x, ...p } : x)),
    deleteSavedSearch: (id) => setSavedSearches(prev => prev.filter(x => x.id !== id)),
    runSavedSearch: (id) => {
      const x = savedSearches.find(y => y.id === id); if (!x) return;
      setSearchState(x.search); setFilters(x.filters);
      setSlotState(prev => ({ ...prev, date: x.search.date, from: x.search.from, to: x.search.to, people: x.search.people }));
      setSavedSearches(prev => prev.map(y => y.id === id ? { ...y, fresh: 0 } : y));
    },
    backToListing: () => { const id = checkout?.spaceId; setCheckout(null); if (id) setListingId(id); },
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
