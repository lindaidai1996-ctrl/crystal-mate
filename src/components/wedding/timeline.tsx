import { useEffect, useRef } from 'react';
import { weddingMilestones, type WeddingMilestone } from './milestones';
import { WeddingPhoto } from './photo';
import photos from './photos.json';
import timelineStyles from './timeline.module.css';

export const weddingTimelineHeadingId = 'wedding-timeline';

function formatMilestoneDate(date: string) {
  const [year, month, day] = date.split('-');
  return day
    ? `${year} 年 ${Number(month)} 月 ${Number(day)} 日`
    : `${year} 年 ${Number(month)} 月`;
}

function Milestone({ entry }: { entry: WeddingMilestone }) {
  const fullRowIndex = entry.pairOpeningPhotos ? entry.photos.length - 1 : 0;

  return (
    <li className={timelineStyles.milestone}>
      <div className={timelineStyles.copy} data-story-reveal="">
        {entry.date && <time dateTime={entry.date}>{formatMilestoneDate(entry.date)}</time>}
        <h3>{entry.title}</h3>
        <p>{entry.text}</p>
        {entry.note && (
          <p className={timelineStyles.note}>
            <span>小记</span>
            {entry.note}
          </p>
        )}
      </div>
      {entry.photos.length > 0 && (
        <div className={timelineStyles.photos}>
          {entry.photos.map((id, index) => {
            const fullRow = index === fullRowIndex && entry.photos.length % 2 === 1;
            const openingPair = entry.pairOpeningPhotos && !fullRow && index < 2;
            const { width, height } = photos[id].variants[0];
            return (
              <figure
                key={id}
                className={fullRow ? timelineStyles.fullPhoto : undefined}
                style={{ aspectRatio: fullRow ? width / height : undefined }}
                data-story-reveal=""
              >
                <WeddingPhoto
                  id={id}
                  className={openingPair ? timelineStyles.openingPhoto : undefined}
                  sizes={
                    fullRow ? '(max-width: 720px) 86vw, 620px' : '(max-width: 720px) 43vw, 310px'
                  }
                />
              </figure>
            );
          })}
        </div>
      )}
    </li>
  );
}

export function WeddingTimeline({ animateEntrance = false }: { animateEntrance?: boolean }) {
  const timelineRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!timelineRef.current || typeof IntersectionObserver === 'undefined') return;

    const targets = Array.from(
      timelineRef.current.querySelectorAll<HTMLElement>('[data-story-reveal=""]'),
    );
    const offscreenTargets = targets.filter((target) => {
      const { top, bottom } = target.getBoundingClientRect();
      return top >= window.innerHeight || bottom <= 0;
    });

    const reveal: IntersectionObserverCallback = (entries, observer) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        target.setAttribute('data-story-reveal', 'visible');
        observer.unobserve(target);
      }
    };
    const copyObserver = new IntersectionObserver(reveal, { rootMargin: '-76px 0px -48px' });
    const photoObserver = new IntersectionObserver(reveal, { rootMargin: '24px 0px' });

    for (const target of offscreenTargets) {
      target.dataset.storyReveal = 'pending';
      const observer = target.classList.contains(timelineStyles.copy)
        ? copyObserver
        : photoObserver;
      observer.observe(target);
    }

    return () => {
      copyObserver.disconnect();
      photoObserver.disconnect();
      for (const target of offscreenTargets) {
        if (target.dataset.storyReveal === 'pending') target.dataset.storyReveal = '';
      }
    };
  }, []);

  return (
    <section
      ref={timelineRef}
      className={`${timelineStyles.timeline} ${animateEntrance ? timelineStyles.entering : ''}`}
      aria-labelledby={weddingTimelineHeadingId}
    >
      <header className={timelineStyles.intro}>
        <h1 id={weddingTimelineHeadingId} tabIndex={-1}>
          <span className={timelineStyles.titleText}>我们的这些年</span>
        </h1>
        <nav aria-label="按年份查看故事">
          {weddingMilestones.map(({ year }) => (
            <a key={year} href={`#wedding-year-${year}`}>
              {year}
            </a>
          ))}
        </nav>
      </header>
      {weddingMilestones.map(({ year, entries }) => (
        <section
          className={timelineStyles.chapter}
          key={year}
          aria-labelledby={`wedding-year-${year}`}
        >
          <h2 id={`wedding-year-${year}`}>{year}</h2>
          <ol className={timelineStyles.entries}>
            {entries.map((entry) => (
              <Milestone key={entry.title} entry={entry} />
            ))}
          </ol>
        </section>
      ))}
    </section>
  );
}
