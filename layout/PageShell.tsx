import React from 'react';

interface PageShellProps {
  title: string;
  breadcrumb: string[];
  children?: React.ReactNode;
}

export function PageShell({ title, breadcrumb, children }: PageShellProps) {
  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--ls-surface-app)' }}>
      {/* v5.2 light page header (.ls-header) */}
      <header className="ls-header" style={{ marginBottom: 8 }}>
        <div className="ls-header__text">
          <p className="ls-eyebrow">{breadcrumb[0]}</p>
          <h1 style={{ font: 'var(--ls-type-app-title)', letterSpacing: '-0.02em', color: 'var(--ls-text-heading)', margin: 0 }}>{title}</h1>
        </div>
      </header>

      {/* Content area */}
      <div style={{ padding: '16px var(--ls-page-pad) 32px' }}>
        {children ?? (
          <div
            className="rounded-xl flex items-center justify-center"
            style={{
              backgroundColor: 'var(--surface-card)',
              border: '1px solid var(--border)',
              minHeight: 320,
            }}
          >
            <p style={{ fontSize: 14, color: 'var(--text-disabled)' }}>
              {title} — coming soon
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
