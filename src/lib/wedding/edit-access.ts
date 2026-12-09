import { createHmac, timingSafeEqual } from 'node:crypto';
import { WeddingError } from './service';

export const weddingEditCookie = 'wedding-edit-access';
export const weddingEditLifetime = 7 * 24 * 60 * 60;

function credentials() {
  const password = process.env.WEDDING_RSVP_DELETE_PASSWORD;
  const secret = process.env.AUTH_SECRET;
  return secret && password && /^\d{6}$/.test(password) ? { secret, password } : null;
}

function sign(secret: string, password: string, expiresAt: number) {
  return createHmac('sha256', secret)
    .update(`wedding-edit-access:${password}:${expiresAt}`)
    .digest('hex');
}

export function createWeddingEditAccess(password: string) {
  const config = credentials();
  if (!config) throw new WeddingError(503, 'EDIT_PASSWORD_NOT_CONFIGURED');
  if (
    !/^\d{6}$/.test(password) ||
    !timingSafeEqual(Buffer.from(password), Buffer.from(config.password))
  ) {
    throw new WeddingError(403, 'INVALID_EDIT_PASSWORD');
  }
  const expiresAt = Date.now() + weddingEditLifetime * 1000;
  return { expiresAt, value: `${expiresAt}.${sign(config.secret, config.password, expiresAt)}` };
}

export function weddingEditExpiresAt(value: string | undefined) {
  const match = value?.match(/^(\d{13})\.([a-f0-9]{64})$/);
  const config = credentials();
  if (!match || !config) return 0;
  const expiresAt = Number(match[1]);
  if (expiresAt <= Date.now()) return 0;
  const signature = sign(config.secret, config.password, expiresAt);
  return timingSafeEqual(Buffer.from(match[2], 'hex'), Buffer.from(signature, 'hex'))
    ? expiresAt
    : 0;
}
