// Book it now: a split modal, the same pattern as self-serve sign-up. A Deep Sea rail on the
// left holds the space, the running total, the budget and the steps; the form is on the right.
// Steps match the live product: Details, Payment, Share workspace, then a confirmation.
// Opened from a listing, the listing panel closes first (never a modal over a sheet) and
// "Space details" goes back to it.
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, ArrowRight, Building2, CalendarPlus, Check, CheckCircle2, Info, MapPin, ShieldCheck, Star } from 'lucide-react';
import { bookedOn } from './availability';
import { Avatar, Dialog, Disclosure, Photo, Stepper, ratingText, useToast } from './ui';
import { COMPANY, DATES, MEMBER, PEOPLE, bookingCost, dateLabel, hourLabel, money, priceLabel, rangeLabel, spaceById, venueOf, type Booking } from './data';
import { useStore } from './store';

const AMENITIES = [
  { id: 'coffee', label: 'Coffee and tea service', price: 6, per: 'person' as const },
  { id: 'lunch', label: 'Lunch delivered', price: 18, per: 'person' as const },
  { id: 'parking', label: 'Parking space', price: 20, per: 'booking' as const },
  { id: 'av', label: 'AV support on arrival', price: 40, per: 'booking' as const },
];
const STEPS = ['Details', 'Payment', 'Share workspace'];
const addWeeks = (iso: string, n: number) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + 7 * n); return d.toISOString().slice(0, 10); };
const short = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

