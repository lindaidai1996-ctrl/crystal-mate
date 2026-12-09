'use client';

import { useTranslations } from 'next-intl';
import { usePathname } from '@/i18n/navigation';
import { BackToTop } from './back-to-top';
import { useMobile } from './useMobile';

function isListPage(pathname: string) {
  return (
    /^\/admin\/(products|categories|tags|setting-styles|audit-logs)\/?$/.test(pathname) ||
    /^\/admin\/catalog\/[^/]+\/?$/.test(pathname) ||
    /^\/admin\/materials(\/categories|\/batches(\/[^/]+)?)?\/?$/.test(pathname) ||
    /^\/admin\/distributors(\/[^/]+)?\/?$/.test(pathname)
  );
}

export function MobileBackToTop() {
  const t = useTranslations('common');
  const pathname = usePathname();
  const mobile = useMobile();
  return mobile && isListPage(pathname) ? <BackToTop label={t('backToTop')} /> : null;
}
