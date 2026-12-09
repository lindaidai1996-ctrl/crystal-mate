import type { Metadata } from 'next';
import { SiteRegistrationFooter } from '@/components/site-registration-footer';
import weddingStyles from '@/components/wedding/wedding.module.css';

export const metadata: Metadata = {
  title: '我们的婚礼请柬',
  description:
    '我们要办婚礼了，想请你来喝杯喜酒。2027 年 5 月 1 日在江西德兴，6 月 12 日在湖北襄阳。',
  robots: { index: false, follow: false },
};

export default function WeddingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={weddingStyles.shell}>
      {children}
      <div className={weddingStyles.registration}>
        <SiteRegistrationFooter />
      </div>
    </div>
  );
}
