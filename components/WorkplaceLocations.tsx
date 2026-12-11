import React, { useState } from 'react';
import { PageHeader } from './PageHeader';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogBody, DialogFooter } from './ui/dialog';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from './ui/dropdown-menu';
import { MapPin, Search, MoreHorizontal, Plus } from 'lucide-react';
import { toast } from './ui/toast';
import { confirmAction } from './ui/confirm';
import { T, Badge } from './wm/ds';
import '../styles/wm-core-v5.css';

// ─── Types ────────────────────────────────────────────────────────────────────

type TabId = 'hq-preferred' | 'brands';
type BrandMode = 'Open' | 'Limited' | 'None';
type LocationType = 'HQ' | 'Preferred';
type ModalState = 'none' | 'add-preferred' | 'add-hq' | 'edit-location';

interface Location {
  id: string;
  type: LocationType;
  venue: string;
  description: string;
  city: string;
  state: string;
  geofence: boolean;
  radius: string;
  message: string;
  customCTA: boolean;
  ctaText: string;
  ctaUrl: string;
}

interface Brand {
  id: string;
  name: string;
  locationCount: number;
  enabled: boolean;
}

// ─── Mock data ────────────────────────────────────────────────────────────────

// HQ leases and the licensed dedicated spaces from the License Tracker (San Francisco is set up as a new managed space).
const MOCK_LOCATIONS: Location[] = [
  { id: '1', type: 'HQ', venue: 'Tel Tech – New York HQ', description: 'One World Trade Center', city: 'New York', state: 'NY', geofence: true, radius: '25', message: 'Looks like you are searching for space where we have a Tel Tech office. Book a desk with us before booking elsewhere.', customCTA: true, ctaText: 'Book at Tel Tech', ctaUrl: 'https://tel.tech/bookadesk' },
  { id: '2', type: 'HQ', venue: 'Tel Tech – Austin HQ', description: 'Congress Tower', city: 'Austin', state: 'TX', geofence: true, radius: '25', message: 'Looks like you are searching for space where we have a Tel Tech office. Book a desk with us before booking elsewhere.', customCTA: true, ctaText: 'Book at Tel Tech', ctaUrl: 'https://tel.tech/bookadesk' },
  { id: '3', type: 'HQ', venue: 'Tel Tech – Sydney Office', description: 'Bligh Street', city: 'Sydney', state: 'NSW', geofence: true, radius: '25', message: '', customCTA: false, ctaText: '', ctaUrl: '' },
  { id: '4', type: 'Preferred', venue: 'IWG – London', description: 'Tel Tech dedicated space · license TT-2025-004', city: 'London', state: 'UK', geofence: true, radius: '10', message: 'Tel Tech has dedicated space here. Book it before booking elsewhere.', customCTA: false, ctaText: '', ctaUrl: '' },
  { id: '5', type: 'Preferred', venue: 'Industrious – Seattle', description: 'Tel Tech dedicated space · license TT-2023-005', city: 'Seattle', state: 'WA', geofence: true, radius: '10', message: 'Tel Tech has dedicated space here. Book it before booking elsewhere.', customCTA: false, ctaText: '', ctaUrl: '' },
  { id: '6', type: 'Preferred', venue: 'Industrious – Boston', description: 'Tel Tech dedicated space · license TT-2024-006', city: 'Boston', state: 'MA', geofence: true, radius: '10', message: 'Tel Tech has dedicated space here. Book it before booking elsewhere.', customCTA: false, ctaText: '', ctaUrl: '' },
  { id: '7', type: 'Preferred', venue: 'WeWork – Chicago', description: 'Tel Tech dedicated space · license TT-2024-007', city: 'Chicago', state: 'IL', geofence: true, radius: '10', message: 'Tel Tech has dedicated space here. Book it before booking elsewhere.', customCTA: false, ctaText: '', ctaUrl: '' },
  { id: '8', type: 'Preferred', venue: 'WeWork – Los Angeles', description: 'Tel Tech dedicated space · license TT-2024-008', city: 'Los Angeles', state: 'CA', geofence: true, radius: '10', message: 'Tel Tech has dedicated space here. Book it before booking elsewhere.', customCTA: false, ctaText: '', ctaUrl: '' },
  { id: '9', type: 'Preferred', venue: 'WeWork – Washington', description: 'Tel Tech dedicated space · license TT-2025-009', city: 'Washington', state: 'DC', geofence: true, radius: '10', message: 'Tel Tech has dedicated space here. Book it before booking elsewhere.', customCTA: false, ctaText: '', ctaUrl: '' },
  { id: '10', type: 'Preferred', venue: 'Spaces – Toronto', description: 'Tel Tech dedicated space · license TT-2025-010', city: 'Toronto', state: 'ON', geofence: true, radius: '10', message: 'Tel Tech has dedicated space here. Book it before booking elsewhere.', customCTA: false, ctaText: '', ctaUrl: '' },
  { id: '11', type: 'Preferred', venue: 'Industrious – Atlanta', description: 'Tel Tech dedicated space · license TT-2024-011', city: 'Atlanta', state: 'GA', geofence: true, radius: '10', message: 'Tel Tech has dedicated space here. Book it before booking elsewhere.', customCTA: false, ctaText: '', ctaUrl: '' },
  { id: '12', type: 'Preferred', venue: 'Novel Coworking – Miami', description: 'Tel Tech dedicated space · license TT-2025-012', city: 'Miami', state: 'FL', geofence: true, radius: '10', message: 'Tel Tech has dedicated space here. Book it before booking elsewhere.', customCTA: false, ctaText: '', ctaUrl: '' },
  { id: '13', type: 'Preferred', venue: 'LiquidSpace – San Francisco', description: 'Tel Tech dedicated space · license TT-2026-013', city: 'San Francisco', state: 'CA', geofence: true, radius: '10', message: 'Tel Tech has dedicated space here. Book it before booking elsewhere.', customCTA: false, ctaText: '', ctaUrl: '' },
  { id: '14', type: 'Preferred', venue: 'LiquidSpace – Dallas', description: 'Tel Tech dedicated space · license TT-2026-014', city: 'Dallas', state: 'TX', geofence: true, radius: '10', message: 'Tel Tech has dedicated space here. Book it before booking elsewhere.', customCTA: false, ctaText: '', ctaUrl: '' },
];

