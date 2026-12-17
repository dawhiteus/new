// One collection: map across the top, then Shortlist, Favorites and Recommended.
// Spaces move between sections by dragging a row or with the row menu (works by keyboard too).
// A search profile scores every space so the best matches are obvious.
import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Copy, ExternalLink,
  ArrowDownToLine, ArrowUpToLine, BookmarkPlus, CalendarCheck, ChevronLeft, Download, Eye, GripVertical, LayoutGrid, List,
  MoreHorizontal, NotebookPen, Pencil, Plus, Share2, Sparkles, Star, Target, Trash2, X, Zap,
} from 'lucide-react';
import { MapView } from '../../marketplace/MapView';
import { Avatar, Dialog, Menu, Photo, ratingText, useToast } from '../../marketplace/ui';
import { MEMBER, PEOPLE, SPACES, TYPE_LABEL, money, priceLabel, spaceById, venueOf, type CollectionSection, type Space, type SpaceType } from '../../marketplace/data';
import { useStore } from '../../marketplace/store';

const SECTIONS: { id: CollectionSection; title: string; text: string; icon: React.ReactNode }[] = [
  { id: 'shortlist', title: 'Shortlist', text: 'Your top candidates. Drag spaces here, or use Move on a row.', icon: <Target /> },
  { id: 'favorites', title: 'Favorites', text: 'Everything you have saved to this collection.', icon: <Star /> },
  { id: 'recommended', title: 'Recommended', text: 'Suggested by LiquidSpace for this collection, based on what you saved.', icon: <Sparkles /> },
];

interface Profile { people: number; maxPrice: number; types: SpaceType[] }
const perPerson = (s: Space) => (s.price === 0 ? 0 : Math.round(s.price / (s.type === 'desk' ? 1 : s.capacity)));
const unitWord = { hour: 'hour', day: 'day', month: 'month' } as const;

// 0 to 100: fits the people, within budget, the right kind of space, well rated.
function match(s: Space, p: Profile) {
  let n = 0;
  n += s.capacity >= p.people ? 35 : Math.max(0, 35 - (p.people - s.capacity) * 4);
  n += s.price <= p.maxPrice ? 30 : Math.max(0, 30 - Math.round(((s.price - p.maxPrice) / Math.max(1, p.maxPrice)) * 40));
  n += p.types.length === 0 || p.types.includes(s.type) ? 20 : 0;
  n += s.rating ? Math.round((s.rating - 4) * 15) : 0;
  return Math.max(0, Math.min(100, n));
}

