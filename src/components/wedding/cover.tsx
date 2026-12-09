'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import { weddingEvents } from '@/lib/wedding/shared';
import { WeddingPhoto } from './photo';
import coverStyles from './cover.module.css';

const openingDuration = 620;

export function WeddingCover({
  onOpenStart,
  onOpen,
  onViewBanquet,
  onViewAlbum,
}: {
  onOpenStart: () => void;
  onOpen: () => void;
  onViewBanquet: () => void;
  onViewAlbum: () => void;
}) {
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    if (!opening) return;
    const timer = window.setTimeout(onOpen, openingDuration);
    return () => window.clearTimeout(timer);
  }, [opening, onOpen]);

  function openCard() {
    if (opening) return;
    onOpenStart();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onOpen();
      return;
    }
    setOpening(true);
  }

  return (
    <section
      className={`${coverStyles.cover} ${opening ? coverStyles.opening : ''}`}
      style={{ '--cover-exit-duration': `${openingDuration}ms` } as CSSProperties}
      aria-labelledby="wedding-cover-title"
      aria-busy={opening}
    >
      <header className={coverStyles.header}>
        <span>我们的婚礼</span>
      </header>
      <div className={coverStyles.stage}>
        <div className={coverStyles.booklet}>
          <div className={coverStyles.photoPanel}>
            <WeddingPhoto
              id="registration-note"
              sizes="(max-width: 480px) calc(100vw - 40px), (max-width: 720px) 440px, (max-width: 1100px) 46vw, 510px"
              priority
              previewDisabled={opening}
            />
          </div>
          <div className={coverStyles.paper}>
            <p className={coverStyles.eyebrow}>婚礼请柬</p>
            <h1 id="wedding-cover-title" className={coverStyles.coupleNames}>
              <span>王霈霖</span>
              <span className={coverStyles.nameDivider}>·</span>
              <span>魏思嘉</span>
            </h1>
            <p className={coverStyles.message}>想请你来喝杯喜酒。</p>
            <ul aria-label="两场婚宴日期">
              {weddingEvents.map((event) => (
                <li key={event.id}>
                  <span>{event.title}</span>
                  <time dateTime={event.datetime}>{event.date}</time>
                </li>
              ))}
            </ul>
            <button
              className={coverStyles.openButton}
              type="button"
              onClick={openCard}
              disabled={opening}
            >
              打开请柬 <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
        <nav className={coverStyles.secondaryNav} aria-label="请柬导航">
          <button type="button" onClick={onViewAlbum} disabled={opening}>
            看相册
          </button>
          <button type="button" onClick={onViewBanquet} disabled={opening}>
            看婚宴
          </button>
        </nav>
      </div>
    </section>
  );
}
