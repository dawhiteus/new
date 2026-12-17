// Help: a large search first, your booking rules as tiles, short answers, then one row to reach a person.
import React, { useState } from 'react';
import { Mail, MessageSquare, Phone, Search } from 'lucide-react';
import { Disclosure, useToast } from '../../marketplace/ui';
import { COMPANY, money } from '../../marketplace/data';
import { useStore } from '../../marketplace/store';

const FAQ: [string, string][] = [
  ['Where can I book?', 'Anywhere on LiquidSpace. Spaces Northwind Labs prefers show first, and PRO venues are checked for quality and service.'],
  ['Who pays?', `${COMPANY.name} pays for bookings within your budget. You never enter a card for work bookings.`],
  ['What happens if I go over budget?', `You can still book. Anything over ${money(COMPANY.budget)} in a month goes to ${COMPANY.approver} for approval first.`],
  ['What is the difference between Book and Request to book?', 'Book confirms straight away. Request to book asks the host, who replies within one business day. Nothing is charged until they confirm.'],
  ['How do I cancel?', 'Open Reservations, use the menu on the booking and choose Cancel booking. Cancelling more than 24 hours before the start is free.'],
  ['Can my team see my bookings?', 'Only if you choose. Each booking has a switch for showing it to your team, and you can hide yourself from Team in Settings.'],
  ['How do I get in on the day?', 'Show your booking at reception. Some venues send a door code by text in the morning.'],
];

export default function HelpPage() {
  const { left, budget, setSupportOpen } = useStore();
  const toast = useToast();
  const [q, setQ] = useState('');
  const shown = FAQ.filter(([a, b]) => (a + b).toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <div className="mk-page mk-help">
      <header className="mk-helphead">
        <h1 className="ls-page-title">How can we help?</h1>
        <p className="mk-pagehead__sub">How booking works at {COMPANY.name}, and how to reach us.</p>
        <div className="mk-inputicon mk-helpsearch">
          <Search aria-hidden="true" />
          <input className="ls-input" aria-label="Search help" placeholder="Search help, for example cancel or budget" value={q} onChange={e => setQ(e.target.value)} />
        </div>
      </header>

      <section aria-labelledby="rules-h">
        <h2 className="mk-h2" id="rules-h">Your booking rules</h2>
        <ul className="mk-ruletiles">
          <li><span>Monthly budget</span><b>{money(budget)}</b></li>
          <li><span>Left in December</span><b>{money(left)}</b></li>
          <li><span>Over budget</span><b>Approval by {COMPANY.approver}</b></li>
          <li><span>Monthly spaces</span><b>Always need approval</b></li>
          <li><span>Free cancellation</span><b>Up to 24 hours before</b></li>
        </ul>
      </section>

      <section aria-labelledby="faq-h" className="mk-helpfaq">
        <h2 className="mk-h2" id="faq-h">Common questions</h2>
        {shown.length === 0 ? <p className="ls-small" style={{ padding: '16px 0' }}>No answers match. Try other words, or message support.</p>
          : shown.map(([a, b], i) => <Disclosure key={a} summary={a} defaultOpen={i === 0 && !q}><p>{b}</p></Disclosure>)}
      </section>

      <section className="mk-helpcontact" aria-labelledby="talk-h">
        <div>
          <h2 className="mk-h2" id="talk-h">Talk to a person</h2>
          <p className="ls-meta">Weekdays, 6 AM to 6 PM Pacific.</p>
        </div>
        <div className="mk-contact">
          <button type="button" className="ls-btn ls-btn--primary" onClick={() => setSupportOpen(true)}><MessageSquare /> Get help now</button>
          <button type="button" className="ls-btn ls-btn--secondary" onClick={() => toast({ tone: 'info', text: 'support@liquidspace.example' })}><Mail /> Email</button>
          <button type="button" className="ls-btn ls-btn--secondary" onClick={() => toast({ tone: 'info', text: '1 800 555 0199' })}><Phone /> Call</button>
        </div>
      </section>
    </div>
  );
}
