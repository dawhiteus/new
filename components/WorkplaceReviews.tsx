import React, { useState } from 'react';
import { PageHeader } from './PageHeader';
import { ACTIVITY_TEAMS, dateRanges, shiftDeep, monthLabels } from './data/teltechActivity';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogBody } from './ui/dialog';
import { Star } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { T, axisTick, tooltipStyle, Pager } from './wm/ds';
import { ActivityFilter, RowMenu, DownloadMenu, TableSearch, KV, usePaging } from './WorkplaceSearches';
import '../styles/wm-activity-v5.css';

// ─── Mock data ────────────────────────────────────────────────────────────────

const L = monthLabels(13);
const CHART_DATA = [26, 32, 43, 20, 22, 26, 30, 21, 13, 15, 28, 40, 20].map((reviews, i) => ({ month: L[i], reviews }));

const REVIEWS = shiftDeep([
  {
    id:'1', date:'07/02/2026', member:'Maite Cirauqui Diaz', memberEmail:'maite.cirauquidiaz@teltech.com', team:'Sales',
    venue:'Castellana Workrooms, Day desk', venueAddress:'Madrid, MD, ES', rating:5,
    comment:'Good space and very quick to confirm',
    reservationDate:'Tue, Jun 23, 2026 from 10:00 AM to 3:00 PM', createdDate:'Thu, Jul 2, 2026 2:19 AM', source:'SYS',
  },
  {
    id:'2', date:'07/02/2026', member:'Monica May', memberEmail:'monica.may@teltech.com', team:'Sales',
    venue:'Lakeside Workway, Day pass: open desk', venueAddress:'Austin, TX, US', rating:5,
    comment:'Really enjoyed this space. The amenities and snacks were great, and since it is right next to the lake trail, there is a shower: you can get some exercise, rinse off and have a full work day undisrupted.',
    reservationDate:'Mon, Jun 30, 2026 from 8:00 AM to 5:00 PM', createdDate:'Thu, Jul 2, 2026 9:14 AM', source:'SYS',
  },
  {
    id:'3', date:'07/01/2026', member:'Jordan Meeker', memberEmail:'jordan.meeker@teltech.com', team:'Marketing',
    venue:'Abbot Kinney Studio, WorkCafé desk', venueAddress:'Los Angeles, CA, US', rating:5,
    comment:'Great spot, easy to book and very comfortable.',
    reservationDate:'Fri, Jun 27, 2026 from 9:00 AM to 5:00 PM', createdDate:'Wed, Jul 1, 2026 8:00 AM', source:'SYS',
  },
  {
    id:'4', date:'06/30/2026', member:'Tyler Brooks', memberEmail:'tyler.brooks@teltech.com', team:'Tel Tech Enterprise',
    venue:'Midtown Commons, Private office', venueAddress:'New York, NY, US', rating:4,
    comment:'Nice office with a great view. Could use more natural light but overall solid.',
    reservationDate:'Mon, Jun 23, 2026 from 9:00 AM to 6:00 PM', createdDate:'Mon, Jun 30, 2026 10:30 AM', source:'SYS',
  },
  {
    id:'5', date:'06/28/2026', member:'Maria Chen', memberEmail:'maria.chen@teltech.com', team:'Finance & Risk',
    venue:'Dearborn Exchange, Hot desk', venueAddress:'Chicago, IL, US', rating:4,
    comment:'Good location downtown. The space was clean and well organized.',
    reservationDate:'Thu, Jun 26, 2026 from 8:00 AM to 4:00 PM', createdDate:'Sat, Jun 28, 2026 7:45 AM', source:'SYS',
  },
]);

const TEAMS = ACTIVITY_TEAMS;
const DATE_RANGES = dateRanges();

function StarRating({ rating }: { rating: number }) {
  return (
    <span className="wma-stars" role="img" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map(i => (
        <Star key={i} aria-hidden="true" style={{ fill: i <= rating ? T.warning : 'none', color: i <= rating ? T.warning : T.borderStrong }} />
      ))}
    </span>
  );
}

// ─── Review details modal ─────────────────────────────────────────────────────

