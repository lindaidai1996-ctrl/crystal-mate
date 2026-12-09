import { randomBytes } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { db } from '../../src/lib/db';
import {
  listWeddingRsvps,
  setWeddingAdminNote,
  setWeddingGuestSide,
  submitWeddingRsvp,
} from '../../src/lib/wedding/service';
import { normalizeWeddingName } from '../../src/lib/wedding/shared';
import { weddingSubmissionSchema } from '../../src/lib/wedding/validation';

const databaseName = process.env.DATABASE_URL ? new URL(process.env.DATABASE_URL).pathname : '';
const enabled =
  process.env.WEDDING_INTEGRATION === '1' &&
  (databaseName === '/crystal_mate_dev' || databaseName.endsWith('_test'));
const names: string[] = [];
function input() {
  const name = `婚礼验证-${randomBytes(8).toString('hex')}`;
  names.push(normalizeWeddingName(name));
  return {
    name,
    jiangxiGuests: 3,
    hubeiGuests: 2,
    notes: '有一位不吃辣',
    editCode: randomBytes(16).toString('hex'),
  };
}

afterAll(async () => {
  if (enabled) await db.weddingRsvp.deleteMany({ where: { normalizedName: { in: names } } });
  await db.$disconnect();
});

describe('wedding validation', () => {
  it('normalizes width, casing, and redundant whitespace for deduplication', () => {
    expect(normalizeWeddingName('  ＡＢＣ　张三  ')).toBe('abc 张三');
  });
  it('rejects no banquet, fractional or zero guests, and updates without a version', () => {
    const base = input();
    for (const patch of [
      { jiangxiGuests: null, hubeiGuests: null },
      { jiangxiGuests: 1.5 },
      { hubeiGuests: 0 },
      { confirmUpdate: true },
      { name: '  ' },
    ])
      expect(weddingSubmissionSchema.safeParse({ ...base, ...patch }).success).toBe(false);
  });
});

