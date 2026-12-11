// Support chat: a button on every Marketplace page that opens a short chat with LiquidSpace support.
// The replies are demo state; nothing is sent anywhere.
import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { LifeBuoy, Send, X } from 'lucide-react';
import { useStore } from './store';

interface Msg { from: 'me' | 'support'; text: string }
const TOPICS = ['Change or cancel a booking', 'I cannot get in', 'Billing and receipts', 'Something else'];
const REPLY: Record<string, string> = {
  'Change or cancel a booking': 'You can change or cancel from Reservations, using the menu on the booking. It is free until 24 hours before. Want me to do it for you? Tell me which booking.',
  'I cannot get in': 'Sorry about that. Show your booking at reception, or tell me where you are and I will call the host now.',
  'Billing and receipts': 'Bookings are paid by Northwind Labs, so there is nothing to pay yourself. Receipts are in Reservations, under each past booking.',
};

export function SupportChat() {
  const { supportOpen: open, setSupportOpen: setOpen } = useStore();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const loc = useLocation();
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [msgs, open]);
  useEffect(() => { if (open) input.current?.focus(); }, [open]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [open]);
  const send = (t: string) => {
    const body = t.trim(); if (!body) return;
    setMsgs(m => [...m, { from: 'me', text: body }]); setText('');
    window.setTimeout(() => setMsgs(m => [...m, { from: 'support', text: REPLY[body] ?? 'Thanks. Someone from the support team will reply here, usually within 5 minutes on weekdays.' }]), 700);
  };
  if (loc.pathname.includes('/collections/') && loc.pathname.endsWith('/view') && !open) return null;

  return (
    <>
      {!open && (
        <button type="button" className={`mk-support__fab${loc.pathname.startsWith('/marketplace/team') ? ' is-raised' : ''}`} onClick={() => setOpen(true)} aria-label="Support chat">
          <LifeBuoy aria-hidden="true" /> <span>Support</span>
        </button>
      )}
      {open && (
        <section className="mk-support" role="dialog" aria-label="Support chat">
          <header className="mk-support__head">
            <div><b>LiquidSpace support</b><span className="ls-meta mk-block">Weekdays, 6 AM to 6 PM Pacific. Usually replies in 5 minutes.</span></div>
            <button type="button" className="ls-btn ls-btn--ghost ls-btn--icon ls-btn--sm" aria-label="Close support chat" onClick={() => setOpen(false)}><X /></button>
          </header>
          <div className="mk-support__list" ref={list} aria-live="polite">
            <p className="mk-support__msg is-support">Hi Alex. What can we help with?</p>
            {!msgs.length && (
              <div className="mk-support__topics">
                {TOPICS.map(t => <button key={t} type="button" className="ls-chip" onClick={() => send(t)}>{t}</button>)}
              </div>
            )}
            {msgs.map((m, i) => <p key={i} className={`mk-support__msg is-${m.from}`}>{m.text}</p>)}
          </div>
          <form className="mk-support__form" onSubmit={e => { e.preventDefault(); send(text); }}>
            <label htmlFor="support-text" className="mk-sr">Message</label>
            <textarea id="support-text" ref={input} className="ls-input" rows={2} value={text} placeholder="Write a message" onChange={e => setText(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(text); } }} />
            <button type="submit" className="ls-btn ls-btn--primary ls-btn--icon" aria-label="Send" disabled={!text.trim()}><Send /></button>
          </form>
        </section>
      )}
    </>
  );
}
