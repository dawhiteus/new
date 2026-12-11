// Collection page: a read-only view of a collection you can send to colleagues. No editing, just the spaces,
// the curator's notes and a way to book or keep a copy.
import React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Copy, Link2 } from 'lucide-react';
import { MapView } from '../../marketplace/MapView';
import { ResultCard } from '../../marketplace/parts';
import { Avatar, useToast } from '../../marketplace/ui';
import { MEMBER, PEOPLE, spaceById } from '../../marketplace/data';
import { useStore } from '../../marketplace/store';

export default function CollectionViewPage() {
  const { id } = useParams();
  const { collections, copyCollection, openListing } = useStore();
  const navigate = useNavigate();
  const toast = useToast();
  const col = collections.find(c => c.id === id);
  if (!col) {
    return (
      <div className="mk-page">
        <div className="ls-empty mk-empty">
          <p className="ls-label">This collection is no longer shared</p>
          <Link className="ls-btn ls-btn--secondary" to="/marketplace/collections">Your collections</Link>
        </div>
      </div>
    );
  }
  const ids = Array.from(new Set([...col.shortlist, ...col.spaceIds]));
  const spaces = ids.map(x => spaceById(x)).filter((s): s is NonNullable<typeof s> => !!s);
  const shared = col.shared.map(pid => PEOPLE.find(p => p.id === pid)?.name.split(' ')[0]).filter(Boolean);

  return (
    <div className="mk-page mk-colview">
      <nav className="ls-crumbs" aria-label="Breadcrumb">
        <Link to={`/marketplace/collections/${col.id}`}><ChevronLeft aria-hidden="true" /> Back to editing</Link>
      </nav>
      <header className="mk-colview__head">
        <div className="mk-colhead__who">
          <Avatar initials={MEMBER.initials} size={56} />
          <div>
            <p className="ls-meta" style={{ margin: 0 }}>Collection by {MEMBER.first} {MEMBER.last}, Northwind Labs</p>
            <h1 className="mk-colview__title">{col.name}</h1>
            <p className="ls-meta" style={{ margin: 0 }}>{spaces.length} {spaces.length === 1 ? 'space' : 'spaces'}{shared.length ? ` · shared with ${shared.join(' and ')}` : ''}</p>
          </div>
        </div>
        <div className="mk-colhead__actions">
          <button type="button" className="ls-btn ls-btn--secondary" onClick={() => toast({ tone: 'success', text: 'Link copied', small: 'Anyone at Northwind Labs with the link can view this page' })}><Link2 /> Copy link</button>
          <button type="button" className="ls-btn ls-btn--primary" onClick={() => { const nid = copyCollection(col.id, `Copy of ${col.name}`); toast({ tone: 'success', text: 'Copy made' }); navigate(`/marketplace/collections/${nid}`); }}><Copy /> Make a copy</button>
        </div>
      </header>
      {col.description && <p className="mk-colview__desc">{col.description}</p>}
      <p className="ls-meta mk-colview__note">People who open this page can view and book these spaces. They cannot change the collection.</p>

      {spaces.length ? (
        <div className="mk-colview__body">
          <ol className="mk-colview__list">
            {spaces.map(sp => (
              <li key={sp.id}>
                <ResultCard space={sp} />
                {col.notes?.[sp.id] && <p className="mk-colview__spacenote"><b>{MEMBER.first}:</b> {col.notes[sp.id]}</p>}
              </li>
            ))}
          </ol>
          <div className="mk-colview__map"><MapView spaces={spaces} onSelect={openListing} /></div>
        </div>
      ) : (
        <div className="ls-empty mk-empty"><p className="ls-small">No spaces in this collection yet.</p></div>
      )}
    </div>
  );
}
