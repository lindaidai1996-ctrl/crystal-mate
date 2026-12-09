'use client';

import { CaretRightFilled, PauseOutlined } from '@ant-design/icons';
import { useState, type RefObject } from 'react';
import musicStyles from './music.module.css';

export function playWeddingMusic(audio: HTMLAudioElement, src: string) {
  // Attach the source and request playback within the same user gesture.
  if (!audio.hasAttribute('src')) audio.src = src;
  if (audio.error) audio.load();
  void audio.play().catch(() => {
    // A blocked play request leaves the play button available. Media errors are shown below.
  });
}

export function WeddingMusic({
  audioRef,
  src,
}: {
  audioRef: RefObject<HTMLAudioElement | null>;
  src: string;
}) {
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const label = playing ? '暂停音乐' : failed ? '重试播放音乐' : '播放音乐';

  function toggleMusic() {
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused || audio.ended || audio.error) {
      playWeddingMusic(audio, src);
    } else {
      audio.pause();
    }
  }

  return (
    <>
      <audio
        ref={audioRef}
        preload="none"
        hidden
        onPlay={() => {
          setFailed(false);
          setPlaying(true);
        }}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onError={() => {
          setPlaying(false);
          setFailed(true);
        }}
      />
      <div className={musicStyles.controls}>
        <button type="button" aria-label={label} title={label} onClick={toggleMusic}>
          {playing ? <PauseOutlined aria-hidden="true" /> : <CaretRightFilled aria-hidden="true" />}
        </button>
        {failed && <span role="status">音乐加载失败</span>}
      </div>
    </>
  );
}
