// Photos: a grid of three on the page with "Show all", and a full-screen viewer with every photo.
import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Images, X } from 'lucide-react';
import { Photo } from './ui';

/** Every photo, one at a time, with thumbnails. Arrow keys move, Escape closes. */
export function PhotoViewer({ photos, start = 0, open, onClose, title }: { photos: string[]; start?: number; open: boolean; onClose: () => void; title: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(start);
  const n = photos.length;
  const go = (d: number) => setI(x => (x + d + n) % n);

  useEffect(() => {
    const d = ref.current; if (!d) return;
    if (open && !d.open) { setI(start); d.showModal(); document.documentElement.classList.add('ls-locked'); }
    if (!open && d.open) d.close();
    if (!open && !document.querySelector('dialog[open]')) document.documentElement.classList.remove('ls-locked');
  }, [open, start]);

  useEffect(() => {
    strip.current?.querySelector<HTMLElement>(`[data-i="${i}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [i]);

  return (
    <dialog ref={ref} className="mk-viewer" aria-label={`Photos of ${title}`}
      onClose={onClose} onCancel={(e) => { e.preventDefault(); onClose(); }}
      onKeyDown={(e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); }}>
      {open && <>
        <header className="mk-viewer__top">
          <p className="mk-viewer__title">{title}</p>
          <p className="mk-viewer__count" aria-live="polite">{i + 1} of {n}</p>
          <button type="button" className="mk-viewer__btn" aria-label="Close photos" onClick={onClose} autoFocus><X /></button>
        </header>
        <div className="mk-viewer__stage">
          <button type="button" className="mk-viewer__btn mk-viewer__nav" aria-label="Previous photo" onClick={() => go(-1)}><ChevronLeft /></button>
          <Photo key={photos[i]} src={photos[i]} label={`${title}, photo ${i + 1} of ${n}`} className="mk-viewer__img" w={1800} eager />
          <button type="button" className="mk-viewer__btn mk-viewer__nav" aria-label="Next photo" onClick={() => go(1)}><ChevronRight /></button>
        </div>
        <div className="mk-viewer__strip" ref={strip}>
          {photos.map((p, k) => (
            <button key={p} type="button" data-i={k} className="mk-viewer__thumb" aria-pressed={k === i} aria-label={`Photo ${k + 1}`} onClick={() => setI(k)}>
              <Photo src={p} w={200} />
            </button>
          ))}
        </div>
      </>}
    </dialog>
  );
}

/** Three photos on the page; any of them, or "Show all", opens the viewer. */
export function PhotoGrid({ photos, title, className = '' }: { photos: string[]; title: string; className?: string }) {
  const [at, setAt] = useState<number | null>(null);
  const tile = (k: number, cls: string, w?: number) => (
    <button type="button" className={`mk-gallery__tile ${cls}`} aria-label={`Open photo ${k + 1} of ${photos.length}`} onClick={() => setAt(k)}>
      <Photo src={photos[k]} label={k === 0 ? title : undefined} w={w} eager={k === 0} />
    </button>
  );
  return (
    <div className={`mk-gallery ${className}`}>
      {tile(0, 'mk-gallery__main', 1400)}
      {photos[1] && tile(1, 'mk-gallery__a')}
      {photos[2] && tile(2, 'mk-gallery__b')}
      {photos.length > 1 && (
        <button type="button" className="ls-btn ls-btn--secondary ls-btn--sm mk-gallery__all" onClick={() => setAt(0)}>
          <Images aria-hidden="true" /> Show all {photos.length} photos
        </button>
      )}
      <PhotoViewer photos={photos} start={at ?? 0} open={at !== null} onClose={() => setAt(null)} title={title} />
    </div>
  );
}
