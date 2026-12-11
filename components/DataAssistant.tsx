import React, { useState, useRef, useEffect, useCallback } from 'react';
import { X, Sparkles, Send } from 'lucide-react';
import '../styles/wm-core-v5.css';

interface Message {
  role: 'assistant' | 'user';
  text: string;
}

const SUMMARY =
  'Adoption reached 84% across 6,840 enrolled employees — up 20% over the past 12 months. ' +
  'Total spend of $639K is led by Atlanta ($83K, 13%) and New York ($52K, 8%). ' +
  'Average cost per reservation is $174. Tuesday drives peak utilization at 9,100 bookings. ' +
  'Legal & Compliance leads activation at 100%; Finance & Risk lags at 67.1%.';

function getResponse(q: string): string {
  const t = q.toLowerCase();
  if (/market|city|atlanta|new york|columbia|spend/.test(t))
    return 'Atlanta leads at $83K total spend — 13% of the portfolio. New York follows at $52K (8%) and Columbia, MD at $31K (5%). These three markets account for 26% of total spend.';
  if (/adoption|growth|trend|increase/.test(t))
    return 'Adoption grew from 70% to 84% over 12 months — a +20% lift. Legal & Compliance is at 100% activation. Finance & Risk is the laggard at 67.1% with a −3.2% trend.';
  if (/team|bu funded|enterprise|group/.test(t))
    return 'Tel Tech Enterprise drives the bulk of activity at 99.2% adoption across 4,820 members. Among functional teams, Legal & Compliance is fully activated; Finance & Risk is at 67.1% and declining.';
  if (/cost|price|average|per reservation|\$174/.test(t))
    return 'The average cost per reservation is $174 across 3,667 total bookings. Atlanta and New York pull the average up — both markets have above-average per-booking spend.';
  if (/engagement|active|monthly|mau/.test(t))
    return 'Monthly active users are at 5,198 — 76% of enrolled employees. Engagement has grown 8.3% month-over-month. Tuesday is the peak booking day; Friday is the lightest.';
  if (/day|week|tuesday|monday|friday|pattern/.test(t))
    return 'Tuesday is the busiest day at 9,100 bookings (+15.7% trend). Friday is lowest at 6,100 (−8.9%). Midweek (Tue–Thu) accounts for roughly 60% of weekly reservations.';
  if (/space|type|meeting|office|desk|focus/.test(t))
    return 'Meeting Rooms are the most booked at 38% of reservations, followed by Private Offices at 28%, Hot Desks at 18%, Focus Rooms at 12%, and Conference Rooms at 5%.';
  if (/review|rating|sentiment|satisfaction/.test(t))
    return 'Average rating is 4.5 out of 5 across all bookings. Sentiment skews strongly positive — the majority of reviews reflect satisfaction with location and workspace quality.';
  return 'I can answer questions about adoption rates, market spend, booking patterns, space types, team performance, or engagement trends. What specifically would you like to explore?';
}

interface DataAssistantProps {
  defaultOpen?: boolean;
}

const PROMPTS = [
  'Which market has the highest spend?',
  'Which team has the lowest adoption?',
  'What is the peak booking day?',
];

/** Floating "Ask about this data" panel (v5.2): Deep Sea launcher, non-modal panel, Escape closes and
 *  returns focus to the launcher. The header drags the panel on desktop. */
export function DataAssistant({ defaultOpen = false }: DataAssistantProps) {
  const [expanded, setExpanded] = useState(defaultOpen);
  const [messages, setMessages] = useState<Message[]>([{ role: 'assistant', text: SUMMARY }]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  const dragging = useRef(false);
  const dragOffset = useRef({ x: 0, y: 0 });
  const cardRef = useRef<HTMLDivElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);

  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, loading]);

  // Focus the question field on open; give focus back to the launcher on close.
  useEffect(() => {
    if (expanded) inputRef.current?.focus();
    else if (returnFocus.current) { launcherRef.current?.focus(); returnFocus.current = false; }
  }, [expanded]);

  const close = useCallback(() => { returnFocus.current = true; setExpanded(false); setPos(null); }, []);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented) close(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [expanded, close]);

  const onHeaderMouseDown = useCallback((e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect || window.innerWidth <= 600) return;
    e.preventDefault();
    dragging.current = true;
    dragOffset.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }, []);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!dragging.current) return;
      setPos({ x: e.clientX - dragOffset.current.x, y: e.clientY - dragOffset.current.y });
    };
    const onUp = () => { dragging.current = false; };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
  }, []);

  const send = (preset?: string) => {
    const text = (preset ?? input).trim();
    if (!text || loading) return;
    setMessages(m => [...m, { role: 'user', text }]);
    setInput('');
    setLoading(true);
    setTimeout(() => {
      setMessages(m => [...m, { role: 'assistant', text: getResponse(text) }]);
      setLoading(false);
    }, 650);
  };

  if (!expanded) {
    return (
      <button ref={launcherRef} type="button" className="wmc-da-launch" aria-haspopup="dialog" onClick={() => setExpanded(true)}>
        <Sparkles aria-hidden />
        Ask about this data
      </button>
    );
  }

  const posStyle: React.CSSProperties | undefined = pos ? { left: pos.x, top: pos.y, right: 'auto', bottom: 'auto' } : undefined;

  return (
    <div ref={cardRef} className="wmc-da" role="dialog" aria-modal="false" aria-labelledby="wmc-da-title" style={posStyle}>
      <div className="wmc-da__head" onMouseDown={onHeaderMouseDown} style={{ cursor: 'grab' }}>
        <div>
          <h2 id="wmc-da-title" className="wmc-da__title">Ask about this data</h2>
          <p className="wmc-da__sub">Answers come from the figures on this dashboard</p>
        </div>
        <button type="button" className="wmc-da__x" aria-label="Close" onClick={close}><X aria-hidden /></button>
      </div>

      <div ref={logRef} className="wmc-da__log" aria-live="polite">
        {messages.map((m, i) => (
          <div key={i} className={`wmc-da__msg ${m.role === 'user' ? 'is-user' : 'is-bot'}`}>{m.text}</div>
        ))}
        {loading && <div className="wmc-da__msg is-bot" style={{ color: 'var(--ls-text-muted)' }}>Thinking…</div>}
        {messages.length === 1 && (
          <div className="wmc-da__chips" aria-label="Suggested questions">
            {PROMPTS.map(p => <button key={p} type="button" className="wmc-da__chip" onClick={() => send(p)}>{p}</button>)}
          </div>
        )}
      </div>

      <form className="wmc-da__foot" onSubmit={e => { e.preventDefault(); send(); }}>
        <input ref={inputRef} className="ls-input" value={input} onChange={e => setInput(e.target.value)} placeholder="Ask a question" aria-label="Ask a question" />
        <button type="submit" className="ls-btn ls-btn--primary" disabled={!input.trim() || loading} aria-label="Send" style={{ height: 36, width: 40, padding: 0, flex: 'none', justifyContent: 'center' }}>
          <Send size={16} aria-hidden />
        </button>
      </form>
    </div>
  );
}