const MOCK_BRANDS: Brand[] = [
  { id: '1',  name: '25N Coworking',                  locationCount: 4,  enabled: true },
  { id: '2',  name: '360 Suites',                     locationCount: 3,  enabled: true },
  { id: '3',  name: '91Springboard',                  locationCount: 29, enabled: true },
  { id: '4',  name: 'AEC – American Executive Centers', locationCount: 6, enabled: true },
  { id: '5',  name: 'AfricaWorks',                    locationCount: 1,  enabled: true },
  { id: '6',  name: 'ALCOVE',                         locationCount: 4,  enabled: true },
  { id: '7',  name: 'AmeriCenters, Inc.',             locationCount: 8,  enabled: true },
  { id: '8',  name: 'Apt CoWork',                     locationCount: 16, enabled: true },
  { id: '9',  name: 'ARC Club',                       locationCount: 1,  enabled: true },
  { id: '10', name: 'Argyll',                         locationCount: 0,  enabled: true },
  { id: '11', name: 'Bizspace',                       locationCount: 12, enabled: true },
  { id: '12', name: 'Bond Collective',                locationCount: 5,  enabled: true },
  { id: '13', name: 'CoWork Inc.',                    locationCount: 7,  enabled: false },
  { id: '14', name: 'Deskpass',                       locationCount: 22, enabled: true },
  { id: '15', name: 'Endeavor',                       locationCount: 3,  enabled: true },
];

// ─── Shared parts (v5.2) ──────────────────────────────────────────────────────

function ToggleRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="wmc-switch" style={{ marginBottom: 0 }}>
      <input type="checkbox" role="switch" className="ls-toggle" checked={checked} onChange={e => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

/** Row actions: v5.2 menu panel. Destructive items sit last, after a separator. */
function RowMenu({ name, items }: { name: string; items: { label: string; danger?: boolean; onClick: () => void }[] }) {
  const safe = items.filter(i => !i.danger);
  const danger = items.filter(i => i.danger);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="wmc-kebab" aria-label={`Actions for ${name}`}><MoreHorizontal aria-hidden /></button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {safe.map(item => <DropdownMenuItem key={item.label} onSelect={item.onClick}>{item.label}</DropdownMenuItem>)}
        {danger.length > 0 && safe.length > 0 && <DropdownMenuSeparator />}
        {danger.map(item => <DropdownMenuItem key={item.label} variant="destructive" onSelect={item.onClick}>{item.label}</DropdownMenuItem>)}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function FormRow({ label, htmlFor, required, error, children }: { label: string; htmlFor?: string; required?: boolean; error?: string; children: React.ReactNode }) {
  return (
    <div className="wmc-formrow" style={{ alignItems: 'start' }}>
      <label className="wmc-label" htmlFor={htmlFor} style={{ margin: 0, paddingTop: 9 }}>{label}{required && <span className="wmc-req" aria-hidden> *</span>}</label>
      <div>
        {children}
        {error && <p className="wmc-error" role="alert">{error}</p>}
      </div>
    </div>
  );
}

type LocForm = { name: string; venue: string; geofence: boolean; radius: string; message: string; customCTA: boolean; ctaText: string; ctaUrl: string };

/** Fields shared by the Add HQ and Edit location modals. */
function LocationFields({ idPrefix, form, setForm, errors, clearError }: {
  idPrefix: string; form: LocForm; setForm: React.Dispatch<React.SetStateAction<LocForm>>;
  errors: { name?: string; venue?: string }; clearError: (k: 'name' | 'venue') => void;
}) {
  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <FormRow label="Name" htmlFor={`${idPrefix}-name`} required error={errors.name}>
        <input id={`${idPrefix}-name`} className="ls-input" aria-invalid={!!errors.name} value={form.name} onChange={e => { setForm(f => ({ ...f, name: e.target.value })); clearError('name'); }} />
      </FormRow>
      <FormRow label="Venue" htmlFor={`${idPrefix}-venue`} required error={errors.venue}>
        <input id={`${idPrefix}-venue`} className="ls-input" aria-invalid={!!errors.venue} value={form.venue} onChange={e => { setForm(f => ({ ...f, venue: e.target.value })); clearError('venue'); }} />
      </FormRow>
      <ToggleRow label="Geofence" checked={form.geofence} onChange={v => setForm(f => ({ ...f, geofence: v }))} />
      {form.geofence && (
        <>
          <FormRow label="Radius (miles)" htmlFor={`${idPrefix}-radius`}>
            <input id={`${idPrefix}-radius`} className="ls-input" type="number" inputMode="decimal" value={form.radius} onChange={e => setForm(f => ({ ...f, radius: e.target.value }))} placeholder="50" style={{ maxWidth: 140 }} />
          </FormRow>
          <FormRow label="Message" htmlFor={`${idPrefix}-msg`}>
            <textarea id={`${idPrefix}-msg`} className="ls-input" style={{ minHeight: 72 }} value={form.message} onChange={e => setForm(f => ({ ...f, message: e.target.value }))} placeholder="Shown to members who search near this location" />
          </FormRow>
        </>
      )}
      <ToggleRow label="Custom call to action" checked={form.customCTA} onChange={v => setForm(f => ({ ...f, customCTA: v }))} />
      {form.customCTA && (
        <>
          <FormRow label="Button text" htmlFor={`${idPrefix}-ctatext`}>
            <input id={`${idPrefix}-ctatext`} className="ls-input" value={form.ctaText} onChange={e => setForm(f => ({ ...f, ctaText: e.target.value }))} />
          </FormRow>
          <FormRow label="Button link" htmlFor={`${idPrefix}-ctaurl`}>
            <input id={`${idPrefix}-ctaurl`} className="ls-input" type="url" value={form.ctaUrl} onChange={e => setForm(f => ({ ...f, ctaUrl: e.target.value }))} placeholder="https://" />
          </FormRow>
        </>
      )}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

interface WorkplaceLocationsProps {
  onAIAssistantOpen?: () => void;
  isAIDrawerOpen?: boolean;
}

export function WorkplaceLocations({ onAIAssistantOpen = () => {}, isAIDrawerOpen = false }: WorkplaceLocationsProps) {
  const [activeTab, setActiveTab] = useState<TabId>('hq-preferred');
  const [locations, setLocations] = useState<Location[]>(MOCK_LOCATIONS);
  const [brands, setBrands] = useState<Brand[]>(MOCK_BRANDS);
  const [brandMode, setBrandMode] = useState<BrandMode>('Open');

  // Search
  const [locationSearch, setLocationSearch] = useState('');
  const [brandSearch, setBrandSearch] = useState('');

  // Modals
  const [modal, setModal] = useState<ModalState>('none');
  const [editingLocation, setEditingLocation] = useState<Location | null>(null);

  // Add HQ form
  const [formErrors, setFormErrors] = useState<{ name?: string; venue?: string }>({});
  const [prefError, setPrefError] = useState('');
  const [addHQForm, setAddHQForm] = useState<LocForm>({ name: '', venue: '', geofence: false, radius: '', message: '', customCTA: false, ctaText: '', ctaUrl: '' });

  // Add Preferred form
  const [addPrefForm, setAddPrefForm] = useState({ name: '', venueGroup: '' });

  // Edit form (seeded from editingLocation)
  const [editForm, setEditForm] = useState<LocForm>({ name: '', venue: '', geofence: false, radius: '', message: '', customCTA: false, ctaText: '', ctaUrl: '' });

  const openEdit = (loc: Location) => {
    setEditingLocation(loc);
    setFormErrors({});
    setEditForm({ name: loc.venue, venue: loc.venue, geofence: loc.geofence, radius: loc.radius, message: loc.message, customCTA: loc.customCTA, ctaText: loc.ctaText, ctaUrl: loc.ctaUrl });
    setModal('edit-location');
  };

  const handleSaveEdit = () => {
    if (!editingLocation) return;
    const errs = { name: editForm.name.trim() ? undefined : 'Enter a name.', venue: editForm.venue.trim() ? undefined : 'Enter the venue.' };
    setFormErrors(errs);
    if (errs.name || errs.venue) return;
    setLocations(prev => prev.map(l => l.id === editingLocation.id ? {
      ...l,
      venue: editForm.venue, description: editForm.venue,
      geofence: editForm.geofence, radius: editForm.geofence ? editForm.radius : '',
      message: editForm.message, customCTA: editForm.customCTA,
      ctaText: editForm.customCTA ? editForm.ctaText : '',
      ctaUrl: editForm.customCTA ? editForm.ctaUrl : '',
    } : l));
    setModal('none');
    toast.success('Location updated');
  };

  const handleAddHQ = () => {
    const errs = { name: addHQForm.name.trim() ? undefined : 'Enter a name.', venue: addHQForm.venue.trim() ? undefined : 'Enter the venue.' };
    setFormErrors(errs);
    if (errs.name || errs.venue) return;
    const loc: Location = {
      id: String(Date.now()), type: 'HQ',
      venue: addHQForm.venue, description: addHQForm.venue,
      city: '', state: '',
      geofence: addHQForm.geofence, radius: addHQForm.geofence ? addHQForm.radius : '',
      message: addHQForm.message, customCTA: addHQForm.customCTA,
      ctaText: addHQForm.customCTA ? addHQForm.ctaText : '',
      ctaUrl: addHQForm.customCTA ? addHQForm.ctaUrl : '',
    };
    setLocations(prev => [...prev, loc]);
    setAddHQForm({ name: '', venue: '', geofence: false, radius: '', message: '', customCTA: false, ctaText: '', ctaUrl: '' });
    setModal('none');
    toast.success('HQ added');
  };

  const handleAddPreferred = () => {
    if (!addPrefForm.name.trim()) { setPrefError('Enter a name.'); return; }
    const loc: Location = {
      id: String(Date.now()), type: 'Preferred',
      venue: addPrefForm.name, description: addPrefForm.name,
      city: '', state: '', geofence: false, radius: '',
      message: '', customCTA: false, ctaText: '', ctaUrl: '',
    };
    setLocations(prev => [...prev, loc]);
    setAddPrefForm({ name: '', venueGroup: '' });
    setModal('none');
    toast.success('Preferred location added');
  };

  const handleRemoveLocation = async (id: string) => {
    const index = locations.findIndex(l => l.id === id);
    const loc = locations[index];
    if (!loc) return;
    if (!(await confirmAction({
      title: `Remove ${loc.venue}?`,
      body: loc.type === 'HQ' ? 'Members will no longer be pointed to this office, and its geofence stops.' : 'It will no longer be promoted to your members.',
      confirmLabel: 'Remove',
    }))) return;
    setLocations(prev => prev.filter(l => l.id !== id));
    toast.success(`${loc.venue} removed`, {
      action: { label: 'Undo', onClick: () => setLocations(prev => {
        if (prev.some(l => l.id === id)) return prev;
        const n = [...prev]; n.splice(Math.min(index, n.length), 0, loc); return n;
      }) },
    });
  };

  const toggleGeofenceInTable = (id: string) => {
    setLocations(prev => prev.map(l => l.id === id ? { ...l, geofence: !l.geofence, radius: !l.geofence ? '50' : '' } : l));
  };

  const allBrandsChecked = brands.every(b => b.enabled);
  const someBrandsChecked = brands.some(b => b.enabled) && !allBrandsChecked;

  const toggleAllBrands = () => {
    setBrands(prev => prev.map(b => ({ ...b, enabled: !allBrandsChecked })));
  };

  const filteredLocations = locations.filter(l =>
    !locationSearch ||
    l.venue.toLowerCase().includes(locationSearch.toLowerCase()) ||
    l.city.toLowerCase().includes(locationSearch.toLowerCase()) ||
    l.state.toLowerCase().includes(locationSearch.toLowerCase())
  );

  const filteredBrands = brands.filter(b =>
    !brandSearch || b.name.toLowerCase().includes(brandSearch.toLowerCase())
  );

  const TABS = [
    { id: 'hq-preferred' as TabId, label: 'HQ and preferred locations' },
    { id: 'brands' as TabId, label: 'Brands' },
  ];

  return (
    <div className="min-h-screen" style={{ backgroundColor: T.page }}>
      <PageHeader
        variant="light"
        breadcrumb={["Workplace Manager"]}
        icon={<MapPin className="h-6 w-6" />}
        title="Locations"
        subtitle="Manage the locations your members can access: curate brands, set preferred locations, and add HQ and hub locations."
        onAIAssistantOpen={onAIAssistantOpen}
        isAIDrawerOpen={isAIDrawerOpen}
        hideAIButton
      />

      <div className="wmc-body" style={{ paddingTop: 16 }}>
        <div className="ls-card" style={{ padding: 0, overflow: 'hidden' }}>

          <div style={{ padding: '4px 24px 0' }}>
            <div className="ls-tabs" role="tablist" aria-label="Locations" style={{ overflowX: 'auto' }}>
              {TABS.map(tab => (
                <button key={tab.id} type="button" role="tab" id={`loc-tab-${tab.id}`} aria-selected={activeTab === tab.id} aria-controls="loc-panel" onClick={() => setActiveTab(tab.id)} style={{ whiteSpace: 'nowrap' }}>
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div id="loc-panel" role="tabpanel" aria-labelledby={`loc-tab-${activeTab}`} style={{ padding: 24 }}>

            {/* ── HQ and preferred locations ─────────────────────────────── */}
            {activeTab === 'hq-preferred' && (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, gap: 12, flexWrap: 'wrap' }}>
                  <label className="wmc-search" style={{ flex: '1 1 220px', maxWidth: 280 }}>
                    <Search aria-hidden />
                    <input className="ls-input" value={locationSearch} onChange={e => setLocationSearch(e.target.value)} placeholder="Search locations" aria-label="Search locations" />
                  </label>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" className="ls-btn ls-btn--secondary" onClick={() => { setPrefError(''); setModal('add-preferred'); }}><Plus aria-hidden /> Add preferred location</button>
                    <button type="button" className="ls-btn ls-btn--primary" onClick={() => { setFormErrors({}); setModal('add-hq'); }}><Plus aria-hidden /> Add HQ</button>
                  </div>
                </div>

                <div className="ls-table-wrap" style={{ borderRadius: 10 }}>
                  <table className="ls-table" style={{ minWidth: 820 }}>
                    <thead>
                      <tr>
                        <th>Type</th><th>Venue</th><th>Description</th><th>City</th><th>State</th><th>Geofence</th><th className="is-num">Radius (mi)</th><th style={{ width: 48 }}><span className="sr-only">Actions</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredLocations.length === 0 ? (
                        <tr><td colSpan={8} style={{ height: 'auto', padding: 0 }}>
                          <div className="ls-empty" style={{ padding: '36px 24px' }}>
                            <strong style={{ color: T.heading }}>No locations found</strong>
                            <span>{locationSearch ? `Nothing matches “${locationSearch}”.` : 'Add an HQ or a preferred location to get started.'}</span>
                          </div>
                        </td></tr>
                      ) : filteredLocations.map(loc => (
                        <tr key={loc.id}>
                          <td><Badge tone={loc.type === 'HQ' ? 'blue' : 'slate'}>{loc.type}</Badge></td>
                          <td className="is-truncate" title={loc.venue} style={{ maxWidth: 220 }}><strong>{loc.venue}</strong></td>
                          <td className="is-truncate" title={loc.description} style={{ maxWidth: 240, color: T.secondary }}>{loc.description}</td>
                          <td style={{ color: T.secondary }}>{loc.city || '—'}</td>
                          <td style={{ color: T.secondary }}>{loc.state || '—'}</td>
                          <td>
                            <label className="ls-check" title={loc.geofence ? 'Geofence on' : 'Geofence off'}>
                              <input type="checkbox" checked={loc.geofence} onChange={() => toggleGeofenceInTable(loc.id)} aria-label={`Geofence for ${loc.venue}`} />
                            </label>
                          </td>
                          <td className="is-num" style={{ color: T.secondary }}>{loc.geofence && loc.radius ? loc.radius : '—'}</td>
                          <td style={{ textAlign: 'right' }}>
                            <RowMenu name={loc.venue} items={[
                              { label: 'Edit', onClick: () => openEdit(loc) },
                              { label: 'Remove', danger: true, onClick: () => handleRemoveLocation(loc.id) },
                            ]} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <p className="ls-meta" style={{ marginTop: 12 }}>Showing {filteredLocations.length} of {locations.length} locations</p>
              </div>
            )}

            {/* ── Brands ───────────────────────────────────────────────── */}
            {activeTab === 'brands' && (
              <section className="wmc-subcard">
                <h3 className="wmc-h3">Brand access</h3>
                <p className="wmc-sub" style={{ margin: '6px 0 16px' }}>Choose which coworking brands your team members can find.</p>

                <div className="ls-segmented" role="group" aria-label="Brand access">
                  {(['Open', 'Limited', 'None'] as BrandMode[]).map(mode => (
                    <button key={mode} type="button" aria-pressed={brandMode === mode} onClick={() => setBrandMode(mode)}>{mode}</button>
                  ))}
                </div>

                {brandMode === 'Limited' && (
                  <div style={{ marginTop: 20 }}>
                    <label className="wmc-search" style={{ display: 'block', marginBottom: 12, maxWidth: 280 }}>
                      <Search aria-hidden />
                      <input className="ls-input" value={brandSearch} onChange={e => setBrandSearch(e.target.value)} placeholder="Search brands" aria-label="Search brands" />
                    </label>

                    <div className="ls-table-wrap" style={{ borderRadius: 10 }}>
                      <table className="ls-table" style={{ minWidth: 480 }}>
                        <thead>
                          <tr>
                            <th style={{ width: 48 }}>
                              <label className="ls-check">
                                <input
                                  type="checkbox"
                                  aria-label="Select all brands"
                                  checked={allBrandsChecked}
                                  ref={el => { if (el) el.indeterminate = someBrandsChecked; }}
                                  onChange={toggleAllBrands}
                                />
                              </label>
                            </th>
                            <th>Name</th>
                            <th className="is-num">Locations</th>
                            <th style={{ width: 48 }}><span className="sr-only">Actions</span></th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredBrands.length === 0 ? (
                            <tr><td colSpan={4} style={{ height: 'auto', padding: 0 }}><div className="ls-empty" style={{ padding: 24 }}>No brands match “{brandSearch}”.</div></td></tr>
                          ) : filteredBrands.map(brand => (
                            <tr key={brand.id}>
                              <td>
                                <label className="ls-check">
                                  <input type="checkbox" aria-label={brand.name} checked={brand.enabled} onChange={() => setBrands(prev => prev.map(b => b.id === brand.id ? { ...b, enabled: !b.enabled } : b))} />
                                </label>
                              </td>
                              <td className="is-truncate" title={brand.name}><strong>{brand.name}</strong></td>
                              <td className="is-num" style={{ color: T.secondary }}>{brand.locationCount}</td>
                              <td style={{ textAlign: 'right' }}>
                                <RowMenu name={brand.name} items={[{ label: 'Preview', onClick: () => toast.info(`Previewing ${brand.name}`) }]} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <p className="ls-meta" style={{ marginTop: 12 }}>Showing {filteredBrands.length} of {brands.length} brands · {brands.filter(b => b.enabled).length} selected</p>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 20 }}>
                  <button type="button" className="ls-btn ls-btn--primary" onClick={() => toast.success('Brand settings saved')}>Save</button>
                </div>
              </section>
            )}

          </div>
        </div>
      </div>

      {/* ── Edit location modal ──────────────────────────────────────────── */}
      <Dialog open={modal === 'edit-location'} onOpenChange={open => { if (!open) setModal('none'); }}>
        <DialogContent size="md" className="p-0">
          <DialogHeader>
            <DialogTitle>Edit {editingLocation?.type === 'HQ' ? 'HQ' : 'preferred location'}</DialogTitle>
            <DialogDescription>{editingLocation?.venue}</DialogDescription>
          </DialogHeader>
          <form onSubmit={e => { e.preventDefault(); handleSaveEdit(); }} style={{ display: 'contents' }}>
            <DialogBody>
              <LocationFields idPrefix="loc-edit" form={editForm} setForm={setEditForm} errors={formErrors} clearError={k => setFormErrors(er => ({ ...er, [k]: undefined }))} />
            </DialogBody>
            <DialogFooter>
              <button type="button" className="ls-btn ls-btn--secondary" onClick={() => setModal('none')}>Cancel</button>
              <button type="submit" className="ls-btn ls-btn--primary">Save changes</button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Add preferred location modal ─────────────────────────────────── */}
      <Dialog open={modal === 'add-preferred'} onOpenChange={open => { if (!open) setModal('none'); }}>
        <DialogContent size="sm" className="p-0">
          <DialogHeader>
            <DialogTitle>Add preferred location</DialogTitle>
            <DialogDescription>Preferred locations are shown to members before other results.</DialogDescription>
          </DialogHeader>
          <form onSubmit={e => { e.preventDefault(); handleAddPreferred(); }} style={{ display: 'contents' }}>
            <DialogBody>
              <div style={{ display: 'grid', gap: 14 }}>
                <FormRow label="Name" htmlFor="loc-pref-name" required error={prefError}>
                  <input id="loc-pref-name" className="ls-input" autoFocus aria-invalid={!!prefError} value={addPrefForm.name} onChange={e => { setAddPrefForm(f => ({ ...f, name: e.target.value })); setPrefError(''); }} />
                </FormRow>
                <FormRow label="Venue group" htmlFor="loc-pref-group">
                  <input id="loc-pref-group" className="ls-input" value={addPrefForm.venueGroup} onChange={e => setAddPrefForm(f => ({ ...f, venueGroup: e.target.value }))} />
                </FormRow>
              </div>
            </DialogBody>
            <DialogFooter>
              <button type="button" className="ls-btn ls-btn--secondary" onClick={() => setModal('none')}>Cancel</button>
              <button type="submit" className="ls-btn ls-btn--primary">Add location</button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Add HQ modal ──────────────────────────────────────────────────── */}
      <Dialog open={modal === 'add-hq'} onOpenChange={open => { if (!open) setModal('none'); }}>
        <DialogContent size="md" className="p-0">
          <DialogHeader>
            <DialogTitle>Add HQ</DialogTitle>
            <DialogDescription>An office of your own that members can book before flex space.</DialogDescription>
          </DialogHeader>
          <form onSubmit={e => { e.preventDefault(); handleAddHQ(); }} style={{ display: 'contents' }}>
            <DialogBody>
              <LocationFields idPrefix="loc-hq" form={addHQForm} setForm={setAddHQForm} errors={formErrors} clearError={k => setFormErrors(er => ({ ...er, [k]: undefined }))} />
            </DialogBody>
            <DialogFooter>
              <button type="button" className="ls-btn ls-btn--secondary" onClick={() => setModal('none')}>Cancel</button>
              <button type="submit" className="ls-btn ls-btn--primary">Add HQ</button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

    </div>
  );
}
