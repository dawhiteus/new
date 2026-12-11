import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'motion/react';
import { UniversalNav } from '../nav/UniversalNav';
import { AIDrawerProvider, useAIDrawer } from '../context/AIDrawerContext';
import { AIDrawer } from '../components/ai-drawer';
import { Toaster } from '../components/ui/toast';
import { ConfirmHost } from '../components/ui/confirm';
import '../styles/app-v5.css';

function LayoutInner() {
  const location = useLocation();
  const { isOpen, isExpanded, agentCard, dealContext, closeDrawer, toggleExpand } = useAIDrawer();

  const isFullscreen = location.pathname === '/workplace/liquid-ai';
  const isMarketplace = location.pathname.startsWith('/marketplace');

  if (isFullscreen) {
    return (
      <div className="min-h-screen" style={{ backgroundColor: 'var(--surface-page)' }}>
        <Outlet />
        <Toaster />
      </div>
    );
  }

  return (
    // Everything outside the Marketplace is a v5.2 app page: DM Sans, Compact density (styles/app-v5.css).
    <div className={isMarketplace ? 'app-shell is-mk' : 'app-shell ls ls-app ls-compact'} style={{
      display: 'flex',
      height: '100vh',
      overflow: 'hidden',
    }}>
      <div className="app-nav" style={{ display: 'contents' }}><UniversalNav /></div>

      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          minWidth: 0,
          overflow: 'auto',
          backgroundColor: 'var(--surface-page)',
        }}
      >
        <Outlet />
      </div>

      <AnimatePresence mode="wait">
        {isOpen && (
          <AIDrawer
            isOpen={isOpen}
            onClose={closeDrawer}
            isExpanded={isExpanded}
            onToggleExpand={toggleExpand}
            agentCard={agentCard}
            dealContext={dealContext}
          />
        )}
      </AnimatePresence>

      <Toaster />
      <ConfirmHost />
    </div>
  );
}

export function AppLayout() {
  return (
    <AIDrawerProvider>
      <LayoutInner />
    </AIDrawerProvider>
  );
}