describe.skipIf(!enabled)('wedding RSVP persistence', () => {
  it('requires explicit confirmation and a valid code, replacing the complete RSVP', async () => {
    const payload = input();
    const created = await submitWeddingRsvp(payload);
    expect(created.created).toBe(true);
    expect(created.receipt).not.toHaveProperty('editCodeHash');
    await expect(
      submitWeddingRsvp({ ...payload, name: `  ${payload.name}  ` }),
    ).rejects.toMatchObject({ code: 'ALREADY_EXISTS', details: { canUpdate: true, version: 1 } });
    await expect(
      submitWeddingRsvp({
        ...payload,
        editCode: randomBytes(16).toString('hex'),
        confirmUpdate: true,
        expectedVersion: 1,
      }),
    ).rejects.toMatchObject({ code: 'INVALID_EDIT_CODE' });
    const updated = await submitWeddingRsvp({
      ...payload,
      jiangxiGuests: null,
      hubeiGuests: 5,
      notes: '',
      confirmUpdate: true,
      expectedVersion: 1,
    });
    expect(updated.receipt).toMatchObject({
      jiangxiGuests: null,
      hubeiGuests: 5,
      notes: '',
      version: 2,
    });
    await expect(
      submitWeddingRsvp({ ...payload, confirmUpdate: true, expectedVersion: 1 }),
    ).rejects.toMatchObject({ code: 'VERSION_CHANGED' });
  });
  it('creates one row for concurrent same-name submissions', async () => {
    const payload = input();
    const outcomes = await Promise.allSettled([
      submitWeddingRsvp(payload),
      submitWeddingRsvp(payload),
    ]);
    expect(outcomes.filter((outcome) => outcome.status === 'fulfilled')).toHaveLength(1);
    expect(
      await db.weddingRsvp.count({ where: { normalizedName: normalizeWeddingName(payload.name) } }),
    ).toBe(1);
  });
  it('accepts only one concurrent update of the same version', async () => {
    const payload = input();
    await submitWeddingRsvp(payload);
    const outcomes = await Promise.allSettled(
      [4, 6].map((count) =>
        submitWeddingRsvp({
          ...payload,
          jiangxiGuests: count,
          confirmUpdate: true,
          expectedVersion: 1,
        }),
      ),
    );
    expect(outcomes.filter((outcome) => outcome.status === 'fulfilled')).toHaveLength(1);
    expect(outcomes.filter((outcome) => outcome.status === 'rejected')).toMatchObject([
      { reason: { code: 'VERSION_CHANGED' } },
    ]);
  });
  it('paginates and filters admin rows, sums each event, and never exposes credentials', async () => {
    const payload = input();
    const before = await listWeddingRsvps(new URL('http://localhost/api/wedding/rsvps'));
    await submitWeddingRsvp(payload);
    const list = await listWeddingRsvps(
      new URL(
        `http://localhost/api/wedding/rsvps?q=${encodeURIComponent(payload.name)}&event=jiangxi&page=99`,
      ),
    );
    expect(list.total).toBe(1);
    expect(list.page).toBe(1);
    expect(list.summary.jiangxi.guests).toBe(before.summary.jiangxi.guests + 3);
    expect(list.summary.hubei.guests).toBe(before.summary.hubei.guests + 2);
    expect(list.items[0]).not.toHaveProperty('editCodeHash');
    expect(JSON.stringify(list)).not.toContain(payload.editCode);
  });
  it('keeps admin classification separate from a guest editing their RSVP', async () => {
    const payload = input();
    const { receipt } = await submitWeddingRsvp({ ...payload, hubeiGuests: null });
    const filter = (side: string, event = 'jiangxi') => {
      const url = new URL('http://localhost/api/wedding/rsvps');
      url.search = new URLSearchParams({ q: payload.name, event, side }).toString();
      return listWeddingRsvps(url);
    };
    expect((await filter('unassigned')).items[0]).toMatchObject({ guestSide: null });
    await setWeddingGuestSide(receipt.id, 'GROOM');
    expect((await filter('GROOM')).items[0]).toMatchObject({
      id: receipt.id,
      version: receipt.version,
      updatedAt: receipt.updatedAt.toISOString(),
    });
    expect((await filter('BRIDE')).total).toBe(0);
    expect((await filter('GROOM', 'hubei')).total).toBe(0);

    const updated = await submitWeddingRsvp({
      ...payload,
      confirmUpdate: true,
      expectedVersion: receipt.version,
    });
    expect(updated.receipt).not.toHaveProperty('guestSide');
    expect((await filter('GROOM', 'hubei')).total).toBe(1);
    await setWeddingGuestSide(receipt.id, null);
    expect((await filter('unassigned')).items[0]).toMatchObject({ id: receipt.id });
  });

  it('includes admin notes when requested and preserves them when guests edit', async () => {
    const payload = input();
    const { receipt } = await submitWeddingRsvp(payload);
    const url = new URL('http://localhost/api/wedding/rsvps');
    url.searchParams.set('q', payload.name);

    expect((await listWeddingRsvps(url, true)).items[0].adminNote).toBe('');
    await setWeddingAdminNote(receipt.id, '内部备注', '');
    await expect(setWeddingAdminNote(receipt.id, '旧页面的修改', '')).rejects.toMatchObject({
      code: 'ADMIN_NOTE_CHANGED',
    });
    expect((await listWeddingRsvps(url)).items[0]).not.toHaveProperty('adminNote');

    const result = await submitWeddingRsvp({
      ...payload,
      notes: '宾客新备注',
      confirmUpdate: true,
      expectedVersion: receipt.version,
    });
    expect(result.receipt).not.toHaveProperty('adminNote');
    expect((await listWeddingRsvps(url, true)).items[0]).toMatchObject({
      notes: '宾客新备注',
      adminNote: '内部备注',
    });
    await setWeddingAdminNote(receipt.id, '', '内部备注');
    expect((await listWeddingRsvps(url, true)).items[0].adminNote).toBe('');
  });
});
