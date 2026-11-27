'use client';

import { useEffect, useState } from 'react';
import { useFormatter, useTranslations } from 'next-intl';
import { MARKET_QUOTE_INTERVAL, marketMetals, type MetalQuote } from '@/lib/metal-market';
import { getMarket, MarketRequestError } from '@/lib/metal-market-client';
import pricingStyles from './materialPricingPage.module.css';

export function MaterialPricingSilverQuote() {
  const t = useTranslations('materialPricing');
  const format = useFormatter();
  const [quote, setQuote] = useState<MetalQuote>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let inFlight = false;
    let nextRefreshAt = 0;

    async function refresh() {
      if (document.hidden || inFlight || Date.now() < nextRefreshAt) return;
      inFlight = true;
      nextRefreshAt = Date.now() + MARKET_QUOTE_INTERVAL;
      try {
        const data = await getMarket<MetalQuote>('metal=silver&view=quote', signal);
        if (signal.aborted) return;
        setQuote(data);
        setFailed(false);
      } catch (error) {
        if (signal.aborted) return;
        if (error instanceof MarketRequestError) {
          nextRefreshAt = Math.max(nextRefreshAt, Date.now() + error.retryAfter * 1000);
        }
        setFailed(true);
      } finally {
        inFlight = false;
      }
    }

    void refresh();
    const timer = window.setInterval(refresh, MARKET_QUOTE_INTERVAL);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  return (
    <section className={pricingStyles.silverQuote} aria-label={t('liveSilverPrice')}>
      <span>{t('liveSilverPrice')}</span>
      {quote && (
        <>
          <span className={pricingStyles.silverQuotePrice}>
            <strong>¥{format.number(quote.price, { maximumFractionDigits: 3 })}</strong>
            <span className={pricingStyles.help}>{t('pricePerGramUnit')}</span>
          </span>
          <span className={pricingStyles.help}>
            {marketMetals.silver.instrument} ·{' '}
            <time dateTime={quote.updatedAt}>
              {t('liveSilverTime', {
                time: format.dateTime(new Date(quote.updatedAt), {
                  dateStyle: 'medium',
                  timeStyle: 'medium',
                  timeZone: 'Asia/Shanghai',
                }),
              })}
            </time>
          </span>
        </>
      )}
      {(!quote || failed) && (
        <span className={pricingStyles.help} role="status">
          {t(quote ? 'liveSilverStale' : failed ? 'liveSilverUnavailable' : 'liveSilverLoading')}
        </span>
      )}
    </section>
  );
}
