// Save search: keep the current search and filters, with an email when new spaces match.
// The menu beside it reruns a saved search; Settings lists them all.
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, BellRing, ChevronDown, Settings as Gear } from 'lucide-react';
import { TYPE_PLURAL } from './data';
import { useStore, type AlertFreq, type Filters, type SavedSearch, type Search } from './store';
import { Dialog, Menu, useToast } from './ui';

export const ALERT_LABEL: Record<AlertFreq, string> = { daily: 'Daily email', weekly: 'Weekly email', off: 'No emails' };

/** "Meeting rooms in San Francisco", "Monthly offices in SoMa". */
export function searchName(s: Search, f: Filters) {
  const what = s.type === 'all' ? (s.mode === 'monthly' ? 'Monthly spaces' : 'Spaces') : (s.mode === 'monthly' ? `Monthly ${TYPE_PLURAL[s.type].toLowerCase()}` : TYPE_PLURAL[s.type]);
  const where = f.hoods.length === 1 ? f.hoods[0] : s.where.trim() || 'San Francisco';
  return `${what}${s.people > 1 ? ` for ${s.people}` : ''} in ${where}`;
}

/** What a saved search looks for, in a line. */
export function savedSummary(x: SavedSearch) {
  const f = x.filters;
  const bits = [x.search.where, x.search.mode === 'monthly' ? 'monthly' : 'hourly and daily', ...f.hoods, ...(f.instant ? ['instant book'] : []), ...(f.pro ? ['PRO'] : []), ...f.amenities];
  return bits.join(' · ');
}

const same = (a: SavedSearch, s: Search, f: Filters) =>
  a.search.where === s.where && a.search.type === s.type && a.search.mode === s.mode && a.search.people === s.people && JSON.stringify(a.filters) === JSON.stringify(f);

export function SaveSearch() {
  const { search, filters, savedSearches, saveSearch, updateSavedSearch, deleteSavedSearch, runSavedSearch } = useStore();
  const toast = useToast();
  const navigate = useNavigate();
  const current = savedSearches.find(x => same(x, search, filters));
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [alert, setAlert] = useState<AlertFreq>('weekly');
  useEffect(() => { if (open) { setName(current?.name ?? searchName(search, filters)); setAlert(current?.alert ?? 'weekly'); } }, [open]);
  const fresh = savedSearches.reduce((a, x) => a + x.fresh, 0);

  const save = () => {
    if (current) { updateSavedSearch(current.id, { name: name.trim() || current.name, alert }); toast({ tone: 'success', text: 'Saved search updated' }); }
    else {
      saveSearch(name.trim() || searchName(search, filters), alert);
      toast({ tone: 'success', text: 'Search saved', small: alert === 'off' ? 'Find it under Saved searches.' : `${ALERT_LABEL[alert]} when new spaces match.` });
    }
    setOpen(false);
  };

  return (
    <>
      <button type="button" className="ls-btn ls-btn--ghost ls-btn--sm" aria-pressed={!!current} onClick={() => setOpen(true)}>
        {current ? <BellRing aria-hidden="true" /> : <Bell aria-hidden="true" />} {current ? 'Saved' : 'Save search'}
      </button>
      {savedSearches.length > 0 && (
        <Menu label="Saved searches" align="end" triggerClass="ls-btn ls-btn--ghost ls-btn--sm"
          trigger={<>Saved searches ({savedSearches.length}){fresh > 0 && <span className="mk-count" aria-label={`${fresh} new spaces`}>{fresh}</span>} <ChevronDown aria-hidden="true" /></>}
          items={[
            { heading: true, label: 'Run a saved search' },
            ...savedSearches.map(x => ({ label: x.fresh ? `${x.name} (${x.fresh} new)` : x.name, checked: x === current, onSelect: () => runSavedSearch(x.id) })),
            { divider: true, label: '' },
            { label: 'Manage saved searches', icon: <Gear />, onSelect: () => navigate('/marketplace/settings#set-searches') },
          ]} />
      )}

      <Dialog open={open} onClose={() => setOpen(false)} size="sm" title={current ? 'Saved search' : 'Save this search'}
        sub={current ? savedSummary(current) : 'Keep these places, types and filters, and hear when new spaces match.'}
        foot={<>
          {current
            ? <button type="button" className="ls-btn ls-btn--ghost" onClick={() => { deleteSavedSearch(current.id); setOpen(false); toast({ tone: 'success', text: 'Saved search deleted' }); }}>Delete</button>
            : <button type="button" className="ls-btn ls-btn--secondary" onClick={() => setOpen(false)}>Cancel</button>}
          <button type="button" className="ls-btn ls-btn--primary" data-autofocus onClick={save}>{current ? 'Save changes' : 'Save search'}</button>
        </>}>
        <div className="mk-tour">
          <div className="ls-field">
            <label htmlFor="ss-name">Name</label>
            <input id="ss-name" className="ls-input" value={name} onChange={e => setName(e.target.value)} />
          </div>
          <div className="ls-field">
            <span className="mk-whenpop__label">Email me new spaces that match</span>
            <div className="mk-chips" role="radiogroup" aria-label="Email me new spaces that match">
              {(['daily', 'weekly', 'off'] as AlertFreq[]).map(a => <button key={a} type="button" role="radio" className="ls-chip" aria-checked={alert === a} aria-pressed={alert === a} onClick={() => setAlert(a)}>{ALERT_LABEL[a]}</button>)}
            </div>
          </div>
          <p className="ls-meta" style={{ margin: 0 }}>Emails go to your work address. Change or stop them any time in Settings.</p>
        </div>
      </Dialog>
    </>
  );
}
