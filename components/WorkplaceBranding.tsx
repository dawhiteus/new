import React, { useState, useRef } from 'react';
import { PageHeader } from './PageHeader';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogBody, DialogFooter, DialogClose } from './ui/dialog';
import { Palette, Upload, Trash2, Plus, Bold, Italic, Underline, Strikethrough, List, ListOrdered, AlignLeft, AlignCenter, AlignRight, AlignJustify, Link2, Undo2, Redo2, Highlighter, Eraser } from 'lucide-react';
import { toast } from './ui/toast';
import { confirmAction } from './ui/confirm';
import { StatusBadge } from './wm/ds';
import { RowMenu } from './WorkplaceSearches';
import '../styles/wm-activity-v5.css';

// ─── Types ────────────────────────────────────────────────────────────────────

interface WorkplaceBrandingProps {
  onAIAssistantOpen?: () => void;
  isAIDrawerOpen?: boolean;
}

type TabId = 'general' | 'onboarding' | 'portal' | 'email';

interface FaqRow {
  id: string;
  type: string;
  subject: string;
  visible: boolean;
  content: string;
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const FAQ_ROWS: FaqRow[] = [
  {
    id: '1', type: 'Question and answer', subject: 'What is LiquidSpace?', visible: false,
    content: 'LiquidSpace is a marketplace that connects providers of office space (hosts) with people (guests) who need on-demand space. You can search for desks and meeting rooms in any city, narrow the results with filters, and book directly on the platform.',
  },
  {
    id: '2', type: 'Question and answer', subject: 'Welcome to LiquidSpace', visible: false,
    content: 'You now have access to a global marketplace of on-demand workspace. Find a place to work or meet at thousands of independent and brand-name flexible offices. Book instantly and pay as you go, by the hour, day, month or longer.',
  },
  {
    id: '3', type: 'Question and answer', subject: 'Payments for reservations', visible: false,
    content: 'LiquidSpace processes payments simply and securely, so you can book and manage all your reservations in one place. You can add a card to pay for reservations; it is charged 24 hours before the reservation starts. If your company pays, you will see the cost but will not need a payment method.',
  },
  {
    id: '4', type: 'Question and answer', subject: 'Where can I book?', visible: false,
    content: 'Your company has set preferred locations so you can choose where to work from a network of approved workspaces. See recommended locations nearby, or use the search bar in the header to search anywhere you need to work.',
  },
  {
    id: '5', type: 'Question and answer', subject: 'How much can I spend?', visible: false,
    content: 'Your company has set a budget for each employee so you can make your own workspace choices. You will see a warning when booking if you go over the approved limits. To go ahead, ask your admin for help booking above your limit.',
  },
  {
    id: '6', type: 'Question and answer', subject: 'How do I book a desk or meeting room?', visible: true,
    content: 'Go to www.liquidspace.com/teltech and search by space type, duration and location. Open a listing to see its description and, for most listings, a calendar. Choose your times and select Book it. Many listings are instant book and send check-in instructions straight away; others ask the host to confirm availability first.',
  },
  {
    id: '7', type: 'Question and answer', subject: 'What happens when I book? How do I get into the building?', visible: true,
    content: 'Each listing has its own access instructions. LiquidSpace works with every provider so they are ready for people who book through the platform, so your visit will not be a surprise. Most reservations start with a check-in at reception, where you are shown to your space.',
  },
  {
    id: '8', type: 'Question and answer', subject: 'Cancellation policy', visible: true,
    content: 'Most locations have a 24-hour cancellation policy, though some need more notice. You can see the policy in your reservation details.\n\nYou can cancel or change a reservation up to the notice period before it starts, no questions asked. If you cancel later, the full cost is charged to your payment method.',
  },
  {
    id: '9', type: 'Question and answer', subject: 'A city on the map is circled in red and shows nothing. Why?', visible: true,
    content: 'Listings within 50 miles of a Tel Tech office are restricted. This programme supports employees who do not live near an office. If you live near one, please use it (for example, Bay Area employees should use the SF office).',
  },
  {
    id: '10', type: 'Question and answer', subject: 'Is there a limit to what I can book?', visible: true,
    content: 'Each person has a limit of $150 a day and $800 a month. If you need to go over it for an approved business reason, contact coworkingspace@teltech.com.',
  },
  {
    id: '11', type: 'Question and answer', subject: 'I cannot find a location near me. What now?', visible: true,
    content: 'New providers join LiquidSpace all the time. If nothing near you works, email coworkingspace@teltech.com and we will look for a space near you that can join the platform. If you already know a provider nearby, tell us.',
  },
  {
    id: '12', type: 'Question and answer', subject: 'Need help?', visible: true,
    content: 'Contact the LiquidSpace team by chat, by email at support@liquidspace.com, or by phone. We can help with any question about the platform or our flexible office partners.',
  },
  {
    id: '13', type: 'Question and answer', subject: 'Request to book', visible: true,
    content: 'Some locations show Request to book instead of Book it now. Someone reviews these requests to confirm availability, so they need 2 days’ notice and can take up to 1 business day to confirm.\n\nIf the space is not available, the LiquidSpace team can help you find another.',
  },
  {
    id: '14', type: 'Question and answer', subject: 'Social discovery', visible: true,
    content: 'When colleagues book near you, you will see that activity week by week on your dashboard. Use it to plan days with your team or meet people from other teams.\n\nTo keep your bookings private, change your visibility from your profile menu.\n\nYour bookings are only visible to colleagues whose home base is within 50 miles of yours.',
  },
];

const ONBOARDING_IMAGES = [
  'https://images.unsplash.com/photo-1497366216548-37526070297c?w=400&h=250&fit=crop',
  'https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=400&h=250&fit=crop',
  'https://images.unsplash.com/photo-1524758631624-e2822e304c36?w=400&h=250&fit=crop',
  'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?w=400&h=250&fit=crop',
  'https://images.unsplash.com/photo-1600508774634-4e11d34730e2?w=400&h=250&fit=crop',
];

// Extra stock images handed out by the mock "upload" action.
const UPLOAD_POOL = [
  ...ONBOARDING_IMAGES,
  'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=400&h=250&fit=crop',
  'https://images.unsplash.com/photo-1531973576160-7125cd663d86?w=400&h=250&fit=crop',
  'https://images.unsplash.com/photo-1517502884422-41eaead166d4?w=400&h=250&fit=crop',
];

// ─── Shared sub-components ────────────────────────────────────────────────────

function Card({ title, sub, action, flush, children }: { title: string; sub?: string; action?: React.ReactNode; flush?: boolean; children: React.ReactNode }) {
  return (
    <section className="wma-card" style={{ marginBottom: 20, overflow: 'hidden' }}>
      <div className="wma-card__head" style={{ padding: '20px 24px 0', marginBottom: flush ? 16 : 0 }}>
        <div>
          <h2 className="wma-card__title">{title}</h2>
          {sub && <p className="wma-card__sub">{sub}</p>}
        </div>
        {action}
      </div>
      <div style={{ padding: flush ? 0 : '16px 24px 24px' }}>{children}</div>
    </section>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="wma-toggles">
      <label className="wma-toggle">
        <input type="checkbox" role="switch" className="ls-toggle" checked={checked} onChange={e => onChange(e.target.checked)} />
        {label}
      </label>
    </div>
  );
}

const SaveBtn = ({ onClick }: { onClick: () => void }) => (
  <div className="wma-actions"><button type="button" className="ls-btn ls-btn--primary" onClick={onClick}>Save</button></div>
);

function FieldRow({ label, htmlFor, children }: { label: string; htmlFor?: string; children: React.ReactNode }) {
  return (
    <div className="wma-row">
      {htmlFor ? <label htmlFor={htmlFor}>{label}</label> : <span className="wma-row__label">{label}</span>}
      <div style={{ minWidth: 0 }}>{children}</div>
    </div>
  );
}

/** The customer's own logo (mock), so it keeps its own brand colours. */
function TelTechLogo({ height = 30 }: { height?: number }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }} role="img" aria-label="Tel Tech logo">
      <svg height={height} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="1" y="1" width="22" height="22" rx="6" fill="#1D4ED8" />
        <path d="M6 8.2h12M12 8.2v8" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="18.4" cy="16.6" r="1.7" fill="#38BDF8" />
      </svg>
      <span aria-hidden="true" style={{ fontWeight: 700, fontSize: height * 0.62, color: '#1E3A8A', letterSpacing: '-0.02em' }}>
        Tel<span style={{ color: '#1D4ED8' }}>Tech</span>
      </span>
    </span>
  );
}

