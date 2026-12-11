import React from 'react';

interface PageHeaderProps {
  /** Shown only by the legacy 'brand' variant; the light header has no icon. */
  icon?: React.ReactNode;
  title: string;
  subtitle: string;
  onAIAssistantOpen?: () => void;
  isAIDrawerOpen?: boolean;
  hideAIButton?: boolean;
  children?: React.ReactNode;
  /** 'light' is the LS Design System v4 header (no band, breadcrumb above the title). */
  variant?: 'brand' | 'light';
  /** Breadcrumb shown above the title in the light variant, e.g. ['Workplace Manager']. */
  breadcrumb?: string[];
  /** Content width of the light variant, to line up with the page body. */
  maxWidth?: number;
}

/** v5.2 app page header (.ls-header, light): white band with a hairline bottom edge, eyebrow, title, one line
    of description, page actions on the right. Every app page uses the light header; the old 'brand' gradient band
    is retired, so both variants render it. The title uses the Compact app-title size (26/700). */
export function PageHeader({
  title,
  subtitle,
  children,
  breadcrumb,
  maxWidth = 1440,
}: PageHeaderProps) {
  const [product, ...trail] = breadcrumb ?? [];
  return (
    <header className="ls-header" style={{ padding: 0, marginBottom: 8, display: 'block' }}>
      <div style={{ maxWidth, margin: '0 auto', padding: '24px var(--ls-page-pad) 20px', boxSizing: 'border-box', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div className="ls-header__text">
          {product && (
            <p className="ls-eyebrow" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span>{product}</span>
              {trail.map(c => (
                <React.Fragment key={c}>
                  <span aria-hidden="true" style={{ color: 'var(--ls-border-control)' }}>/</span>
                  <span style={{ color: 'var(--ls-text-muted)' }}>{c}</span>
                </React.Fragment>
              ))}
            </p>
          )}
          <h1 style={{ font: 'var(--ls-type-app-title)', letterSpacing: '-0.02em', color: 'var(--ls-text-heading)', margin: 0 }}>{title}</h1>
          {subtitle && <p style={{ maxWidth: 640 }}>{subtitle}</p>}
        </div>
        {children && <div className="ls-header__actions" style={{ alignItems: 'center' }}>{children}</div>}
      </div>
    </header>
  );
}
