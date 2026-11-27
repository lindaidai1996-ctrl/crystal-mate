export class MarketRequestError extends Error {
  constructor(public retryAfter: number) {
    super('RATE_LIMITED');
  }
}

export async function getMarket<T>(query: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(`/api/public/metal-price?${query}`, {
    signal,
    cache: 'no-store',
    credentials: 'omit',
  });
  if (response.status === 429) {
    const seconds = Number(response.headers.get('Retry-After'));
    throw new MarketRequestError(Number.isFinite(seconds) && seconds > 0 ? seconds : 60);
  }
  if (!response.ok) throw new Error('MARKET_UNAVAILABLE');
  return response.json();
}
