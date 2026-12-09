import type { Metadata } from 'next';
import { connection } from 'next/server';
import { WeddingInvitation } from '@/components/wedding/invitation';
import { WeddingPhotoPreview } from '@/components/wedding/photo-preview';
import photos from '@/components/wedding/photos.json';

const sharePhoto =
  photos.married.variants.find(({ width }) => width === 960) ?? photos.married.variants[0];

export const metadata: Metadata = {
  alternates: { canonical: 'https://zhuyu.life/wedding' },
  openGraph: {
    title: '我们的婚礼请柬',
    description: '我们要办婚礼了，想请你来喝杯喜酒。',
    url: 'https://zhuyu.life/wedding',
    locale: 'zh_CN',
    images: [
      {
        url: `https://zhuyu.life${sharePhoto.src}`,
        width: sharePhoto.width,
        height: sharePhoto.height,
        alt: photos.married.alt,
      },
    ],
  },
};

export default async function WeddingPage() {
  await connection();
  const musicSrc =
    process.env.WEDDING_MUSIC_URL?.trim() ||
    (process.env.NODE_ENV === 'development' ? '/wedding/music-preview.mp3' : undefined);

  return (
    <WeddingPhotoPreview>
      <WeddingInvitation musicSrc={musicSrc} />
    </WeddingPhotoPreview>
  );
}
