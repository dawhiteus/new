import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PageHeader } from '../../components/PageHeader';
import { Section } from '../../components/wm/ds';
import '../../styles/wm-core-v5.css';

// v5.2 Activity overview: one card per activity report, each with its headline figure (example data).
const CARDS = [
  { to: '/workplace/activity/reservations', title: 'Reservations', desc: 'Every booking your members made, by venue, team and space type.', figure: '3,512', meta: 'Reservations in the last 12 months' },
  { to: '/workplace/activity/searches',     title: 'Searches',     desc: 'What members searched for, where, and what they booked next.',      figure: '8,940', meta: 'Searches in the last 12 months' },
  { to: '/workplace/activity/reviews',      title: 'Reviews',      desc: 'Ratings and comments members left after each booking.',             figure: '4.5',   meta: 'Average rating from 312 reviews' },
];

export default function ActivityPage() {
  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--ls-surface-app)' }}>
      <PageHeader
        variant="light"
        breadcrumb={['Workplace Manager']}
        title="Activity"
        subtitle="Reservations, searches and reviews across your flex workplace portfolio."
        hideAIButton
      />
      <div className="wmc-body">
        <Section label="Reports">
          <div className="wmc-grid3">
            {CARDS.map(c => (
              <Link key={c.to} to={c.to} className="wmc-linkcard">
                <span className="wmc-linkcard__title">{c.title}</span>
                <span className="wmc-linkcard__desc">{c.desc}</span>
                <span className="wmc-linkcard__figure">{c.figure}</span>
                <span className="wmc-linkcard__meta">{c.meta}</span>
                <span className="wmc-linkcard__go">Open {c.title.toLowerCase()} <ArrowRight size={14} aria-hidden /></span>
              </Link>
            ))}
          </div>
        </Section>
      </div>
    </div>
  );
}
