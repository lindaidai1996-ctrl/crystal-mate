import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { WeddingGuestList } from '@/components/wedding/guest-list';
import { weddingEditCookie, weddingEditExpiresAt } from '@/lib/wedding/edit-access';

export const metadata: Metadata = {
  title: '出席名单 · 我们的婚礼',
  robots: { index: false, follow: false },
};
export const dynamic = 'force-dynamic';
export default async function WeddingAdminPage() {
  const cookieStore = await cookies();
  const expiresAt = weddingEditExpiresAt(cookieStore.get(weddingEditCookie)?.value);
  return <WeddingGuestList initialEditExpiresAt={expiresAt} />;
}
