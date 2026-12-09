'use client';

import { ArrowUpOutlined } from '@ant-design/icons';
import { useEffect, useState } from 'react';
import backToTopStyles from './back-to-top.module.css';

type BackToTopProps = {
  label: string;
  className?: string;
  visibleAfter?: number;
  focusTargetId?: string;
};

export function BackToTop({ label, className, visibleAfter, focusTargetId }: BackToTopProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const root = document.documentElement;
      const scrollTop = Math.max(0, window.scrollY);
      const scrollableHeight = root.scrollHeight - root.clientHeight;
      const threshold = visibleAfter ?? window.innerHeight;
      setProgress(
        scrollTop > threshold && scrollableHeight > 0
          ? Math.min(1, scrollTop / scrollableHeight)
          : 0,
      );
    };
    const scheduleUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    const observer = new ResizeObserver(scheduleUpdate);
    observer.observe(document.documentElement);
    observer.observe(document.body);
    scheduleUpdate();

    return () => {
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      observer.disconnect();
      window.cancelAnimationFrame(frame);
    };
  }, [visibleAfter]);

  if (!progress) return null;

  return (
    <button
      type="button"
      className={className ? `${backToTopStyles.button} ${className}` : backToTopStyles.button}
      aria-label={label}
      title={label}
      onClick={() => {
        if (focusTargetId) document.getElementById(focusTargetId)?.focus({ preventScroll: true });
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: reducedMotion ? 'instant' : 'smooth' });
      }}
    >
      <svg className={backToTopStyles.ring} viewBox="0 0 48 48" aria-hidden="true">
        <circle className={backToTopStyles.track} cx="24" cy="24" r="22" />
        <circle
          className={backToTopStyles.progress}
          cx="24"
          cy="24"
          r="22"
          pathLength="100"
          strokeDasharray="100"
          strokeDashoffset={100 * (1 - progress)}
        />
      </svg>
      <ArrowUpOutlined aria-hidden="true" />
    </button>
  );
}
