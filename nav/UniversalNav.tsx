import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { SidebarA } from './SidebarA';
import { PROFILES, IA, findPageByUrlPath, findItemById } from './nav-data';

const PROFILE = PROFILES.enterprise_admin;

// The demo opens Search & Browse in its own tab, which shows only the Marketplace.
// The tab is marked by ?view=marketplace on first load and remembers it for its session.
const MK_ONLY_KEY = 'ls-marketplace-only';
function marketplaceOnly(): boolean {
  const p = new URLSearchParams(window.location.search);
  if (p.get('view') === 'marketplace') {
    sessionStorage.setItem(MK_ONLY_KEY, '1');
    p.delete('view');
    const q = p.toString();
    window.history.replaceState(window.history.state, '', window.location.pathname + (q ? `?${q}` : '') + window.location.hash);
  }
  return sessionStorage.getItem(MK_ONLY_KEY) === '1';
}

export function UniversalNav() {
  const location = useLocation();
  const navigate = useNavigate();

  const urlMatch = findPageByUrlPath(location.pathname);
  const urlProductId = urlMatch?.productId ?? 'ops';
  const urlActiveId = urlMatch?.pageId ?? 'transactions';

  const [productId, setProductId] = useState(urlProductId);
  const [activeId, setActiveId] = useState(urlActiveId);
  const [mkOnly] = useState(marketplaceOnly);

  // Keep in sync when URL changes (back/forward navigation)
  useEffect(() => {
    setProductId(urlProductId);
    setActiveId(urlActiveId);
  }, [location.pathname]);

  const handleSelectPage = (pageId: string, pid: string) => {
    // From the full demo nav, Search & Browse opens the Marketplace in a new tab.
    if (!mkOnly && pageId === 'search-browse') {
      window.open(`${window.location.origin}/marketplace/search?view=marketplace`, '_blank', 'noopener');
      return;
    }
    const item = findItemById(pid, pageId);
    if (item?.url) {
      const itemUrl = new URL(item.url);
      const isDev = window.location.hostname === 'localhost';
      // Any Transaction Manager deployment (main or a branch preview) serves the same app,
      // so its links stay on the current host instead of jumping to main.
      const isTm = (h: string) => h.startsWith('transaction-manager') && h.endsWith('.vercel.app');
      const sameHost = isDev || itemUrl.hostname === window.location.hostname
        || (isTm(itemUrl.hostname) && isTm(window.location.hostname));
      if (sameHost) {
        navigate(itemUrl.pathname);
      } else {
        window.location.href = item.url;
      }
      return;
    }
    // Parent item with children or no URL — track active state locally
    setActiveId(pageId);
    if (pid !== productId) setProductId(pid);
  };

  return (
    <SidebarA
      profile={PROFILE}
      productId={productId}
      activeId={activeId}
      onSelectPage={handleSelectPage}
      pillars={mkOnly ? ['marketplace'] : undefined}
      pagesOf={mkOnly ? undefined : (pid) => (pid === 'marketplace' ? ['search-browse'] : '*')}
    />
  );
}