export function CollectionPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const store = useStore();
  const { collections, moveInCollection, removeFromCollection, setSpaceNote, renameCollection, deleteCollection, setCollectionDescription, openListing, openCheckout } = store;
  const toast = useToast();
  const [view, setView] = useState<'list' | 'grid'>(() => (window.innerWidth < 768 ? 'grid' : 'list')); // the table compares and moves best; phones get cards
  const [hover, setHover] = useState<string | null>(null);
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<CollectionSection | null>(null);
  const [noteFor, setNoteFor] = useState<string | null>(null);
  const [noteText, setNoteText] = useState('');
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftDesc, setDraftDesc] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [draftProfile, setDraftProfile] = useState<Profile>({ people: 30, maxPrice: 400, types: ['event', 'meeting'] });
  const [confirmDelete, setConfirmDelete] = useState(false);

  const col = collections.find(c => c.id === id);
  const lists = useMemo(() => col ? {
    shortlist: col.shortlist.map(spaceById).filter(Boolean) as Space[],
    favorites: col.spaceIds.map(spaceById).filter(Boolean) as Space[],
    recommended: col.recommended.map(spaceById).filter(Boolean) as Space[],
  } : null, [col]);

  if (!col || !lists) return (
    <div className="mk-page"><div className="ls-empty mk-empty"><p className="ls-label">This collection was deleted</p><Link className="ls-btn ls-btn--secondary" to="/marketplace/collections">All collections</Link></div></div>
  );

  const all = [...lists.shortlist, ...lists.favorites, ...lists.recommended];
  const sectionOf = (sid: string): CollectionSection => col.shortlist.includes(sid) ? 'shortlist' : col.recommended.includes(sid) ? 'recommended' : 'favorites';
  const sharedNames = col.shared.map(pid => PEOPLE.find(p => p.id === pid)!.name.split(' ')[0]);
  const moveTo = (sid: string, to: CollectionSection) => {
    const from = sectionOf(sid);
    if (from === to) return;
    moveInCollection(col.id, sid, to);
    toast({ tone: 'success', text: `Moved to ${SECTIONS.find(s => s.id === to)!.title}`, action: { label: 'Undo', run: () => moveInCollection(col.id, sid, from) } });
  };
  const drop = (to: CollectionSection, index?: number) => {
    if (drag) { const from = sectionOf(drag); if (from !== to || index !== undefined) moveInCollection(col.id, drag, to, index); if (from !== to) toast({ tone: 'success', text: `Moved to ${SECTIONS.find(s => s.id === to)!.title}` }); }
    setDrag(null); setOver(null);
  };

  const downloadCsv = () => {
    const rows = [['Section', 'Venue', 'Address', 'Space', 'Type', 'Capacity', 'Price', 'Cost per person', 'Rating', 'Note']];
    SECTIONS.forEach(sec => lists[sec.id].forEach(s => { const v = venueOf(s); rows.push([sec.title, v.name, v.address, s.name, TYPE_LABEL[s.type], String(s.capacity), priceLabel(s), money(perPerson(s)), ratingText(s.rating), col.notes?.[s.id] ?? '']); }));
    const csv = rows.map(r => r.map(c => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `${col.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.csv`;
    a.click(); URL.revokeObjectURL(a.href);
    toast({ tone: 'success', text: 'CSV downloaded' });
  };

  const rowMenu = (s: Space) => {
    const here = sectionOf(s.id);
    return (
      <Menu label={`Actions for ${s.name} at ${venueOf(s).name}`} trigger={<MoreHorizontal />} align="end" items={[
        { label: 'View space', icon: <Eye />, onSelect: () => openListing(s.id) },
        { label: s.unit === 'month' ? 'Request' : 'Book it now', icon: <CalendarCheck />, onSelect: () => openCheckout(s.id) },
        { label: col.notes?.[s.id] ? 'Edit note' : 'Add a note', icon: <NotebookPen />, onSelect: () => { setNoteFor(s.id); setNoteText(col.notes?.[s.id] ?? ''); } },
        { divider: true, label: '' },
        { heading: true, label: 'Move to' },
        ...SECTIONS.filter(x => x.id !== here).map(x => ({
          label: x.title, icon: x.id === 'shortlist' ? <ArrowUpToLine /> : x.id === 'recommended' ? <ArrowDownToLine /> : <Star />, onSelect: () => moveTo(s.id, x.id),
        })),
        { divider: true, label: '' },
        { label: 'Remove from collection', icon: <Trash2 />, danger: true, onSelect: () => { removeFromCollection(col.id, s.id); toast({ tone: 'success', text: 'Removed', action: { label: 'Undo', run: () => moveInCollection(col.id, s.id, here) } }); } },
      ]} />
    );
  };

  const matchCell = (s: Space) => {
    if (!profile) return null;
    const m = match(s, profile);
    return <span className={`mk-match${m >= 80 ? ' is-high' : m >= 60 ? ' is-mid' : ''}`}><i style={{ width: `${m}%` }} />{m}%</span>;
  };

  const section = (sec: (typeof SECTIONS)[number]) => {
    const items = profile && sec.id !== 'shortlist' ? [...lists[sec.id]].sort((a, b) => match(b, profile) - match(a, profile)) : lists[sec.id];
    return (
      <section key={sec.id} className={`mk-cs mk-cs--${sec.id}${over === sec.id ? ' is-over' : ''}`} aria-labelledby={`cs-${sec.id}`}
        onDragOver={(e) => { if (drag) { e.preventDefault(); setOver(sec.id); } }}
        onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(o => (o === sec.id ? null : o)); }}
        onDrop={(e) => { e.preventDefault(); drop(sec.id); }}>
        <header className="mk-cs__head">
          <span className="mk-cs__icon" aria-hidden="true">{sec.icon}</span>
          <div>
            <h2 id={`cs-${sec.id}`} className="mk-cs__title">{sec.title} <span className="mk-count">{items.length}</span></h2>
            <p className="ls-meta">{sec.text}</p>
          </div>
          {sec.id === 'favorites' && <button type="button" className="ls-btn ls-btn--ghost ls-btn--sm mk-cs__csv" onClick={downloadCsv}><Download /> Download as CSV</button>}
        </header>

        {items.length === 0 ? (
          <div className={`mk-cs__drop${drag ? ' is-ready' : ''}`}>{sec.id === 'shortlist' ? 'Drag your top candidate spaces here' : 'Nothing here yet'}</div>
        ) : view === 'list' ? (
          <div className="mk-cs__tablewrap">
            <table className="ls-table mk-cs__table">
              <thead><tr>
                <th aria-label="Drag to move" /><th>Venue</th><th>Space</th><th className="is-num">Capacity</th><th className="is-num">Price</th>
                <th className="is-num">Cost pp</th><th className="is-num">Rating</th>{profile && <th>Match</th>}<th>Note</th><th aria-label="Actions" />
              </tr></thead>
              <tbody>
                {items.map((s, i) => {
                  const v = venueOf(s);
                  return (
                    <tr key={s.id} draggable onDragStart={(e) => { setDrag(s.id); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', s.id); }}
                      onDragEnd={() => { setDrag(null); setOver(null); }}
                      onDragOver={(e) => { if (drag && drag !== s.id) e.preventDefault(); }}
                      onDrop={(e) => { e.preventDefault(); e.stopPropagation(); drop(sec.id, i); }}
                      className={`${drag === s.id ? 'is-dragging' : ''}${hover === s.id ? ' is-hover' : ''}`}
                      onMouseEnter={() => setHover(s.id)} onMouseLeave={() => setHover(null)}>
                      <td className="mk-cs__grip" aria-hidden="true"><GripVertical /></td>
                      <td>
                        <div className="mk-cs__venue">
                          <Photo src={s.photos[0]} className="mk-cs__thumb" />
                          <span><button type="button" className="mk-textbtn mk-cs__vname" onClick={() => openListing(s.id)}>{v.name}</button><small>{v.address.replace(', San Francisco', '')} · {v.hood}</small></span>
                        </div>
                      </td>
                      <td>{s.name}{s.instant && <span className="mk-cs__instant" title="Instant book"><Zap aria-label="Instant book" /></span>}</td>
                      <td className="is-num">{s.capacity}</td>
                      <td className="is-num">{priceLabel(s)}</td>
                      <td className="is-num">{s.price === 0 ? 'Free' : `${money(perPerson(s))}/${unitWord[s.unit]}`}</td>
                      <td className="is-num"><span className="mk-cs__rate"><Star aria-hidden="true" /> {ratingText(s.rating)}</span></td>
                      {profile && <td>{matchCell(s)}</td>}
                      <td className="mk-cs__note">{col.notes?.[s.id]
                        ? <button type="button" className="mk-textbtn" title={col.notes[s.id]} onClick={() => { setNoteFor(s.id); setNoteText(col.notes![s.id]); }}>{col.notes[s.id]}</button>
                        : <button type="button" className="mk-cs__addnote" onClick={() => { setNoteFor(s.id); setNoteText(''); }}><Plus /> Note</button>}</td>
                      <td className="mk-cs__actions">
                        {sec.id === 'recommended'
                          ? <button type="button" className="ls-btn ls-btn--secondary ls-btn--sm" onClick={() => moveTo(s.id, 'favorites')}><BookmarkPlus /> Add</button>
                          : sec.id === 'favorites'
                            ? <button type="button" className="ls-btn ls-btn--ghost ls-btn--sm" onClick={() => moveTo(s.id, 'shortlist')}><ArrowUpToLine /> Shortlist</button>
                            : <button type="button" className="ls-btn ls-btn--secondary ls-btn--sm" onClick={() => openCheckout(s.id)}>{s.unit === 'month' ? 'Request' : 'Book it now'}</button>}
                        {rowMenu(s)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <ul className="mk-cs__grid">
            {items.map((s, i) => {
              const v = venueOf(s);
              return (
                <li key={s.id} className={`mk-cs__card${drag === s.id ? ' is-dragging' : ''}${hover === s.id ? ' is-hover' : ''}`} draggable
                  onDragStart={(e) => { setDrag(s.id); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', s.id); }}
                  onDragEnd={() => { setDrag(null); setOver(null); }}
                  onDragOver={(e) => { if (drag && drag !== s.id) e.preventDefault(); }}
                  onDrop={(e) => { e.preventDefault(); e.stopPropagation(); drop(sec.id, i); }}
                  onMouseEnter={() => setHover(s.id)} onMouseLeave={() => setHover(null)}>
                  <span className="mk-cs__cardgrip" aria-hidden="true" title="Drag to move"><GripVertical /></span>
                  <Photo src={s.photos[0]} className="mk-cs__cardimg" label={`${s.name} at ${v.name}`} />
                  <div className="mk-cs__cardbody">
                    <div className="mk-cs__cardtop"><b>{priceLabel(s)}</b>{profile ? matchCell(s) : <span className="mk-cs__rate"><Star aria-hidden="true" /> {ratingText(s.rating)}</span>}</div>
                    <button type="button" className="mk-textbtn mk-cs__vname" onClick={() => openListing(s.id)}>{v.name}</button>
                    <p className="ls-meta">{s.name} · up to {s.capacity} · {v.hood}</p>
                    {col.notes?.[s.id] && <p className="mk-cs__cardnote">{col.notes[s.id]}</p>}
                    <div className="mk-cs__cardfoot">
                      {sec.id === 'recommended'
                        ? <button type="button" className="ls-btn ls-btn--secondary ls-btn--sm" onClick={() => moveTo(s.id, 'favorites')}><BookmarkPlus /> Add</button>
                        : sec.id === 'favorites'
                          ? <button type="button" className="ls-btn ls-btn--secondary ls-btn--sm" onClick={() => moveTo(s.id, 'shortlist')}><ArrowUpToLine /> Shortlist</button>
                          : <button type="button" className="ls-btn ls-btn--primary ls-btn--sm" onClick={() => openCheckout(s.id)}>Book it now</button>}
                      {rowMenu(s)}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    );
  };

  // Market prices for the kinds of space in this collection.
  const types = Array.from(new Set(all.map(s => s.type)));
  const market = types.map(t => {
    const ps = SPACES.filter(s => s.type === t && s.price > 0 && s.unit === (t === 'office' ? 'month' : t === 'desk' ? 'day' : 'hour')).map(s => s.price).sort((a, b) => a - b);
    const mine = all.filter(s => s.type === t && s.price > 0).map(s => s.price);
    return ps.length ? { t, low: ps[0], mid: ps[Math.floor(ps.length / 2)], high: ps[ps.length - 1], mine, unit: t === 'office' ? 'month' : t === 'desk' ? 'day' : 'hour' } : null;
  }).filter(Boolean) as { t: SpaceType; low: number; mid: number; high: number; mine: number[]; unit: string }[];

  return (
    <div className={`mk-colpage${drag ? ' is-dragging' : ''}`}>
      <div className="mk-colpage__map">
        <MapView spaces={all} activeId={hover} onHover={setHover} onSelect={openListing} />
        <button type="button" className="mk-tc__tool mk-colpage__back" onClick={() => navigate('/marketplace/collections')} aria-label="All collections"><ChevronLeft /></button>
      </div>

      <div className="mk-page mk-colpage__body">
        <header className="mk-colhead">
          <div className="mk-colhead__who">
            <Avatar initials={MEMBER.initials} size={56} />
            <div>
              <h1 className="mk-colhead__title">{col.name}</h1>
              <p className="ls-meta">Collection curated by {MEMBER.first}{sharedNames.length ? ` · shared with ${sharedNames.join(' and ')}` : ''} · {all.length} spaces</p>
            </div>
          </div>
          <div className="mk-colhead__actions">
            <button type="button" className="ls-btn ls-btn--secondary" onClick={() => toast({ tone: 'success', text: 'Link copied', small: 'Anyone at Northwind Labs with the link can view' })}><Share2 /> Share</button>
            <Link className="ls-btn ls-btn--blue" to="/marketplace/search"><Plus /> Add spaces</Link>
            <Menu label="More actions" trigger={<MoreHorizontal />} triggerClass="ls-btn ls-btn--secondary ls-btn--icon" align="end" items={[
              { label: 'Edit name and description', icon: <Pencil />, onSelect: () => { setDraftName(col.name); setDraftDesc(col.description ?? ''); setEditing(true); } },
              { label: 'Download as CSV', icon: <Download />, onSelect: downloadCsv },
              { label: 'Make a copy', icon: <Copy />, onSelect: () => { const nid = store.copyCollection(col.id, `Copy of ${col.name}`); toast({ tone: 'success', text: 'Copy made', small: 'Only you can see it until you share it' }); navigate(`/marketplace/collections/${nid}`); } },
              { label: 'View collection page', icon: <ExternalLink />, onSelect: () => navigate(`/marketplace/collections/${col.id}/view`) },
              { divider: true, label: '' },
              { label: 'Delete collection', icon: <Trash2 />, danger: true, onSelect: () => setConfirmDelete(true) },
            ]} />
          </div>
        </header>
        {col.description && <p className="mk-colhead__desc">{col.description}</p>}

        <div className="mk-colbar">
          {profile ? (
            <p className="mk-colbar__profile"><Target aria-hidden="true" /> Matching for <b>{profile.people} people</b>, up to <b>{money(profile.maxPrice)}</b>{profile.types.length ? <>, <b>{profile.types.map(t => TYPE_LABEL[t].toLowerCase()).join(' or ')}</b></> : null}.
              <button type="button" className="mk-textbtn" onClick={() => { setDraftProfile(profile); setProfileOpen(true); }}>Edit</button>
              <button type="button" className="mk-textbtn" onClick={() => setProfile(null)}>Clear</button></p>
          ) : (
            <p className="mk-colbar__profile"><Target aria-hidden="true" /> <button type="button" className="mk-textbtn" onClick={() => setProfileOpen(true)}>Add a search profile</button> to see at a glance which spaces match best.</p>
          )}
          <p className="ls-meta mk-cs__hint mk-hide-phone"><GripVertical aria-hidden="true" /> Drag a space between sections, or use its <MoreHorizontal aria-label="More" /> menu</p>
          <div className="ls-segmented" role="group" aria-label="View">
            <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}><List /> List</button>
            <button type="button" aria-pressed={view === 'grid'} onClick={() => setView('grid')}><LayoutGrid /> Grid</button>
          </div>
        </div>

        {SECTIONS.map(section)}

        {market.length > 0 && (
          <section className="mk-panel mk-market" aria-labelledby="mk-market-h">
            <h2 id="mk-market-h" className="mk-h2">San Francisco market prices</h2>
            <p className="ls-meta">Low, typical and high prices for each kind of space in this collection. Dots are the spaces you have saved.</p>
            <ul>
              {market.map(m => {
                const pos = (n: number) => `${Math.min(100, Math.max(0, ((n - m.low) / Math.max(1, m.high - m.low)) * 100))}%`;
                return (
                  <li key={m.t}>
                    <span className="mk-market__type">{TYPE_LABEL[m.t]}<small>per {m.unit}</small></span>
                    <span className="mk-market__bar">
                      <i className="mk-market__range" />
                      <i className="mk-market__mid" style={{ left: pos(m.mid) }} title={`Typical ${money(m.mid)}`} />
                      {m.mine.map((n, i) => <i key={i} className="mk-market__dot" style={{ left: pos(n) }} title={money(n)} />)}
                    </span>
                    <span className="mk-market__nums"><span>{money(m.low)}</span><b>{money(m.mid)}</b><span>{money(m.high)}</span></span>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>

      <Dialog open={!!noteFor} onClose={() => setNoteFor(null)} size="sm" title="Note" sub={noteFor ? `${spaceById(noteFor)!.name} at ${venueOf(spaceById(noteFor)!).name}. Everyone you share with can see it.` : ''}
        foot={<>
          <button type="button" className="ls-btn ls-btn--secondary" onClick={() => setNoteFor(null)}>Cancel</button>
          <button type="button" className="ls-btn ls-btn--primary" onClick={() => { setSpaceNote(col.id, noteFor!, noteText.trim()); setNoteFor(null); toast({ tone: 'success', text: 'Note saved' }); }}>Save</button>
        </>}>
        <textarea className="ls-input" aria-label="Note" data-autofocus value={noteText} onChange={e => setNoteText(e.target.value)} placeholder="For example, Morgan visited, good light" />
      </Dialog>

      <Dialog open={editing} onClose={() => setEditing(false)} title="Edit collection"
        foot={<>
          <button type="button" className="ls-btn ls-btn--secondary" onClick={() => setEditing(false)}>Cancel</button>
          <button type="button" className="ls-btn ls-btn--primary" disabled={!draftName.trim()} onClick={() => { renameCollection(col.id, draftName.trim()); setCollectionDescription(col.id, draftDesc.trim()); setEditing(false); toast({ tone: 'success', text: 'Saved' }); }}>Save</button>
        </>}>
        <div className="mk-co">
          <div className="ls-field"><label htmlFor="ce-name">Name</label><input id="ce-name" className="ls-input" data-autofocus value={draftName} onChange={e => setDraftName(e.target.value)} /></div>
          <div className="ls-field"><label htmlFor="ce-desc">Description <span className="mk-opt">Optional</span></label><textarea id="ce-desc" className="ls-input" value={draftDesc} onChange={e => setDraftDesc(e.target.value)} placeholder="What is this collection for?" /></div>
        </div>
      </Dialog>

      <Dialog open={profileOpen} onClose={() => setProfileOpen(false)} title="Search profile" sub="We score every space in the collection against this."
        foot={<>
          <button type="button" className="ls-btn ls-btn--secondary" onClick={() => setProfileOpen(false)}>Cancel</button>
          <button type="button" className="ls-btn ls-btn--primary" onClick={() => { setProfile(draftProfile); setProfileOpen(false); }}>Show matches</button>
        </>}>
        <div className="mk-co">
          <div className="mk-co__grid">
            <div className="ls-field"><label htmlFor="sp-people">People</label><input id="sp-people" type="number" min={1} className="ls-input" data-autofocus value={draftProfile.people} onChange={e => setDraftProfile(p => ({ ...p, people: Math.max(1, +e.target.value) }))} /></div>
            <div className="ls-field"><label htmlFor="sp-price">Most you want to pay</label><input id="sp-price" type="number" min={0} step={10} className="ls-input" value={draftProfile.maxPrice} onChange={e => setDraftProfile(p => ({ ...p, maxPrice: Math.max(0, +e.target.value) }))} /><span className="ls-hint">Per hour, day or month, as listed</span></div>
          </div>
          <fieldset className="mk-radios">
            <legend className="ls-label">Kinds of space</legend>
            <div className="mk-chiprow">
              {(['desk', 'meeting', 'office', 'event'] as SpaceType[]).map(t => (
                <button key={t} type="button" className="ls-chip" aria-pressed={draftProfile.types.includes(t)}
                  onClick={() => setDraftProfile(p => ({ ...p, types: p.types.includes(t) ? p.types.filter(x => x !== t) : [...p.types, t] }))}>{TYPE_LABEL[t]}</button>
              ))}
            </div>
          </fieldset>
        </div>
      </Dialog>

      <Dialog open={confirmDelete} onClose={() => setConfirmDelete(false)} size="sm" title={`Delete ${col.name}?`}
        foot={<>
          <button type="button" className="ls-btn ls-btn--secondary" data-autofocus onClick={() => setConfirmDelete(false)}>Keep it</button>
          <button type="button" className="ls-btn ls-btn--danger" onClick={() => { deleteCollection(col.id); navigate('/marketplace/collections'); toast({ tone: 'success', text: 'Collection deleted' }); }}>Delete</button>
        </>}>
        <p className="ls-small">The spaces stay on LiquidSpace. People you shared it with lose access.</p>
      </Dialog>
    </div>
  );
}