function ReviewDetailsModal({ review, onClose }: { review: typeof REVIEWS[0] | null; onClose: () => void }) {
  return (
    <Dialog open={!!review} onOpenChange={o => { if (!o) onClose(); }}>
      <DialogContent size="md" className="p-0 wma-dlg">
        {review && (
          <>
            <DialogHeader>
              <DialogTitle>Review details</DialogTitle>
              <DialogDescription>{review.member} reviewed {review.venue}</DialogDescription>
            </DialogHeader>
            <DialogBody>
              <div className="wma-stack" style={{ gap: 16 }}>
                <section className="wma-sub">
                  <KV rows={[
                    ['Member name', review.member],
                    ['Member email', review.memberEmail],
                    ['Team', review.team],
                  ]} />
                </section>
                <section className="wma-sub">
                  <KV rows={[
                    ['Created', review.createdDate],
                    ['Rating', <StarRating rating={review.rating} />],
                    ['Comment', review.comment],
                    ['Reservation date', review.reservationDate],
                    ['Location name', review.venue],
                    ['Venue address', review.venueAddress],
                    ['Source', review.source],
                  ]} />
                </section>
              </div>
            </DialogBody>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

interface WorkplaceReviewsProps {
  onAIAssistantOpen?: () => void;
  isAIDrawerOpen?: boolean;
}

export function WorkplaceReviews({ onAIAssistantOpen = () => {}, isAIDrawerOpen = false }: WorkplaceReviewsProps) {
  const [selectedTeam, setSelectedTeam] = useState('All Teams');
  const [selectedDate, setSelectedDate] = useState(DATE_RANGES[0]);
  const [searchValue, setSearchValue] = useState('');
  const [detailReview, setDetailReview] = useState<typeof REVIEWS[0] | null>(null);

  const q = searchValue.toLowerCase();
  const filtered = REVIEWS.filter(r => !q || r.member.toLowerCase().includes(q) || r.venue.toLowerCase().includes(q) || r.team.toLowerCase().includes(q));
  const { slice, pager } = usePaging(filtered);

  return (
    <div className="wma">
      <PageHeader
        variant="light"
        breadcrumb={["Workplace Manager", "Activity"]}
        icon={<Star className="h-7 w-7" />}
        title="Reviews"
        subtitle="Track and report on review activity across your teams."
        onAIAssistantOpen={onAIAssistantOpen}
        isAIDrawerOpen={isAIDrawerOpen}
        hideAIButton
      >
        <ActivityFilter label="Team" value={selectedTeam} options={TEAMS} onChange={setSelectedTeam} />
        <ActivityFilter label="Dates" value={selectedDate} options={DATE_RANGES} onChange={setSelectedDate} />
      </PageHeader>

      <div className="wma-wrap">
        <section className="wma-card is-pad">
          <div className="wma-card__head">
            <div>
              <h2 className="wma-card__title">Reviews over time</h2>
              <p className="wma-card__sub">Monthly reviews left by your members</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={CHART_DATA} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={T.hairline} vertical={false} />
              <XAxis dataKey="month" tick={axisTick} axisLine={false} tickLine={false} />
              <YAxis tick={axisTick} axisLine={false} tickLine={false} domain={[0, 60]} width={36} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [v, 'Reviews']} />
              <Area type="monotone" dataKey="reviews" stroke={T.ls500} strokeWidth={2} fill={T.ls500} fillOpacity={0.08} dot={{ r: 3, fill: T.ls500, strokeWidth: 0 }} activeDot={{ r: 5 }} />
            </AreaChart>
          </ResponsiveContainer>
        </section>

        <section className="wma-card" aria-label="Reviews">
          <div className="wma-toolbar">
            <div className="wma-toolbar__left">
              <TableSearch value={searchValue} onChange={v => { setSearchValue(v); pager.onPage(1); }} placeholder="Search member, venue or team" />
            </div>
            <DownloadMenu />
          </div>
          <div className="wma-scroll">
            <table className="ls-table wma-table">
              <thead>
                <tr>
                  <th>Date</th><th>Member</th><th>Team</th><th>Venue</th><th>Rating</th><th>Comment</th>
                  <th className="is-act"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {slice.map(r => (
                  <tr key={r.id}>
                    <td>{r.date}</td>
                    <td><button type="button" className="wma-linkcell" onClick={() => setDetailReview(r)}>{r.member}</button></td>
                    <td className="is-trunc-sm is-muted" title={r.team}>{r.team}</td>
                    <td className="is-trunc" title={r.venue}>{r.venue}</td>
                    <td><StarRating rating={r.rating} /></td>
                    <td className="is-trunc-lg is-muted" title={r.comment}>{r.comment}</td>
                    <td className="is-act"><RowMenu label={`Actions for ${r.member}'s review`} items={[{ label: 'View details', onSelect: () => setDetailReview(r) }]} /></td>
                  </tr>
                ))}
                {slice.length === 0 && <tr><td colSpan={7} className="is-empty">No reviews match “{searchValue}”.</td></tr>}
              </tbody>
            </table>
          </div>
          <Pager {...pager} />
        </section>
      </div>

      <ReviewDetailsModal review={detailReview} onClose={() => setDetailReview(null)} />
    </div>
  );
}