function UploadCard({ hint = 'JPG or PNG, up to 5 MB' }: { hint?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="wma-upload">
      <div className="wma-logo-box"><TelTechLogo /></div>
      <button type="button" className="ls-btn ls-btn--secondary" onClick={() => ref.current?.click()}><Upload aria-hidden="true" /> Upload</button>
      <input ref={ref} type="file" accept="image/png,image/jpeg" hidden onChange={() => toast.success('Image uploaded')} />
      <p className="wma-meta">{hint}</p>
    </div>
  );
}

// Static toolbar mimicking the production rich-text editor chrome.
const RTE_TOOLS: [React.ComponentType<any>, string][] = [
  [Bold, 'Bold'], [Italic, 'Italic'], [Underline, 'Underline'], [Strikethrough, 'Strikethrough'], [List, 'Bulleted list'], [ListOrdered, 'Numbered list'],
  [AlignLeft, 'Align left'], [AlignCenter, 'Centre'], [AlignRight, 'Align right'], [AlignJustify, 'Justify'], [Highlighter, 'Highlight'], [Eraser, 'Clear formatting'],
  [Link2, 'Link'], [Undo2, 'Undo'], [Redo2, 'Redo'],
];

function RichTextArea({ id, value, onChange, minHeight = 90 }: { id?: string; value: string; onChange: (v: string) => void; minHeight?: number }) {
  return (
    <div className="wma-rte">
      <textarea id={id} style={{ minHeight }} value={value} onChange={e => onChange(e.target.value)} />
      <div className="wma-rte__bar" role="toolbar" aria-label="Formatting">
        {RTE_TOOLS.map(([I, label]) => <button key={label} type="button" aria-label={label} title={label}><I aria-hidden="true" /></button>)}
      </div>
    </div>
  );
}