export function Checkout() {
  const { checkout, closeCheckout, backToListing, search, left, budget, spent, addBooking } = useStore();
  const toast = useToast();
  const navigate = useNavigate();
  const space = checkout ? spaceById(checkout.spaceId) : undefined;

  const [step, setStep] = useState(1);
  const [date, setDate] = useState(search.date);
  const [from, setFrom] = useState(9);
  const [to, setTo] = useState(17);
  const [people, setPeople] = useState(1);
  const [repeat, setRepeat] = useState(false);
  const [weeks, setWeeks] = useState(4);
  const [visible, setVisible] = useState(true);
  const [organizer, setOrganizer] = useState('me');
  const [editOrg, setEditOrg] = useState(false);
  const [note, setNote] = useState('');
  const [extras, setExtras] = useState<string[]>([]);
  const [costCentre, setCostCentre] = useState('Product design');
  const [invite, setInvite] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [done, setDone] = useState<Booking | null>(null);

  // Reset each time it opens.
  useEffect(() => {
    if (!checkout || !space) return;
    const p = checkout.preset;
    const f = Math.max(space.openFrom, p.from ?? search.from);
    const t = Math.min(space.openTo, p.to ?? search.to);
    setStep(1); setDate(p.date ?? search.date);
    if (space.unit === 'hour') {
      // Start on the asked-for time, or the first free hour after it, and stop before the next booking.
      const booked = bookedOn(space, p.date ?? search.date);
      let a = f; while (a < space.openTo - 1 && booked.includes(a)) a++;
      let b = a + 1; while (b < Math.max(a + 1, t) && !booked.includes(b)) b++;
      setFrom(a); setTo(b);
    } else { setFrom(space.openFrom); setTo(space.openTo); }
    setPeople(Math.min(space.capacity, p.people ?? search.people));
    setRepeat(false); setWeeks(4); setVisible(true); setOrganizer('me'); setEditOrg(false);
    setNote(''); setExtras([]); setCostCentre('Product design'); setInvite([]); setMessage(''); setDone(null);
  }, [checkout]);

  const hours = useMemo(() => space ? Array.from({ length: space.openTo - space.openFrom + 1 }, (_, i) => space.openFrom + i) : [], [space]);
  if (!space) return <Dialog open={false} onClose={closeCheckout} title="">{null}</Dialog>;

  const venue = venueOf(space);
  const monthly = space.unit === 'month';
  const times = repeat && !monthly ? weeks : 1;
  const base = bookingCost(space, from, to);
  const extrasCost = AMENITIES.filter(a => extras.includes(a.id)).reduce((n, a) => n + a.price * (a.per === 'person' ? people : 1), 0);
  const total = (base + extrasCost) * times;
  const clash = space.unit === 'hour' && bookedOn(space, date).some(h => h >= from && h < to);
  const overBudget = !monthly && total > left;
  const needsApproval = overBudget || monthly;
  const isRequest = !space.instant;
  const fill = Math.min(100, ((spent + (monthly ? 0 : total)) / budget) * 100);
  const orgPerson = PEOPLE.find(x => x.id === organizer);
  const org = orgPerson
    ? { name: orgPerson.name, initials: orgPerson.initials, email: orgPerson.name.toLowerCase().replace(' ', '.') + '@northwindlabs.example' }
    : { name: `${MEMBER.first} ${MEMBER.last}`, initials: MEMBER.initials, email: MEMBER.email };
  const when = `${dateLabel(date)}${space.unit === 'hour' ? `, ${rangeLabel(from, to)}` : ', all day'}`;
  const lastDate = addWeeks(date, times - 1);
  const primaryLabel = monthly ? 'Send request' : overBudget ? 'Send for approval' : isRequest ? 'Request to book' : `Book for ${money(total)}`;

  const submit = () => {
    const b: Booking = {
      id: 'b-' + Math.floor(Math.random() * 900 + 400), spaceId: space.id, date, dateLabel: dateLabel(date),
      from, to, people, total, status: needsApproval || isRequest ? 'Requested' : 'Confirmed', visible, note,
    };
    addBooking(b);
    setDone(b);
    if (invite.length) toast({ tone: 'success', text: `Invite sent to ${invite.length} ${invite.length === 1 ? 'colleague' : 'colleagues'}` });
  };

  // The rail: what you are booking, what it costs, and where you are.
  const rail = (
    <div className="mk-rail">
      <p className="mk-rail__eyebrow">{done ? (done.status === 'Confirmed' ? 'Booked' : 'Requested') : isRequest || monthly ? 'Request to book' : 'Instant book'}</p>
      <Photo src={space.photos[0]} className="mk-rail__img" label={`${space.name} at ${venue.name}`} />
      <div>
        <p className="mk-rail__venue">{venue.name}</p>
        <p className="mk-rail__type">{space.type === 'desk' ? 'Hot desk, coworking' : space.name} · {priceLabel(space)}</p>
        <p className="mk-rail__meta"><MapPin aria-hidden="true" /> {venue.hood} · <Star aria-hidden="true" /> {ratingText(space.rating)}</p>
      </div>
      <div className="mk-rail__sum">
        <p className="mk-rail__total">{money(total)}</p>
        <p className="mk-rail__when">{when}{times > 1 ? `, weekly until ${short(lastDate)}` : ''}</p>
        {!monthly && (
          <div className="mk-rail__budget">
            <div className="mk-rail__bar" aria-hidden="true"><i style={{ width: `${fill}%` }} className={overBudget ? 'is-over' : ''} /></div>
            <span>{overBudget ? `${money(total - left)} over your December budget` : `${money(Math.max(0, left - total))} of ${money(budget)} left after this`}</span>
          </div>
        )}
      </div>
      <ul className="mk-rail__ticks">
        <li><Check aria-hidden="true" /> Paid by {COMPANY.name}</li>
        <li><Check aria-hidden="true" /> Free cancellation until 24 hours before</li>
      </ul>
      <ol className="mk-rail__steps" aria-label="Booking steps">
        {STEPS.map((label, i) => {
          const n = i + 1; const state = done || n < step ? 'is-done' : n === step ? 'is-current' : '';
          return (
            <li key={label} className={state} aria-current={!done && n === step ? 'step' : undefined}>
              <button type="button" disabled={!!done || n > step} onClick={() => setStep(n)}>
                <span className="mk-rail__num">{done || n < step ? <Check /> : n}</span>{label}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );

  if (done) {
    const confirmed = done.status === 'Confirmed';
    return (
      <Dialog open onClose={closeCheckout} size="lg" className="mk-bk-modal" rail={rail}
        title={confirmed ? 'You are booked' : 'Request sent'}
        sub={confirmed ? `A confirmation is on its way to ${org.email}.` : monthly ? `${COMPANY.approver} approves monthly spaces. You will hear back within one business day.` : overBudget ? `This is over your budget, so it has gone to ${COMPANY.approver} for approval.` : `${venue.host.name} confirms requests within one business day.`}
        foot={<>
          <button type="button" className="ls-btn ls-btn--secondary" onClick={() => { closeCheckout(); navigate('/marketplace/reservations'); }}>View reservations</button>
          <button type="button" className="ls-btn ls-btn--primary" data-autofocus onClick={closeCheckout}>Done</button>
        </>}>
        <div className="mk-bk">
          <div className="mk-confirm__icon"><CheckCircle2 /></div>
          <dl className="ls-kv mk-kv-left">
            <dt>Where</dt><dd>{venue.address}</dd>
            <dt>When</dt><dd>{when}{times > 1 ? `, weekly until ${short(lastDate)}` : ''}</dd>
            <dt>Organizer</dt><dd>{org.name}</dd>
            <dt>People</dt><dd>{people}</dd>
            {invite.length > 0 && (<><dt>Invited</dt><dd>{invite.map(id => PEOPLE.find(p => p.id === id)!.name.split(' ')[0]).join(', ')}</dd></>)}
            <dt>Total</dt><dd>{money(total)}{total > 0 ? ` · paid by ${COMPANY.name}` : ''}</dd>
          </dl>
          <button type="button" className="ls-btn ls-btn--secondary ls-btn--sm" style={{ justifySelf: 'start' }} onClick={() => toast({ tone: 'success', text: 'Added to your calendar', small: when })}>
            <CalendarPlus /> Add to calendar
          </button>
        </div>
      </Dialog>
    );
  }

  const TITLES = ['Reservation details', 'Payment', 'Share workspace'];
  const SUBS = [
    'Pick the time and anything extra you need.',
    `${COMPANY.name} pays for this. You don't need a card.`,
    'Invite colleagues to work here with you. Optional.',
  ];

  return (
    <Dialog open={!!checkout} onClose={closeCheckout} size="lg" className="mk-bk-modal" rail={rail}
      title={TITLES[step - 1]} sub={SUBS[step - 1]}
      aside={step === 1 && checkout?.fromListing
        ? <button type="button" className="ls-btn ls-btn--ghost ls-btn--sm" onClick={backToListing}><ArrowLeft /> Space details</button>
        : <span className="mk-bk__aside"><ShieldCheck aria-hidden="true" /> Flexible 24 hour cancellation</span>}
      foot={<>
        {step > 1 && <button type="button" className="ls-btn ls-btn--secondary" onClick={() => setStep(s => s - 1)}>Back</button>}
        {step < 3
          ? <button type="button" className="ls-btn ls-btn--primary" disabled={clash} onClick={() => setStep(s => s + 1)}>Continue <ArrowRight /></button>
          : <button type="button" className="ls-btn ls-btn--primary" disabled={clash} onClick={submit}>{primaryLabel}</button>}
      </>}>
      <div className="mk-bk">
        {step === 1 && (<>
          <div className="mk-bk__time">
            <div className="ls-field">
              <label htmlFor="co-date">{monthly ? 'Start date' : 'Date'}</label>
              <select id="co-date" className="ls-select" value={date} onChange={(e) => setDate(e.target.value)} data-autofocus>
                {DATES.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
              </select>
            </div>
            {space.unit === 'hour' ? (<>
              <div className="ls-field">
                <label htmlFor="co-from">Start</label>
                <select id="co-from" className="ls-select" value={from} onChange={(e) => { const f = +e.target.value; setFrom(f); if (to <= f) setTo(f + 1); }}>
                  {hours.slice(0, -1).map(h => <option key={h} value={h}>{hourLabel(h)}</option>)}
                </select>
              </div>
              <div className="ls-field">
                <label htmlFor="co-to">End</label>
                <select id="co-to" className="ls-select" value={to} onChange={(e) => setTo(+e.target.value)}>
                  {hours.filter(h => h > from).map(h => <option key={h} value={h}>{hourLabel(h)}</option>)}
                </select>
              </div>
            </>) : (
              <div className="ls-field mk-bk__span2">
                <label>{monthly ? 'Term' : 'Hours'}</label>
                <p className="mk-static">{monthly ? 'Month to month, 30 days notice' : `All day, ${rangeLabel(space.openFrom, space.openTo)}`}</p>
              </div>
            )}
          </div>
          {clash && <div className="ls-inline-alert" role="alert"><AlertTriangle /> Part of this time is already booked. Pick another start or end time.</div>}

          <div className="mk-bk__checks">
            {!monthly && <label className="ls-check"><input type="checkbox" checked={repeat} onChange={e => setRepeat(e.target.checked)} /> Repeat this booking</label>}
            <label className="ls-check"><input type="checkbox" checked={visible} onChange={e => setVisible(e.target.checked)} /> Visible to coworkers</label>
          </div>
          {repeat && !monthly && (
            <div className="mk-bk__repeat">
              <span>Every {new Date(date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long' })} for</span>
              <select className="ls-select" aria-label="Number of weeks" value={weeks} onChange={e => setWeeks(+e.target.value)}>
                {[2, 3, 4, 6, 8].map(n => <option key={n} value={n}>{n} weeks</option>)}
              </select>
              <span className="ls-meta">{short(date)} to {short(lastDate)}</span>
            </div>
          )}

          <div className="mk-bk__orgrow">
            <div className="ls-field">
              <label id="co-org">Organizer</label>
              {editOrg ? (
                <select className="ls-select" aria-labelledby="co-org" value={organizer} autoFocus onChange={e => { setOrganizer(e.target.value); setEditOrg(false); }} onBlur={() => setEditOrg(false)}>
                  <option value="me">{MEMBER.first} {MEMBER.last} (you)</option>
                  {PEOPLE.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              ) : (
                <div className="mk-bk__org">
                  <Avatar initials={org.initials} />
                  <span><b>{org.name}</b><small>{org.email}</small></span>
                  <button type="button" className="ls-btn ls-btn--ghost ls-btn--sm" onClick={() => setEditOrg(true)}>Edit</button>
                </div>
              )}
            </div>
            <div className="ls-field">
              <label id="co-people">People</label>
              <Stepper value={people} max={space.capacity} onChange={setPeople} label="People" />
            </div>
          </div>

          <div className="ls-field">
            <label htmlFor="co-note">Notes <span className="mk-opt">Optional</span></label>
            <textarea id="co-note" className="ls-input" placeholder="For the host, for example, we need a screen with HDMI" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>

          <Disclosure summary={`Optional amenities${extras.length ? ` (${extras.length})` : ''}`}>
            <div className="mk-bk__extras">
              {AMENITIES.map(a => (
                <label key={a.id} className="ls-check">
                  <input type="checkbox" checked={extras.includes(a.id)} onChange={e => setExtras(x => e.target.checked ? [...x, a.id] : x.filter(i => i !== a.id))} />
                  <span>{a.label}</span>
                  <span className="ls-meta">{money(a.price)}{a.per === 'person' ? ' a person' : ''}</span>
                </label>
              ))}
            </div>
          </Disclosure>
        </>)}

        {step === 2 && (<>
          <div className="mk-bk__payer">
            <span className="ls-icon-tile"><Building2 /></span>
            <div><b>{COMPANY.name} company billing</b><p className="ls-meta">Charged to the company account. No expense report.</p></div>
            <span className="ls-badge ls-badge--success ls-badge--dot">Active</span>
          </div>
          <div className="mk-co__price">
            <dl className="ls-kv">
              <dt>{space.unit === 'hour' ? `${money(space.price)} × ${Math.max(1, to - from)} hours` : monthly ? 'First month' : 'Day pass'}</dt><dd>{money(base)}</dd>
              {AMENITIES.filter(a => extras.includes(a.id)).map(a => (
                <React.Fragment key={a.id}><dt>{a.label}{a.per === 'person' ? ` × ${people}` : ''}</dt><dd>{money(a.price * (a.per === 'person' ? people : 1))}</dd></React.Fragment>
              ))}
              {times > 1 && (<><dt>Weekly, {times} bookings</dt><dd>× {times}</dd></>)}
              <dt>Service fee</dt><dd>Included</dd>
              <dt className="mk-total">Total</dt><dd className="mk-total">{money(total)}</dd>
            </dl>
          </div>
          <div className="ls-field">
            <label htmlFor="co-cc">Cost centre</label>
            <select id="co-cc" className="ls-select" value={costCentre} onChange={e => setCostCentre(e.target.value)} data-autofocus>
              {['Product design', 'Engineering', 'Sales', 'Team events'].map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          {needsApproval ? (
            <div className="ls-alert ls-alert--warning">
              <AlertTriangle />
              <div><strong>{monthly ? 'Monthly spaces need approval' : 'Over your monthly budget'}</strong><br />
                {monthly ? `${COMPANY.approver} approves monthly spaces. Nothing is charged until it is approved.` : `This goes to ${COMPANY.approver} for approval before it is booked.`}</div>
            </div>
          ) : isRequest ? (
            <div className="ls-alert ls-alert--info"><Info /><div>{venue.host.name} confirms requests within one business day. Nothing is charged until then.</div></div>
          ) : null}
        </>)}

        {step === 3 && (<>
          <ul className="mk-bk__people">
            {PEOPLE.map(p => {
              const on = invite.includes(p.id);
              return (
                <li key={p.id}>
                  <label className={`mk-bk__person${on ? ' is-on' : ''}`}>
                    <Avatar initials={p.initials} />
                    <span><b>{p.name}</b><small>{p.team}</small></span>
                    <input type="checkbox" checked={on} onChange={e => setInvite(x => e.target.checked ? [...x, p.id] : x.filter(i => i !== p.id))} aria-label={`Invite ${p.name}`} />
                  </label>
                </li>
              );
            })}
          </ul>
          {invite.length > 0 && (
            <div className="ls-field">
              <label htmlFor="co-msg">Message <span className="mk-opt">Optional</span></label>
              <textarea id="co-msg" className="ls-input" placeholder={`Working from ${venue.name} on ${dateLabel(date)}. Join me?`} value={message} onChange={e => setMessage(e.target.value)} />
            </div>
          )}
        </>)}
      </div>
    </Dialog>
  );
}
