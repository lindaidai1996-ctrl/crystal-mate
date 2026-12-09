import { createHash } from 'node:crypto';
import { isIP } from 'node:net';
import { WeddingError } from './service';

const clients = new Map<string, { count: number; expires: number }>();

// Caddy overwrites X-Real-IP. This limiter is scoped to wedding writes on the single app instance.
export function guardWeddingWrite(request: Request, scope: 'write' | 'edit-password' = 'write') {
  const origin = request.headers.get('origin');
  const host = request.headers.get('host') ?? new URL(request.url).host;
  if (!origin || new URL(origin).host !== host) throw new WeddingError(403, 'INVALID_ORIGIN');
  const now = Date.now();
  for (const [key, entry] of clients) if (entry.expires <= now) clients.delete(key);
  const address = request.headers.get('x-real-ip') ?? '';
  const client = isIP(address) ? createHash('sha256').update(address).digest('hex') : 'unknown';
  const key = `${scope}:${client}`;
  let entry = clients.get(key);
  if (!entry) {
    if (clients.size >= 2000) throw new WeddingError(429, 'TOO_MANY_REQUESTS');
    entry = { count: 0, expires: now + 60_000 };
    clients.set(key, entry);
  }
  if (++entry.count > (scope === 'edit-password' ? 5 : 30)) {
    throw new WeddingError(429, 'TOO_MANY_REQUESTS');
  }
}

export async function readWeddingInput(request: Request): Promise<unknown> {
  if (!request.headers.get('content-type')?.includes('application/json')) {
    throw new WeddingError(415, 'INVALID_INPUT');
  }
  const reader = request.body?.getReader();
  if (!reader) throw new WeddingError(400, 'INVALID_INPUT');
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 16_384) {
        await reader.cancel();
        throw new WeddingError(413, 'INVALID_INPUT');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new WeddingError(400, 'INVALID_INPUT');
  }
}