// ─── Tab: General ─────────────────────────────────────────────────────────────

function GeneralTab() {
  const [hqLabel, setHqLabel] = useState('Tel Tech Office');
  const [hqColor, setHqColor] = useState('#1D4ED8');
  const [hqColorHover, setHqColorHover] = useState('#1E3A8A');
  const [hasLogo, setHasLogo] = useState(true);
  const HEX = /^#[0-9a-f]{6}$/i;

  const deleteLogo = async () => {
    const ok = await confirmAction({ title: 'Delete the HQ pin logo?', body: 'The map pin shows the label only until you upload a new logo.', confirmLabel: 'Delete logo' });
    if (!ok) return;
    setHasLogo(false);
    toast.success('Logo deleted', { action: { label: 'Undo', onClick: () => setHasLogo(true) } });
  };

  const colourField = (id: string, label: string, value: string, set: (v: string) => void) => (
    <FieldRow label={label} htmlFor={id}>
      <div className="wma-inline">
        <input type="color" className="wma-swatch" value={HEX.test(value) ? value : '#000000'} onChange={e => set(e.target.value)} aria-label={`${label} picker`} />
        <input id={id} className="ls-input" style={{ maxWidth: 140 }} value={value} onChange={e => set(e.target.value)} aria-invalid={!HEX.test(value)} />
      </div>
      {!HEX.test(value) && <p className="wma-error" style={{ marginTop: 6 }}>Use a hex colour such as #1D4ED8.</p>}
    </FieldRow>
  );

  return (
    <>
      <Card title="Header preview">
        <div className="wma-preview">
          <TelTechLogo height={26} />
          <hr />
          <span>Powered by <b>LiquidSpace</b></span>
        </div>
      </Card>

      <Card title="Header image">
        <UploadCard />
      </Card>

      <Card title="Map pin" sub="How your HQ pin appears on the member search map. It uses the label and colours below.">
        <div className="wma-map" style={{ height: 240 }}>
          <iframe title="Map pin preview" src="https://www.openstreetmap.org/export/embed.html?bbox=-122.4494%2C37.7549%2C-122.3694%2C37.7949&layer=mapnik&marker=37.7719%2C-122.4094" />
        </div>
      </Card>

      <Card title="HQ pin">
        <div className="wma-form">
          <FieldRow label="Label" htmlFor="br-label">
            <input id="br-label" className="ls-input" value={hqLabel} onChange={e => setHqLabel(e.target.value)} />
          </FieldRow>
          {colourField('br-colour', 'Colour', hqColor, setHqColor)}
          {colourField('br-colour-hover', 'Hover colour', hqColorHover, setHqColorHover)}
          <FieldRow label="Logo">
            <div className="wma-inline" style={{ flexWrap: 'wrap' }}>
              {hasLogo ? <div className="wma-logo-box is-sm"><TelTechLogo height={20} /></div> : <span className="wma-muted">No logo</span>}
              <button type="button" className="ls-btn ls-btn--secondary" onClick={() => { setHasLogo(true); toast.success('Logo uploaded'); }}>
                <Upload aria-hidden="true" /> Upload
              </button>
              {hasLogo && <button type="button" className="ls-btn ls-btn--ghost" style={{ color: 'var(--ls-status-danger-text)' }} onClick={deleteLogo}>Delete</button>}
            </div>
          </FieldRow>
          <SaveBtn onClick={() => { if (!HEX.test(hqColor) || !HEX.test(hqColorHover)) return; toast.success('Branding saved'); }} />
        </div>
      </Card>
    </>
  );
}

// ─── Tab: Onboarding ──────────────────────────────────────────────────────────

function OnboardingTab() {
  const [welcomeMsg, setWelcomeMsg] = useState('Welcome to LiquidSpace for Tel Tech');
  const [welcomeTitle, setWelcomeTitle] = useState('Book coworking space near you');
  const [welcomeContent, setWelcomeContent] = useState(
    'You can now book coworking space to support your work. Search desks and meeting rooms near home, book with a click and get to work. Tel Tech pays centrally, so you are never charged.'
  );
  const [videoUrl, setVideoUrl] = useState('https://vimeo.com/liquidspace/getstarted');
  const [images, setImages] = useState<string[]>(ONBOARDING_IMAGES);
  const uploadRef = useRef<HTMLInputElement>(null);

  const handleUploadImage = () => {
    const next = UPLOAD_POOL.find(src => !images.includes(src));
    if (!next) { toast.info('The gallery is full.'); return; }
    setImages(prev => [...prev, next]);
    toast.success('Image uploaded');
  };

  const removeImage = async (src: string, n: number) => {
    const ok = await confirmAction({ title: `Remove image ${n}?`, body: 'New members will no longer see it during onboarding.', confirmLabel: 'Remove image' });
    if (!ok) return;
    const index = images.indexOf(src);
    setImages(prev => prev.filter(s => s !== src));
    toast.success('Image removed', { action: { label: 'Undo', onClick: () => setImages(prev => { const next = [...prev]; next.splice(index, 0, src); return next; }) } });
  };

  return (
    <>
      <Card title="Onboarding images" sub="Shown to new members as they join.">
        <div className="wma-gallery">
          {images.map((src, i) => (
            <div key={src} className="wma-tile">
              <img src={src} alt={`Onboarding image ${i + 1}`} />
              <button type="button" className="wma-iconbtn" aria-label={`Remove image ${i + 1}`} onClick={() => removeImage(src, i + 1)}>
                <Trash2 aria-hidden="true" />
              </button>
            </div>
          ))}
          <button type="button" className="wma-drop is-tile" onClick={() => uploadRef.current?.click()}>
            <Upload aria-hidden="true" />
            <b>Upload image</b>
          </button>
          <input ref={uploadRef} type="file" accept="image/*" hidden onChange={e => { if (e.target.files?.[0]) handleUploadImage(); e.target.value = ''; }} />
        </div>
      </Card>

      <Card title="Welcome">
        <div className="wma-form">
          <FieldRow label="Welcome message" htmlFor="br-wmsg">
            <input id="br-wmsg" className="ls-input" value={welcomeMsg} onChange={e => setWelcomeMsg(e.target.value)} />
          </FieldRow>
          <FieldRow label="Title" htmlFor="br-wtitle">
            <input id="br-wtitle" className="ls-input" value={welcomeTitle} onChange={e => setWelcomeTitle(e.target.value)} />
          </FieldRow>
          <FieldRow label="Content" htmlFor="br-wcontent">
            <textarea id="br-wcontent" className="ls-input" style={{ minHeight: 110 }} value={welcomeContent} onChange={e => setWelcomeContent(e.target.value)} />
          </FieldRow>
          <FieldRow label="Get started video" htmlFor="br-video">
            <input id="br-video" type="url" className="ls-input" value={videoUrl} onChange={e => setVideoUrl(e.target.value)} placeholder="https://" />
          </FieldRow>
          <SaveBtn onClick={() => toast.success('Onboarding saved')} />
        </div>
      </Card>
    </>
  );
}

// ─── Tab: Portal ──────────────────────────────────────────────────────────────

function PortalTab() {
  const [portalEnabled, setPortalEnabled] = useState(true);
  const [portalUrl, setPortalUrl] = useState('https://www.liquidspace.com/teltech');
  const [portalType, setPortalType] = useState('Marketplace');
  const [faqs, setFaqs] = useState<FaqRow[]>(FAQ_ROWS);
  const [bannerEnabled, setBannerEnabled] = useState(true);
  const [bannerTitle, setBannerTitle] = useState('Tel Tech + LiquidSpace');
  const [bannerSubtitle, setBannerSubtitle] = useState(
    'You can now book coworking space to support your work. Select to read the programme rules and guidelines.'
  );
  const [popupTitle, setPopupTitle] = useState('Tel Tech + LiquidSpace');
  const [popupContent, setPopupContent] = useState(
    'Welcome to LiquidSpace. Use it to book desks and meeting rooms in coworking spaces near home for your day-to-day work.\n\nBookings are restricted within 50 miles of most Tel Tech offices (except NYC, Los Angeles and Washington DC). If you are travelling to a city with a Tel Tech office, register at tel.tech/register to use it.\n\nTel Tech pays centrally, so you and your team are not charged. Please book responsibly: choose the right size of space for only the time you need. Everyone has a limit of $150 a day and $800 a month.\n\nMore about the coworking programme: tel.tech/coworkingspace'
  );
  const [forcePopup, setForcePopup] = useState(false);

  const [faqModal, setFaqModal] = useState<'none' | 'add' | 'edit'>('none');
  const [faqForm, setFaqForm] = useState({ id: '', subject: '', content: '', visible: true });
  const [faqTried, setFaqTried] = useState(false);

  const toggleVisible = (id: string) => setFaqs(rows => rows.map(r => r.id === id ? { ...r, visible: !r.visible } : r));

  const openAddFaq = () => { setFaqForm({ id: '', subject: '', content: '', visible: true }); setFaqTried(false); setFaqModal('add'); };
  const openEditFaq = (row: FaqRow) => { setFaqForm({ id: row.id, subject: row.subject, content: row.content, visible: row.visible }); setFaqTried(false); setFaqModal('edit'); };

  const subjectErr = !faqForm.subject.trim() ? 'Enter a question.' : '';
  const contentErr = !faqForm.content.trim() ? 'Enter an answer.' : '';

  const handleSaveFaq = () => {
    setFaqTried(true);
    if (subjectErr || contentErr) return;
    const subject = faqForm.subject.trim();
    const content = faqForm.content.trim();
    if (faqModal === 'add') {
      setFaqs(rows => [...rows, { id: String(Date.now()), type: 'Question and answer', subject, content, visible: faqForm.visible }]);
      toast.success('Question added');
    } else {
      setFaqs(rows => rows.map(r => r.id === faqForm.id ? { ...r, subject, content, visible: faqForm.visible } : r));
      toast.success('Question updated');
    }
    setFaqModal('none');
  };

  const handleDeleteFaq = async (row: FaqRow) => {
    const ok = await confirmAction({ title: 'Delete this question?', body: `“${row.subject}” will be removed from your member portal.`, confirmLabel: 'Delete question' });
    if (!ok) return;
    const index = faqs.findIndex(r => r.id === row.id);
    setFaqs(rows => rows.filter(r => r.id !== row.id));
    toast.success('Question deleted', { action: { label: 'Undo', onClick: () => setFaqs(rows => { const next = [...rows]; next.splice(index, 0, row); return next; }) } });
  };

  return (
    <>
      <Card title="Portal">
        <div className="wma-form">
          <Toggle label="Enable portal" checked={portalEnabled} onChange={setPortalEnabled} />
          <FieldRow label="URL" htmlFor="br-url">
            <input id="br-url" type="url" className="ls-input" value={portalUrl} onChange={e => setPortalUrl(e.target.value)} />
          </FieldRow>
          <FieldRow label="Type" htmlFor="br-type">
            <select id="br-type" className="ls-select" value={portalType} onChange={e => setPortalType(e.target.value)}>
              <option>Marketplace</option><option>Curated</option><option>Private</option>
            </select>
          </FieldRow>
          <SaveBtn onClick={() => toast.success('Portal saved')} />
        </div>
      </Card>

      <Card
        title="FAQ"
        sub="Questions and answers on your member portal."
        flush
        action={<button type="button" className="ls-btn ls-btn--primary" onClick={openAddFaq}><Plus aria-hidden="true" /> Add question</button>}
      >
        <div className="wma-scroll">
          <table className="ls-table wma-table">
            <thead>
              <tr><th>Question</th><th>Answer</th><th>Visible</th><th className="is-act"><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody>
              {faqs.map(row => (
                <tr key={row.id}>
                  <td className="is-trunc is-strong" title={row.subject}>
                    <button type="button" className="wma-linkcell" style={{ color: 'inherit', maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis' }} onClick={() => openEditFaq(row)}>{row.subject}</button>
                  </td>
                  <td className="is-trunc-lg is-muted" title={row.content}>{row.content.replace(/\n+/g, ' ')}</td>
                  <td>
                    <label className="ls-check" title={row.visible ? 'Shown on portal' : 'Hidden'}>
                      <input type="checkbox" checked={row.visible} onChange={() => toggleVisible(row.id)} aria-label={`Show “${row.subject}” on portal`} />
                      {row.visible ? <StatusBadge label="Shown" tone="green" /> : <StatusBadge label="Hidden" tone="slate" />}
                    </label>
                  </td>
                  <td className="is-act">
                    <RowMenu label={`Actions for “${row.subject}”`} items={[
                      { label: 'Edit', onSelect: () => openEditFaq(row) },
                      { label: 'Delete', danger: true, onSelect: () => handleDeleteFaq(row) },
                    ]} />
                  </td>
                </tr>
              ))}
              {faqs.length === 0 && <tr><td colSpan={4} className="is-empty">No questions yet. Add one to help members get started.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Banner">
        <div className="wma-form" style={{ maxWidth: 900 }}>
          <Toggle label="Enable banner" checked={bannerEnabled} onChange={setBannerEnabled} />
          <FieldRow label="Banner title" htmlFor="br-btitle">
            <input id="br-btitle" className="ls-input" value={bannerTitle} onChange={e => setBannerTitle(e.target.value)} />
          </FieldRow>
          <FieldRow label="Banner subtitle" htmlFor="br-bsub">
            <RichTextArea id="br-bsub" value={bannerSubtitle} onChange={setBannerSubtitle} minHeight={80} />
          </FieldRow>
          <FieldRow label="Pop-up title" htmlFor="br-ptitle">
            <input id="br-ptitle" className="ls-input" value={popupTitle} onChange={e => setPopupTitle(e.target.value)} />
          </FieldRow>
          <FieldRow label="Pop-up content" htmlFor="br-pcontent">
            <RichTextArea id="br-pcontent" value={popupContent} onChange={setPopupContent} minHeight={260} />
          </FieldRow>
          <Toggle label="Always show the pop-up" checked={forcePopup} onChange={setForcePopup} />
          <SaveBtn onClick={() => toast.success('Banner saved')} />
        </div>
      </Card>

      <Dialog open={faqModal !== 'none'} onOpenChange={open => { if (!open) setFaqModal('none'); }}>
        <DialogContent size="md" className="p-0 wma-dlg">
          <DialogHeader>
            <DialogTitle>{faqModal === 'add' ? 'Add question' : 'Edit question'}</DialogTitle>
            <DialogDescription>Shown on your member portal.</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <div className="wma-fields">
              <div className="wma-field">
                <label htmlFor="faq-subject">Question</label>
                <input
                  id="faq-subject" className="ls-input" autoFocus placeholder="For example, how do I cancel a reservation?"
                  value={faqForm.subject} onChange={e => setFaqForm(f => ({ ...f, subject: e.target.value }))}
                  aria-invalid={faqTried && !!subjectErr}
                />
                {faqTried && subjectErr && <p className="wma-error">{subjectErr}</p>}
              </div>
              <div className="wma-field">
                <label htmlFor="faq-content">Answer</label>
                <textarea
                  id="faq-content" className="ls-input" style={{ minHeight: 160 }} placeholder="The answer members see"
                  value={faqForm.content} onChange={e => setFaqForm(f => ({ ...f, content: e.target.value }))}
                  aria-invalid={faqTried && !!contentErr}
                />
                {faqTried && contentErr && <p className="wma-error">{contentErr}</p>}
              </div>
              <label className="ls-check" style={{ fontSize: 14 }}>
                <input type="checkbox" checked={faqForm.visible} onChange={e => setFaqForm(f => ({ ...f, visible: e.target.checked }))} />
                Show on portal
              </label>
            </div>
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild><button type="button" className="ls-btn ls-btn--secondary">Cancel</button></DialogClose>
            <button type="button" className="ls-btn ls-btn--primary" onClick={handleSaveFaq}>{faqModal === 'add' ? 'Add question' : 'Save changes'}</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ─── Tab: Email ───────────────────────────────────────────────────────────────

function EmailTab() {
  const [brandedEmail, setBrandedEmail] = useState(true);
  const [from, setFrom] = useState('LiquidSpace');
  const [programName, setProgramName] = useState('LiquidSpace for Tel Tech');
  const [inviteMsg, setInviteMsg] = useState(
    'Hi there,\n\nYou now have access to LiquidSpace and can book desks and meeting rooms in coworking spaces near you.\n\nLiquidSpace is connected to Tel Tech’s Okta, so access can take up to 48 hours after this email. If you still see “access denied” after 48 hours, contact coworkingspace@teltech.com.'
  );
  const [venueGroupId, setVenueGroupId] = useState('');
  const [customCss, setCustomCss] = useState('');

  return (
    <div className="wma-email">
      <Card title="Header image">
        <UploadCard />
      </Card>

      <Card title="Email">
        <Toggle label="Enable branded email" checked={brandedEmail} onChange={setBrandedEmail} />
        <FieldRow label="From" htmlFor="br-from">
          <input id="br-from" className="ls-input" value={from} onChange={e => setFrom(e.target.value)} />
        </FieldRow>
        <FieldRow label="Programme name" htmlFor="br-prog">
          <input id="br-prog" className="ls-input" value={programName} onChange={e => setProgramName(e.target.value)} />
        </FieldRow>
        <FieldRow label="Invite message" htmlFor="br-invite">
          <textarea id="br-invite" className="ls-input" style={{ minHeight: 170 }} value={inviteMsg} onChange={e => setInviteMsg(e.target.value)} />
        </FieldRow>
        <FieldRow label="Venue group ID" htmlFor="br-vg">
          <input id="br-vg" className="ls-input" value={venueGroupId} onChange={e => setVenueGroupId(e.target.value)} />
        </FieldRow>
        <FieldRow label="Custom CSS" htmlFor="br-css">
          <textarea id="br-css" className="ls-input is-mono" style={{ minHeight: 160 }} value={customCss} onChange={e => setCustomCss(e.target.value)} spellCheck={false} />
        </FieldRow>
        <SaveBtn onClick={() => toast.success('Email settings saved')} />
      </Card>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

const TABS: { id: TabId; label: string }[] = [
  { id: 'general',    label: 'General' },
  { id: 'onboarding', label: 'Onboarding' },
  { id: 'portal',     label: 'Portal' },
  { id: 'email',      label: 'Email' },
];

export function WorkplaceBranding({ onAIAssistantOpen, isAIDrawerOpen }: WorkplaceBrandingProps) {
  const [tab, setTab] = useState<TabId>('general');

  return (
    <div className="wma">
      <PageHeader
        variant="light"
        breadcrumb={["Workplace Manager"]} maxWidth={1080}
        icon={<Palette className="h-6 w-6" />}
        title="Branding"
        subtitle="Customise what members see across the web, portal and email."
        onAIAssistantOpen={onAIAssistantOpen}
        isAIDrawerOpen={isAIDrawerOpen}
        hideAIButton
      />
      <div className="wma-wrap is-narrow">
        <div className="ls-tabs wma-tabs is-page" role="tablist" aria-label="Branding sections">
          {TABS.map(t => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</button>
          ))}
        </div>

        {tab === 'general'    && <GeneralTab />}
        {tab === 'onboarding' && <OnboardingTab />}
        {tab === 'portal'     && <PortalTab />}
        {tab === 'email'      && <EmailTab />}
      </div>
    </div>
  );
}
