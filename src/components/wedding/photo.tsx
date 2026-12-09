import { useContext, useEffect, useRef, useState, type CSSProperties } from 'react';
import { WeddingPhotoPreviewContext } from './photo-preview';
import photos from './photos.json';
import weddingStyles from './wedding.module.css';

export type WeddingPhotoId = keyof typeof photos;

export function WeddingPhoto({
  id,
  sizes = '(max-width: 700px) 100vw, 60vw',
  priority = false,
  eager = false,
  onLoad,
  className = '',
  buttonClassName = '',
  buttonStyle,
  previewDisabled = false,
}: {
  id: WeddingPhotoId;
  sizes?: string;
  priority?: boolean;
  eager?: boolean;
  onLoad?: () => void;
  className?: string;
  buttonClassName?: string;
  buttonStyle?: CSSProperties;
  previewDisabled?: boolean;
}) {
  const openPreview = useContext(WeddingPhotoPreviewContext);
  const [loaded, setLoaded] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);
  useEffect(() => {
    // An eager or cached image can finish before React attaches its load handler.
    if (loaded || !imageRef.current?.complete) return;
    const frame = requestAnimationFrame(() => {
      setLoaded(true);
      onLoad?.();
    });
    return () => cancelAnimationFrame(frame);
  }, [loaded, onLoad]);
  const photo = photos[id];
  const preferred = photo.variants[1] ?? photo.variants[0];
  return (
    <button
      type="button"
      className={`${weddingStyles.photoButton} ${buttonClassName}`}
      style={buttonStyle}
      aria-haspopup="dialog"
      aria-label={`查看大图：${photo.alt}`}
      disabled={previewDisabled}
      onClick={() => {
        const image = imageRef.current;
        openPreview(id, image?.complete && image.naturalWidth ? image.currentSrc : undefined);
      }}
    >
      {/* Sharp generates the responsive, fingerprinted files ahead of deployment. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={imageRef}
        className={`${weddingStyles.photo} ${className}`}
        src={preferred.src}
        srcSet={photo.variants.map((variant) => `${variant.src} ${variant.width}w`).join(', ')}
        sizes={sizes}
        width={preferred.width}
        height={preferred.height}
        alt={photo.alt}
        decoding="async"
        loading={priority || eager ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        onLoad={() => {
          setLoaded(true);
          onLoad?.();
        }}
        onError={onLoad}
        style={{ backgroundImage: loaded ? undefined : `url(${photo.placeholder})` }}
      />
    </button>
  );
}
