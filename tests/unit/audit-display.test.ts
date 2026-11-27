import { describe, expect, it } from 'vitest';
import { auditObjectLabel, type AuditEntry } from '@/lib/audit';

const priceChange: AuditEntry = {
  id: 'log-id',
  operationId: 'operation-id',
  source: '/api/price-schemes',
  actorId: null,
  actorUsername: null,
  actorNickname: null,
  action: 'UPDATE',
  entityType: 'ProductSchemePrice',
  entityId: 'price-id',
  entityLabel: 'price-id',
  rootType: 'ProductSchemePrice',
  rootId: 'price-id',
  before: { productId: 'product-id', schemeId: 'scheme-id', amountCents: 40926 },
  after: { productId: 'product-id', schemeId: 'scheme-id', amountCents: 41000 },
  changedFields: ['amountCents'],
  createdAt: '2026-11-27T06:31:14.000Z',
};

const references = {
  'product-id': 'H0007 · 手链',
  'scheme-id': '渠道价',
  'price-id': 'price-id',
};

describe('audit object names', () => {
  it('recovers readable prices from create, update, and delete snapshots', () => {
    const created = { ...priceChange, action: 'INSERT', before: null } as const;
    const deleted = { ...priceChange, action: 'DELETE', after: null } as const;
    for (const entry of [created, priceChange, deleted]) {
      expect(auditObjectLabel(entry, references)).toBe('H0007 · 手链 · 渠道价');
    }
  });

  it('uses the available name or lets the display fall back to the type', () => {
    expect(auditObjectLabel(priceChange, { 'scheme-id': '渠道价' })).toBe('渠道价');
    expect(auditObjectLabel(priceChange, { 'price-id': 'price-id' })).toBeUndefined();
  });

  it('preserves recorded names and resolves rule revisions by scheme name', () => {
    const revision = { ...priceChange, entityType: 'PriceSchemeRevision' };
    expect(auditObjectLabel(revision, references)).toBe('渠道价');
    expect(auditObjectLabel({ ...revision, entityLabel: '旧名称' }, references)).toBe('旧名称');
  });
});
