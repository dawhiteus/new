import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, Check, Clock, Copy, Download, Info, Plus, RotateCcw, Send } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogBody, DialogFooter, DialogClose } from './ui/dialog';
import { toast } from './ui/toast';
import { confirmAction } from './ui/confirm';
import { Badge } from './wm/ds';
import { ActivityFilter } from './WorkplaceSearches';
import '../styles/wm-activity-v5.css';

type Screen = 1 | 2 | 3 | 4;

const DRAFT_TEXT = "Hi Marcus, your team's LiquidSpace programme has been live for a few months, but few people are using it yet. Activating your account is the first step: it shows your team's budget and bookings, and takes 2 minutes: [activate link]. Happy to walk you through it. David";

// ─── Small parts ──────────────────────────────────────────────────────────────

function AiMessage({ time, children, chips }: { time: string; children: React.ReactNode; chips?: { label: string; onClick: () => void }[] }) {
  return (
    <div>
      <div className="lai-msg__who"><span className="lai-av" aria-hidden="true">AI</span>Co-Pilot<time>{time}</time></div>
      <p className="lai-msg__text">{children}</p>
      {chips && chips.length > 0 && (
        <div className="lai-chips">
          {chips.map(c => <button key={c.label} type="button" className="lai-chip" onClick={c.onClick}>{c.label}</button>)}
        </div>
      )}
    </div>
  );
}

const UserMessage = ({ children }: { children: React.ReactNode }) => <div className="lai-user">{children}</div>;

function CanvasCard({ title, sub, badge, delay = 0, flush, children }: { title: string; sub: string; badge: React.ReactNode; delay?: number; flush?: boolean; children: React.ReactNode }) {
  return (
    <section className="lai-card lai-in" style={{ animationDelay: `${delay}ms` }}>
      <div className="lai-card__head">
        <div>
          <h3 className="lai-card__title">{title}</h3>
          <p className="lai-card__sub">{sub}</p>
        </div>
        {badge}
      </div>
      <div className={`lai-card__body${flush ? ' is-flush' : ''}`}>{children}</div>
    </section>
  );
}

type Delta = 'up' | 'down' | 'flat';
function Stats({ items, three }: { items: { label: string; value: string; delta: string; tone: Delta; bad?: boolean }[]; three?: boolean }) {
  return (
    <div className={`lai-stats${three ? ' is-3' : ''}`}>
      {items.map(m => (
        <div key={m.label} className="lai-stat">
          <div className="lai-stat__label">{m.label}</div>
          <div className={`lai-stat__value${m.bad ? ' is-down' : ''}`}>{m.value}</div>
          <div className={`lai-stat__delta${m.tone === 'up' ? ' is-up' : m.tone === 'down' ? ' is-down' : ''}`}>{m.delta}</div>
        </div>
      ))}
    </div>
  );
}

const ACCOUNTS = ['Tel Tech, all teams', 'Tel Tech General', 'Tel Tech LS Management', 'San Ramon'];
const MARKETS = ['All markets', 'Denver', 'Chicago', 'New York'];
const MONTHS = ['January 2026', 'December 2025', 'November 2025'];
const CANVAS_TABS = ['Overview', 'By team', 'Spend', 'Engagement'];

// ─── Page ─────────────────────────────────────────────────────────────────────

