'use client';

import {
  createContext,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { ImagePreviewGroup } from '@/components/imagePreviewGroup';
import type { WeddingPhotoId } from './photo';
import photos from './photos.json';
import previewStyles from './photo-preview.module.css';

export const WeddingPhotoPreviewContext = createContext<
  (id: WeddingPhotoId, loadedSrc?: string) => void
>(() => {});

// Keep full-size decoding out of the opening animation (240 ms in the stylesheet).
const PREVIEW_IMAGE_DELAY = 280;

export function WeddingPhotoPreview({ children }: { children: ReactNode }) {
  const [selection, setSelection] = useState<{ id: WeddingPhotoId; src: string } | null>(null);
  const [decodedSrc, setDecodedSrc] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);
  const open = useCallback((id: WeddingPhotoId, loadedSrc?: string) => {
    setSelection({ id, src: loadedSrc || photos[id].variants[0].src });
    setDecodedSrc(null);
    setVisible(true);
  }, []);
  const photo = selection ? photos[selection.id] : null;
  const fullSize = photo?.variants.at(-1);

  useEffect(() => {
    if (!visible || !fullSize) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      const image = new window.Image();
      image.decoding = 'async';
      image.src = fullSize.src;
      void image.decode().then(
        () => {
          if (!cancelled) setDecodedSrc(fullSize.src);
        },
        () => {
          // Keep the already visible photo if the larger asset cannot load.
        },
      );
    }, PREVIEW_IMAGE_DELAY);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [visible, fullSize, selection]);

  return (
    <WeddingPhotoPreviewContext.Provider value={open}>
      {children}
      {selection && photo && fullSize && (
        <ImagePreviewGroup
          items={[{ src: decodedSrc ?? selection.src, alt: photo.alt }]}
          fallback={photo.placeholder}
          preview={{
            visible,
            onVisibleChange: setVisible,
            rootClassName: previewStyles.preview,
            transitionName: 'wedding-photo-zoom',
            title: '婚礼照片',
            closeIcon: null,
            countRender: () => null,
            toolbarRender: () => null,
            imageRender: (image) => (
              <TapToClose
                alt={photo.alt}
                aspectRatio={fullSize.width / fullSize.height}
                onClose={() => setVisible(false)}
              >
                {image}
              </TapToClose>
            ),
          }}
        />
      )}
    </WeddingPhotoPreviewContext.Provider>
  );
}

function TapToClose({
  alt,
  aspectRatio,
  onClose,
  children,
}: {
  alt: string;
  aspectRatio: number;
  onClose: () => void;
  children: ReactNode;
}) {
  // Let the preview library handle zoom and drag. Only a fresh tap should close it.
  const tapStart = useRef<{ x: number; y: number } | null>(null);

  return (
    <button
      className={previewStyles.surface}
      style={{ '--photo-aspect-ratio': aspectRatio } as CSSProperties}
      type="button"
      aria-label={`关闭大图：${alt}`}
      onPointerDown={(event) => {
        tapStart.current = event.isPrimary ? { x: event.clientX, y: event.clientY } : null;
      }}
      onPointerMove={(event) => {
        const start = tapStart.current;
        if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8) {
          tapStart.current = null;
        }
      }}
      onPointerCancel={() => {
        tapStart.current = null;
      }}
      onClick={(event) => {
        if (event.detail === 0 || tapStart.current) onClose();
        tapStart.current = null;
      }}
    >
      {children}
    </button>
  );
}
