'use client';

import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { BackToTop } from '@/components/responsive/back-to-top';
import { weddingEvents } from '@/lib/wedding/shared';
import { WeddingAlbum, weddingAlbumHeadingId } from './album';
import { WeddingCover } from './cover';
import { WeddingMusic, playWeddingMusic } from './music';
import { WeddingPhoto } from './photo';
import { WeddingRsvpForm } from './rsvp-form';
import { WeddingTimeline, weddingTimelineHeadingId } from './timeline';
import weddingStyles from './wedding.module.css';

type Stage = 'cover' | 'invitation' | 'form' | 'declined';

const banquetHeadingId = 'wedding-banquet';

export function WeddingInvitation({ musicSrc }: { musicSrc?: string }) {
  const [stage, setStage] = useState<Stage>('cover');
  const [openingStory, setOpeningStory] = useState(false);
  const musicRef = useRef<HTMLAudioElement>(null);

  function navigate(next: Stage, headingId?: string) {
    if (next === 'cover') musicRef.current?.pause();

    const update = () => {
      flushSync(() => {
        setOpeningStory(
          stage === 'cover' && next === 'invitation' && headingId === weddingTimelineHeadingId,
        );
        setStage(next);
      });
      const heading = headingId ? document.getElementById(headingId) : null;
      heading?.focus({ preventScroll: true });
      const offset = heading ? parseFloat(getComputedStyle(heading).scrollMarginTop) || 0 : 0;
      const top = heading ? heading.getBoundingClientRect().top + window.scrollY - offset : 0;
      window.scrollTo({ top, behavior: 'instant' });
    };
    if (
      headingId !== weddingTimelineHeadingId &&
      document.startViewTransition &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      document.startViewTransition(update);
    } else {
      update();
    }
  }

  return (
    <main
      className={[
        weddingStyles.invitation,
        stage === 'cover' ? weddingStyles.coverPage : '',
        openingStory ? weddingStyles.storyOpening : '',
      ].join(' ')}
    >
      {stage === 'cover' && (
        <WeddingCover
          onOpenStart={() => {
            setOpeningStory(true);
            if (musicRef.current && musicSrc) playWeddingMusic(musicRef.current, musicSrc);
          }}
          onOpen={() => navigate('invitation', weddingTimelineHeadingId)}
          onViewBanquet={() => navigate('invitation', banquetHeadingId)}
          onViewAlbum={() => navigate('invitation', weddingAlbumHeadingId)}
        />
      )}
      <div className={weddingStyles.paperPage} hidden={stage === 'cover'}>
        <header
          className={`${weddingStyles.pageHeader} ${stage === 'invitation' || musicSrc ? weddingStyles.stickyHeader : ''}`}
        >
          <button type="button" onClick={() => navigate('cover')}>
            我们的婚礼
          </button>
          <div className={weddingStyles.pageHeaderActions}>
            {stage === 'invitation' && (
              <nav aria-label="请柬导航">
                <a href={`#${weddingTimelineHeadingId}`}>故事</a>
                <a href={`#${banquetHeadingId}`}>婚宴</a>
                <a href={`#${weddingAlbumHeadingId}`}>相册</a>
              </nav>
            )}
            {musicSrc && <WeddingMusic audioRef={musicRef} src={musicSrc} />}
          </div>
        </header>
        <div
          className={
            stage === 'invitation' ? weddingStyles.invitationBody : weddingStyles.paperBody
          }
          key={stage}
        >
          {stage === 'invitation' && (
            <>
              <WeddingTimeline animateEntrance={openingStory} />
              <div className={weddingStyles.inviteHeading}>
                <h2 id={banquetHeadingId} tabIndex={-1}>
                  想请你来
                  <br className={weddingStyles.mobileBreak} />
                  喝杯喜酒
                </h2>
                <div className={weddingStyles.letter}>
                  <p>
                    亲爱的家人和朋友，五月我们在德兴摆一席，六月在襄阳再摆一席。
                    你哪天方便，就哪天来。我们想当面敬你一杯，也想在那天的合照里看见你。
                  </p>
                  <p>要是带家人一起来，记得在回执里写上人数，我们好提前留座。</p>
                  <p className={weddingStyles.letterSignature}>王霈霖、魏思嘉 敬邀</p>
                </div>
              </div>
              <div className={weddingStyles.events}>
                {weddingEvents.map((event) => (
                  <article className={weddingStyles.event} key={event.id}>
                    <h3>{event.title}</h3>
                    <time dateTime={event.datetime}>{event.date}</time>
                    <p className={weddingStyles.eventTime}>
                      {event.weekday}
                      <span aria-hidden="true">·</span>
                      <span>11:28 开席</span>
                    </p>
                    <p className={weddingStyles.eventPlace}>{event.place}</p>
                  </article>
                ))}
              </div>
              <div className={weddingStyles.attendActions}>
                <button className={weddingStyles.primaryButton} onClick={() => navigate('form')}>
                  我来赴约 <span aria-hidden="true">↗</span>
                </button>
                <button className={weddingStyles.textButton} onClick={() => navigate('declined')}>
                  这次来不了
                </button>
              </div>
              <WeddingAlbum />
              <BackToTop
                className={weddingStyles.backToTop}
                label="回到顶部"
                visibleAfter={320}
                focusTargetId={weddingTimelineHeadingId}
              />
            </>
          )}
          {stage === 'form' && (
            <WeddingRsvpForm onBack={() => navigate('invitation', banquetHeadingId)} />
          )}
          {stage === 'declined' && (
            <section className={weddingStyles.thankYou}>
              <div className={weddingStyles.thanksPhoto}>
                <WeddingPhoto id="married" sizes="(max-width: 390px) 88vw, 340px" eager />
              </div>
              <h1>下次见面再碰杯。</h1>
              <p>谢谢你来看我们的请柬。等见面了，再把那天的照片翻给你看。</p>
              <button
                className={weddingStyles.primaryButton}
                onClick={() => navigate('invitation', banquetHeadingId)}
              >
                再看看婚宴安排
              </button>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
