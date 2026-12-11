// Schedule a tour of a monthly space: a day, a time the host has free, in person or by video, and a note.
// The request shows under Reservations as a tour waiting for the host.
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { DATES, dateLabel, hourLabel, spaceById, venueOf } from './data';
import { tourTaken } from './availability';
import { useStore } from './store';
import { Dialog, Photo, useToast } from './ui';

const TOUR_HOURS = [9, 10, 11, 13, 14, 15, 16];

export function TourDialog() {
  const { tourId, closeTour, addBooking } = useStore();
  const toast = useToast();
  const navigate = useNavigate();
  const space = tourId ? spaceById(tourId) : undefined;
  const [date, setDate] = useState(DATES[0].value);
  const [hour, setHour] = useState<number | null>(null);
  const [by, setBy] = useState<'In person' | 'Video call'>('In person');
  const [note, setNote] = useState('');
  useEffect(() => { if (tourId) { setDate(DATES[0].value); setHour(null); setBy('In person'); setNote(''); } }, [tourId]);

  if (!space) return <Dialog open={false} onClose={closeTour} title="">{null}</Dialog>;
  const venue = venueOf(space);
  const free = (h: number) => !tourTaken(space.id, date, h);

  const send = () => {
    if (hour === null) return;
    addBooking({ id: 't-' + Date.now(), spaceId: space.id, date, dateLabel: dateLabel(date), from: hour, to: hour + 1, people: 1, total: 0,
      status: 'Requested', visible: false, kind: 'tour', tourBy: by, note: note.trim() || undefined });
    closeTour();
    toast({ tone: 'success', text: `Tour requested for ${dateLabel(date)}, ${hourLabel(hour)}`, small: 'The host confirms by message, usually within a day.',
      action: { label: 'View', run: () => navigate('/marketplace/reservations') } });
  };

  return (
    <Dialog open={!!tourId} onClose={closeTour} title="Schedule a tour" sub={`${space.name} at ${venue.name}`}
      foot={<>
        <button type="button" className="ls-btn ls-btn--secondary" onClick={closeTour}>Cancel</button>
        <button type="button" className="ls-btn ls-btn--primary" disabled={hour === null} onClick={send}>
          {hour === null ? 'Pick a time' : `Request tour, ${dateLabel(date)} at ${hourLabel(hour)}`}
        </button>
      </>}>
      <div className="mk-tour">
        <div className="mk-tour__space">
          <Photo src={space.photos[0]} className="mk-tour__img" />
          <div>
            <p className="ls-label" style={{ margin: 0 }}>{space.name}</p>
            <p className="mk-meta-line"><MapPin aria-hidden="true" /> {venue.address}</p>
          </div>
        </div>

        <div className="ls-field">
          <span className="mk-whenpop__label">Day</span>
          <div className="mk-chips" role="group" aria-label="Day">
            {DATES.map(d => <button key={d.value} type="button" className="ls-chip" aria-pressed={date === d.value}
              onClick={() => { setDate(d.value); if (hour !== null && tourTaken(space.id, d.value, hour)) setHour(null); }}>{d.label}</button>)}
          </div>
        </div>

        <div className="ls-field">
          <span className="mk-whenpop__label">Time <span className="ls-meta">· tours take about 30 minutes</span></span>
          <div className="mk-chips" role="group" aria-label="Time">
            {TOUR_HOURS.map(h => <button key={h} type="button" className="ls-chip" aria-pressed={hour === h} disabled={!free(h)}
              title={free(h) ? undefined : 'The host is not free then'} onClick={() => setHour(h)}>{hourLabel(h)}</button>)}
          </div>
        </div>

        <div className="ls-field">
          <span className="mk-whenpop__label">How</span>
          <div className="ls-segmented" role="group" aria-label="How">
            <button type="button" aria-pressed={by === 'In person'} onClick={() => setBy('In person')}>In person</button>
            <button type="button" aria-pressed={by === 'Video call'} onClick={() => setBy('Video call')}>Video call</button>
          </div>
        </div>

        <div className="ls-field">
          <label htmlFor="tour-note">Note to the host <span className="ls-meta">· optional</span></label>
          <textarea id="tour-note" className="ls-input" rows={3} value={note} onChange={e => setNote(e.target.value)}
            placeholder="For example: team of 4, looking to move in around January." />
        </div>
        <p className="ls-meta" style={{ margin: 0 }}>Touring is free and does not commit you. The host confirms the time by message.</p>
      </div>
    </Dialog>
  );
}
