import React, { useEffect, useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Menu, X } from 'lucide-react';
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
  // Under 768px the app sidebar folds into a left sheet opened from a slim top bar (styles/app-v5.css).
  const [navOpen, setNavOpen] = useState(false);
  useEffect(() => { setNavOpen(false); }, [location.pathname]);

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
      {/* The Marketplace has its own light top bar (marketplace/Layout.tsx), so no app sidebar there. */}
      {!isMarketplace && <div className="app-nav" style={{ display: 'contents' }}><UniversalNav /></div>}

      {!isMarketplace && (
        <DialogPrimitive.Root open={navOpen} onOpenChange={setNavOpen}>
          <div className="ls-mtop">
            <DialogPrimitive.Trigger className="ls-mtop__btn" aria-label="Open navigation"><Menu aria-hidden="true" /></DialogPrimitive.Trigger>
            <span className="ls-mtop__brand">LiquidSpace</span>
          </div>
          <DialogPrimitive.Portal>
            <DialogPrimitive.Overlay className="ls-side-scrim" />
            <DialogPrimitive.Content className="ls-side ls-side--left ls-nav-sheet" aria-describedby={undefined}>
              <DialogPrimitive.Title className="sr-only">Navigation</DialogPrimitive.Title>
              <DialogPrimitive.Close className="ls-dlg__x" aria-label="Close navigation"><X aria-hidden="true" /></DialogPrimitive.Close>
              <UniversalNav />
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
      )}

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
