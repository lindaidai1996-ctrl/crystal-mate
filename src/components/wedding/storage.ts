import { normalizeWeddingName } from '@/lib/wedding/shared';

export function readSavedEditCode(name: string) {
  try {
    const code = localStorage.getItem(`wedding-code:${normalizeWeddingName(name)}`) ?? '';
    return /^[a-f0-9]{32}$/.test(code) ? code : '';
  } catch {
    return '';
  }
}

export function saveEditCode(name: string, code: string) {
  try {
    localStorage.setItem(`wedding-code:${normalizeWeddingName(name)}`, code);
  } catch {
    // The active form keeps the credential in memory when local storage is unavailable.
  }
}

export function createEditCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (value) => value.toString(16).padStart(2, '0')).join('');
}
