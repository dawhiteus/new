// Wraps every Marketplace page: v5.2 scope (.ls, comfortable density), shared state,
// toasts, the listing sheet and checkout, and the Marketplace's own light top bar.
// GUIDE: Search & Browse uses a light header at comfortable density, not the Operations sidebar.
import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeftRight, Calendar, CircleHelp, Heart, Home, LifeBuoy, Menu as MenuIcon, MessageSquare, Search, Settings, Users } from 'lucide-react';
import './v5/liquidspace.css';
import './v5/components.css';
import './marketplace.css';
import { MarketplaceProvider, useStore } from './store';
import { Avatar, Dialog, Menu, ToastHost, type MenuItem } from './ui';
import { COMPANY, MEMBER } from './data';
import { ListingSheet } from './Listing';
import { Checkout } from './Checkout';
import { TourDialog } from './Tour';
import { SupportChat } from './Support';

// The pages a member moves between. Settings and Help also sit in the account menu.
export const MK_NAV = [
  { to: '/marketplace/home', label: 'Home', icon: Home },
  { to: '/marketplace/search', label: 'Search', icon: Search },
  { to: '/marketplace/collections', label: 'Collections', icon: Heart },
  { to: '/marketplace/reservations', label: 'Reservations', icon: Calendar },
  { to: '/marketplace/team', label: 'Team Connect', icon: Users },
  { to: '/marketplace/messages', label: 'Messages', icon: MessageSquare },
  { to: '/marketplace/settings', label: 'Settings', icon: Settings },
  { to: '/marketplace/help', label: 'Help', icon: CircleHelp },
];
const BAR_NAV = MK_NAV.slice(0, 5);
const OPS_HOME = '/workplace/dashboard';

function TopBar() {
  const { threads, setSupportOpen } = useStore();
  const loc = useLocation();
  const navigate = useNavigate();
  const [sheet, setSheet] = useState(false);
  const unread = threads.some(t => t.unread);
  const here = (to: string) => loc.pathname.startsWith(to);

  const account: MenuItem[] = [
    { heading: true, label: `${MEMBER.first} ${MEMBER.last} · ${COMPANY.name}` },
    { label: 'Settings', icon: <Settings aria-hidden="true" />, onSelect: () => navigate('/marketplace/settings') },
    { label: 'Help', icon: <CircleHelp aria-hidden="true" />, onSelect: () => navigate('/marketplace/help') },
    { label: 'Chat with support', icon: <LifeBuoy aria-hidden="true" />, onSelect: () => setSupportOpen(true) },
    { divider: true, label: '' },
    { label: 'Switch to Workplace Operations', icon: <ArrowLeftRight aria-hidden="true" />, onSelect: () => navigate(OPS_HOME) },
  ];

  return (
    <header className="mk-topbar">
      <div className="mk-topbar__in">
        <Link to="/marketplace/home" className="mk-topbar__brand" aria-label="LiquidSpace, home">
          <span className="mk-logo" aria-hidden="true">L</span><span className="mk-topbar__word" aria-hidden="true">LiquidSpace</span>
        </Link>
        <nav className="mk-topbar__nav" aria-label="Marketplace">
          {BAR_NAV.map(n => (
            <NavLink key={n.to} to={n.to} aria-current={here(n.to) ? 'page' : undefined}>{n.label}</NavLink>
          ))}
        </nav>
        <div className="mk-topbar__end">
          <Link to="/marketplace/messages" className="mk-topbar__icon" aria-label={unread ? 'Messages, new messages' : 'Messages'}
            aria-current={here('/marketplace/messages') ? 'page' : undefined}>
            <MessageSquare aria-hidden="true" />{unread && <span className="mk-topbar__dot" aria-hidden="true" />}
          </Link>
          <span className="mk-topbar__account">
            <Menu label="Account" iconOnly align="end" triggerClass="mk-topbar__me"
              trigger={<Avatar initials={MEMBER.initials} size={32} />} items={account} />
          </span>
          <button type="button" className="mk-topbar__icon mk-topbar__menu" aria-label="Open menu" onClick={() => setSheet(true)}><MenuIcon aria-hidden="true" /></button>
        </div>
      </div>

      {/* Phones: every place in a sheet. */}
      <Dialog open={sheet} onClose={() => setSheet(false)} kind="sheet" title="Marketplace" sub={`${MEMBER.first} ${MEMBER.last} · ${COMPANY.name}`}>
        <nav className="ls-sidenav mk-phonenav" aria-label="Marketplace">
          {MK_NAV.map(n => (
            <NavLink key={n.to} to={n.to} onClick={() => setSheet(false)} aria-current={here(n.to) ? 'page' : undefined}>
              <n.icon aria-hidden="true" /> {n.label}
            </NavLink>
          ))}
          <button type="button" onClick={() => { setSheet(false); setSupportOpen(true); }}><LifeBuoy aria-hidden="true" /> Chat with support</button>
          <NavLink to={OPS_HOME}><ArrowLeftRight aria-hidden="true" /> Switch to Workplace Operations</NavLink>
        </nav>
      </Dialog>
    </header>
  );
}

export default function MarketplaceLayout() {
  return (
    <MarketplaceProvider>
      <div className="ls ls-comfortable mk-root">
        <ToastHost>
          <TopBar />
          <Outlet />
          <ListingSheet />
          <Checkout />
          <TourDialog />
          <SupportChat />
        </ToastHost>
      </div>
    </MarketplaceProvider>
  );
}