export function LiquidAI() {
  const navigate = useNavigate();
  const [currentScreen, setCurrentScreen] = useState<Screen>(1);
  const [showDraftModal, setShowDraftModal] = useState(false);
  const [showDenverTooltip, setShowDenverTooltip] = useState(false);
  const [showCostTooltip, setShowCostTooltip] = useState(false);
  const [account, setAccount] = useState(ACCOUNTS[0]);
  const [market, setMarket] = useState(MARKETS[0]);
  const [month, setMonth] = useState(MONTHS[0]);
  const [canvasTab, setCanvasTab] = useState(CANVAS_TABS[0]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [currentScreen]);

  const handleCopyDraft = () => {
    navigator.clipboard?.writeText(DRAFT_TEXT);
    toast.success('Draft copied');
    setShowDraftModal(false);
  };

  const clearConversation = async () => {
    if (currentScreen > 1) {
      const ok = await confirmAction({ title: 'Clear this conversation?', body: 'The answers and the canvas reset. Saved sessions are not affected.', confirmLabel: 'Clear conversation' });
      if (!ok) return;
    }
    setCurrentScreen(1);
  };

  const steps = [
    { id: 1, text: 'Team activity overview', time: currentScreen >= 2 ? '8:37 AM' : '', status: currentScreen >= 2 ? 'done' : 'pending' },
    { id: 2, text: 'Low-engagement teams found', time: currentScreen >= 3 ? '8:38 AM' : '', status: currentScreen >= 3 ? 'done' : currentScreen === 2 ? 'active' : 'pending' },
    { id: 3, text: 'Spend against budget', time: currentScreen >= 4 ? '8:39 AM' : '', status: currentScreen >= 4 ? 'done' : currentScreen === 3 ? 'active' : 'pending' },
    { id: 4, text: 'Next question', time: '', status: 'pending' },
  ];

  return (
    <div className="lai">
      {/* Top bar */}
      <div className="lai-top">
        <button type="button" className="ls-btn ls-btn--ghost" style={{ height: 32, padding: '0 8px', fontSize: 13 }} onClick={() => navigate('/workplace/dashboard')}>
          <ArrowLeft aria-hidden="true" /> Dashboard
        </button>
        <h1 className="lai-top__title">Portfolio intelligence</h1>
        <span className="lai-pill"><i aria-hidden="true" />Co-Pilot</span>
        <div className="lai-top__actions">
          <button type="button" className="ls-btn ls-btn--secondary" onClick={() => { setCurrentScreen(1); toast.info('New session started'); }}>
            <Plus aria-hidden="true" /> New session
          </button>
          <button type="button" className="ls-btn ls-btn--secondary" onClick={() => toast.success('Exporting session')}>
            <Download aria-hidden="true" /> Export
          </button>
        </div>
      </div>

      {/* Context */}
      <div className="lai-ctx">
        <span className="lai-ctx__label">Context</span>
        <ActivityFilter label="Account" value={account} options={ACCOUNTS} onChange={setAccount} />
        <ActivityFilter label="Market" value={market} options={MARKETS} onChange={setMarket} />
        <ActivityFilter label="Month" value={month} options={MONTHS} onChange={setMonth} />
        <span className="lai-ctx__asof">Data as of Feb 26, 2026, 8:36 AM</span>
      </div>

      <div className="lai-cols">
        {/* Left: conversation */}
        <section className="lai-col lai-chat" aria-label="Conversation">
          <div className="lai-col__head">
            <h2 className="lai-col__title">Conversation</h2>
            <div style={{ display: 'flex', gap: 2 }}>
              <button type="button" className="wma-iconbtn" aria-label="Session history" title="Session history" onClick={() => toast.info('Session history opens in product.')}><Clock aria-hidden="true" /></button>
              <button type="button" className="wma-iconbtn" aria-label="Clear conversation" title="Clear conversation" onClick={clearConversation}><RotateCcw aria-hidden="true" /></button>
            </div>
          </div>

          <div className="lai-col__body" aria-live="polite">
            <div className="lai-msgs">
              <AiMessage time="8:36 AM" chips={currentScreen === 1 ? ['Team activity summary', 'Spend against budget', 'Flex hotspots'].map(label => ({ label, onClick: () => setCurrentScreen(2) })) : undefined}>
                Good morning, David. I'm connected to your Tel Tech portfolio: 2,468 members across all teams. What would you like to explore today?
              </AiMessage>

              {currentScreen >= 2 && (
                <>
                  <UserMessage>Summarise activity across all teams for last month</UserMessage>
                  <AiMessage time="8:37 AM" chips={currentScreen === 2 ? [
                    { label: 'Low-engagement teams', onClick: () => setCurrentScreen(3) },
                    { label: 'Tel Tech General detail', onClick: () => setCurrentScreen(3) },
                    { label: 'Spend against budget', onClick: () => setCurrentScreen(4) },
                  ] : undefined}>
                    In January, 1,333 active members made 4,218 reservations across 8 active teams, up 11% on December. Tel Tech General and LS Management account for 71% of all activity. Three teams are below 20% engagement and have barely used the programme since onboarding. The full breakdown is in the canvas. Want me to look at a specific team?
                  </AiMessage>
                </>
              )}

              {currentScreen >= 3 && (
                <>
                  <UserMessage>Which 3 teams have low engagement?</UserMessage>
                  <AiMessage time="8:38 AM" chips={currentScreen === 3 ? [
                    { label: 'Denver coverage', onClick: () => setShowDenverTooltip(true) },
                    { label: 'Spend against budget', onClick: () => setCurrentScreen(4) },
                    { label: 'Draft a nudge', onClick: () => setShowDraftModal(true) },
                  ] : undefined}>
                    The three lowest are Denver Field (9%), Chicago Remote (14%) and NY East (18%). All three joined 3 to 5 months ago. Denver Field has had no bookings since November, and its team lead hasn't activated either. That usually means one of two things: no nearby locations that suit how they work, or the lead never drove adoption. Check location coverage before assuming it's a programme issue.
                  </AiMessage>
                </>
              )}

              {currentScreen >= 4 && (
                <>
                  <UserMessage>Compare spend to budget for January</UserMessage>
                  <AiMessage time="8:39 AM" chips={[
                    { label: 'Why a higher cost per reservation?', onClick: () => setShowCostTooltip(true) },
                    { label: 'Denver coverage', onClick: () => setShowDenverTooltip(true) },
                    { label: 'Draft a nudge', onClick: () => setShowDraftModal(true) },
                  ]}>
                    January came in at $341K against a $322K budget, 5.9% over. Tel Tech General and LS Management drive the overage. Patrick Henkel's spend of $47K is 39% of Tel Tech General's total: within policy, but a large share of the variance. The three low-engagement teams spend more than their activity suggests, with fewer bookings at a higher cost each, which points to a location mismatch.
                  </AiMessage>
                </>
              )}
              <div ref={messagesEndRef} />
            </div>
          </div>

          <div className="lai-compose">
            <div className="lai-chips" style={{ marginTop: 0 }}>
              <button type="button" className="lai-chip" onClick={() => setShowDraftModal(true)}>Draft Denver nudge</button>
              <button type="button" className="lai-chip" onClick={() => setShowDenverTooltip(true)}>Denver coverage</button>
            </div>
            <form className="lai-compose__row" onSubmit={e => { e.preventDefault(); toast.info('In this demo, pick one of the suggestions.'); }}>
              <textarea placeholder="Ask about your portfolio" aria-label="Ask about your portfolio" rows={1} />
              <button type="submit" className="lai-send" aria-label="Send"><Send aria-hidden="true" /></button>
            </form>
          </div>
        </section>

        {/* Centre: canvas */}
        <section className="lai-col lai-canvas" aria-label="Canvas">
          <div className="lai-canvas__head">
            <div>
              <h2 className="lai-col__title">Team activity, January 2026</h2>
              <p className="lai-col__sub">Charts update as the conversation goes on</p>
            </div>
            <div className="ls-tabs" role="tablist" aria-label="Canvas view">
              {CANVAS_TABS.map(t => <button key={t} type="button" role="tab" aria-selected={canvasTab === t} onClick={() => setCanvasTab(t)}>{t}</button>)}
            </div>
          </div>

          <div className="lai-canvas__body">
            {currentScreen === 1 && (
              <div className="lai-empty">
                <div><p>Ask a question to get started.</p><p>Charts and tables appear here.</p></div>
              </div>
            )}

            {currentScreen >= 2 && (
              <>
                <CanvasCard title="January snapshot" sub="All teams, January 2026" badge={<Badge tone="blue">AI generated</Badge>}>
                  <Stats items={[
                    { label: 'Reservations', value: '4,218', delta: '↑ 11% on Dec', tone: 'up' },
                    { label: 'Active members', value: '1,333', delta: '54% engaged', tone: 'flat' },
                    { label: 'Total spend', value: '$341K', delta: '↑ 6% over budget', tone: 'down' },
                    { label: 'Per reservation', value: '$81', delta: 'Flat on Dec', tone: 'flat' },
                  ]} />
                </CanvasCard>

                <CanvasCard title="Reservations by team" sub="January 2026, all active teams" badge={<Badge tone="blue">AI generated</Badge>} delay={80}>
                  <div className="lai-bars">
                    {[
                      { label: 'Tel Tech General', value: 2241, members: 451, width: 100 },
                      { label: 'Tel Tech LS Mgmt', value: 1014, members: 88, width: 54 },
                      { label: 'San Ramon', value: 530, members: 204, width: 28 },
                      { label: 'BU Funded, Bishop', value: 290, members: 97, width: 16 },
                      { label: 'NY East', value: 103, eng: '18% engaged', width: 7, warn: true },
                      { label: 'Chicago Remote', value: 29, eng: '14% engaged', width: 4, warn: true },
                      { label: 'Denver Field', value: 6, eng: '9% engaged', width: 1, warn: true },
                    ].map(team => (
                      <div key={team.label} className="lai-bar">
                        <span className="lai-bar__label" title={team.label}>{team.label}</span>
                        <div className="lai-bar__track"><div className={`lai-bar__fill${team.warn ? ' is-warn' : ''}`} style={{ width: `${Math.max(team.width, 1)}%` }} /></div>
                        <div className="lai-bar__val">
                          <b>{team.value.toLocaleString()}</b>
                          <span className={team.warn ? 'is-warn' : undefined}>{team.eng || `${team.members} members`}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CanvasCard>
              </>
            )}

            {currentScreen >= 3 && (
              <CanvasCard title="Low-engagement teams" sub="Joined 3 to 5 months ago, under 20% active" badge={<Badge tone="amber">Action recommended</Badge>} delay={160} flush>
                <div className="wma-scroll">
                  <table className="ls-table wma-table">
                    <thead><tr><th>Team</th><th className="is-num">Members</th><th className="is-num">Engaged</th><th>Last booking</th><th>Lead status</th></tr></thead>
                    <tbody>
                      {[
                        { team: 'Denver Field', members: 41, engaged: '9%', lastBooking: 'Nov 12', leadStatus: 'Not activated', bad: true },
                        { team: 'Chicago Remote', members: 68, engaged: '14%', lastBooking: 'Jan 3', leadStatus: 'Activated', bad: false },
                        { team: 'NY East', members: 112, engaged: '18%', lastBooking: 'Jan 18', leadStatus: 'Activated', bad: false },
                      ].map(row => (
                        <tr key={row.team}>
                          <td className="is-strong">{row.team}</td>
                          <td className="is-num">{row.members}</td>
                          <td className="is-num"><Badge tone="red">{row.engaged}</Badge></td>
                          <td>{row.lastBooking}</td>
                          <td><Badge tone={row.bad ? 'red' : 'amber'}>{row.leadStatus}</Badge></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="lai-note">
                  <AlertTriangle aria-hidden="true" />
                  <div>
                    <b>Denver Field: no bookings in 75 days</b>
                    <p>The team lead (M. Kowalski) hasn't activated. Without the lead on board, engagement is unlikely to recover without outreach.</p>
                  </div>
                </div>
              </CanvasCard>
            )}

            {currentScreen >= 4 && (
              <CanvasCard title="Spend against budget, January 2026" sub="All teams, actuals against monthly allocation" badge={<Badge tone="amber">2 teams over budget</Badge>} delay={240}>
                <Stats three items={[
                  { label: 'Budget', value: '$322K', delta: 'Allocated', tone: 'flat' },
                  { label: 'Actual spend', value: '$341K', delta: '$19K over', tone: 'down' },
                  { label: 'Variance', value: '+5.9%', delta: '2 teams driving it', tone: 'down', bad: true },
                ]} />
                <div className="wma-scroll" style={{ border: '1px solid var(--ls-border-line)', borderRadius: 10, marginBottom: 16 }}>
                  <table className="ls-table wma-table">
                    <thead><tr><th>Team</th><th className="is-num">Budget</th><th className="is-num">Actual</th><th className="is-num">Variance</th><th>Status</th></tr></thead>
                    <tbody>
                      {[
                        { team: 'Tel Tech General', budget: '$180K', actual: '$192K', variance: '+$12K', status: 'Over', tone: 'red' as const },
                        { team: 'Tel Tech LS Mgmt', budget: '$68K', actual: '$75K', variance: '+$7K', status: 'Over', tone: 'red' as const },
                        { team: 'San Ramon', budget: '$44K', actual: '$42K', variance: '−$2K', status: 'Under', tone: 'green' as const },
                        { team: 'BU Funded, Bishop', budget: '$24K', actual: '$21K', variance: '−$3K', status: 'Under', tone: 'green' as const },
                        { team: 'NY East, Chicago, Denver', budget: '$6K', actual: '$11K', variance: '+$5K', status: 'Marginal', tone: 'amber' as const },
                      ].map(row => (
                        <tr key={row.team}>
                          <td className="is-strong is-trunc" title={row.team}>{row.team}</td>
                          <td className="is-num">{row.budget}</td>
                          <td className="is-num">{row.actual}</td>
                          <td className="is-num" style={{ fontWeight: 600, color: row.tone === 'red' ? 'var(--ls-status-danger-text)' : row.tone === 'green' ? 'var(--ls-status-success-text)' : 'var(--ls-text-secondary)' }}>{row.variance}</td>
                          <td><Badge tone={row.tone}>{row.status}</Badge></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="lai-note is-info is-flush">
                  <Info aria-hidden="true" />
                  <div>
                    <b>One person drives Tel Tech General's overage</b>
                    <p>Patrick Henkel spent $47K in January: 39% of the team's total and 25% of its overage. Within policy, but worth a look.</p>
                  </div>
                </div>
              </CanvasCard>
            )}
          </div>
        </section>

        {/* Right: insights */}
        <aside className="lai-col lai-right" aria-label="Insights and actions">
          <div className="lai-col__head" style={{ display: 'block' }}>
            <h2 className="lai-col__title">Insights and actions</h2>
            <p className="lai-col__sub">Updates with the conversation</p>
          </div>

          <div className="lai-col__body">
            <div className="lai-side">
              <div className="lai-panel">
                <div className="lai-panel__head"><span>This session</span></div>
                <div className="lai-panel__body is-pad">
                  <ol className="lai-steps">
                    {steps.map(step => (
                      <li key={step.id} className={`lai-step${step.status === 'done' ? ' is-done' : step.status === 'active' ? ' is-active' : ''}${step.status === 'pending' && step.id === 4 ? ' is-dim' : ''}`}>
                        <span className="lai-step__dot" aria-hidden="true">{step.status === 'done' && <Check strokeWidth={3} />}</span>
                        <span>
                          {step.text}
                          <span className="sr-only">{step.status === 'done' ? ' (done)' : step.status === 'active' ? ' (in progress)' : ''}</span>
                          {step.time && <time>{step.time}</time>}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>

              {currentScreen >= 3 && (
                <div className="lai-cta lai-in">
                  <b>Activation opportunity</b>
                  <p>3 teams have low engagement. Denver Field's lead hasn't activated: one message could bring 41 members back.</p>
                  <button type="button" className="ls-btn ls-btn--primary" onClick={() => setShowDraftModal(true)}>Draft outreach</button>
                  <button type="button" className="ls-btn ls-btn--secondary" onClick={() => setCurrentScreen(s => (s < 3 ? 3 : s))}>View low-engagement teams</button>
                </div>
              )}

              <div className={`lai-panel${currentScreen >= 4 ? ' is-warn' : ''}`}>
                <div className="lai-panel__head">
                  <span>January spend</span>
                  <button type="button" className="lai-link" onClick={() => setCurrentScreen(4)}>Details</button>
                </div>
                <div className="lai-panel__body">
                  {[
                    { label: 'Budget', value: '$322K', cls: '' },
                    { label: 'Actual', value: '$341K', cls: '' },
                    { label: 'Variance', value: '+$19K (+5.9%)', cls: 'is-bad' },
                    { label: 'Teams over', value: currentScreen >= 4 ? '2 of 7' : '—', cls: currentScreen >= 4 ? 'is-warn' : '' },
                    { label: 'Largest overage', value: currentScreen >= 4 ? 'Tel Tech General' : '—', cls: currentScreen >= 4 ? 'is-bad' : '' },
                  ].map(row => <div key={row.label} className="lai-kv"><span>{row.label}</span><b className={row.cls || undefined}>{row.value}</b></div>)}
                </div>
              </div>

              <div className="lai-panel">
                <div className="lai-panel__head"><span>Portfolio health</span></div>
                <div className="lai-panel__body">
                  {[
                    { label: 'Active members', value: '1,333', cls: '' },
                    { label: 'Pending activation', value: '477', cls: 'is-warn' },
                    { label: 'Teams below 20%', value: '3', cls: 'is-bad' },
                    { label: 'Reservations per member', value: '3.2 a month', cls: '' },
                    { label: 'Cost per reservation', value: '$81', cls: '' },
                  ].map(row => <div key={row.label} className="lai-kv"><span>{row.label}</span><b className={row.cls || undefined}>{row.value}</b></div>)}
                </div>
              </div>

              <div>
                <p className="wma-eyebrow" style={{ margin: '4px 8px 6px' }}>Recent sessions</p>
                <div className="lai-sessions">
                  {[
                    { text: 'This session: team activity', time: 'Just now', active: true },
                    { text: 'Q4 spend by team', time: 'Feb 20', active: false },
                    { text: 'San Ramon renewal review', time: 'Feb 14', active: false },
                  ].map(session => (
                    <button key={session.text} type="button" className={`lai-session${session.active ? ' is-active' : ''}`} aria-current={session.active ? 'true' : undefined}
                      onClick={() => { if (!session.active) toast.info('Saved sessions open in product.'); }}>
                      <i aria-hidden="true" />
                      <span>{session.text}<time>{session.time}</time></span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Draft outreach */}
      <Dialog open={showDraftModal} onOpenChange={setShowDraftModal}>
        <DialogContent size="sm" className="p-0 wma-dlg">
          <DialogHeader>
            <DialogTitle>Draft outreach to the Denver Field lead</DialogTitle>
            <DialogDescription>Written by Co-Pilot. Read it through before you send it.</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <p className="lai-draft">{DRAFT_TEXT}</p>
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild><button type="button" className="ls-btn ls-btn--secondary">Cancel</button></DialogClose>
            <button type="button" className="ls-btn ls-btn--primary" onClick={handleCopyDraft}><Copy aria-hidden="true" /> Copy draft</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Denver coverage */}
      <Dialog open={showDenverTooltip} onOpenChange={setShowDenverTooltip}>
        <DialogContent size="sm" className="p-0 wma-dlg">
          <DialogHeader>
            <DialogTitle>Denver Field coverage</DialogTitle>
            <DialogDescription>Where members live against the nearest locations</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <p className="lai-msg__text" style={{ fontSize: 14 }}>
              Denver Field members live across Aurora, Highlands Ranch and Lakewood. The nearest location on the platform is Larimer Commons (RiNo), about 22 miles from the team's centre. That confirms a coverage gap: add suburban locations.
            </p>
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild><button type="button" className="ls-btn ls-btn--primary">Got it</button></DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cost per reservation */}
      <Dialog open={showCostTooltip} onOpenChange={setShowCostTooltip}>
        <DialogContent size="sm" className="p-0 wma-dlg">
          <DialogHeader>
            <DialogTitle>Why a higher cost per reservation?</DialogTitle>
            <DialogDescription>Low-engagement teams against the rest</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <p className="lai-msg__text" style={{ fontSize: 14 }}>
              Low-engagement teams average $134 a reservation against $71 for high-engagement teams. People who book rarely tend to choose private offices over desks: they cost more, and these people know fewer of the platform's options.
            </p>
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild><button type="button" className="ls-btn ls-btn--primary">Got it</button></DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
