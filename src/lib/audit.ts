import { z } from 'zod';
import { createdTimeFilterFields, validCreatedTimeRange } from './date-range';

export const auditEntityTypes = [
  'Admin',
  'Category',
  'Tag',
  'DistributorArea',
  'Distributor',
  'MaterialCategory',
  'Material',
  'MaterialBatch',
  'Product',
  'PriceScheme',
  'PriceSchemeRevision',
  'ProductSchemePrice',
  'SettingStyle',
  'SilverPricing',
  'MaterialPricingGroup',
  'MaterialPricingImport',
  'MaterialPricingPublication',
  'ProductDiyPricingLine',
  'DiyCommonFeeSettings',
  'ProductCard',
  'ProductCardAsset',
  'ProductCardBrandSettings',
  'EditorDraft',
  'ProductCode',
  'CabochonExcelImport',
  'MaterialImageImport',
  'DiyImageImport',
  'DistributorAttachment',
  'ProductPurchaseEntry',
  'ProductDiyRun',
  'ProductDiyMaterial',
  'ProductDiyCabochon',
  'ProductStockAdjustment',
  'ProductMarketing',
  'CabochonMeasurement',
  'CabochonCost',
  'CabochonExtraInfo',
  'ProductTag',
  'ProductImage',
  'MaterialBatchEntry',
  'MaterialStockAdjustment',
  'MaterialBatchAttachment',
  'MaterialBatchImage',
  'MaterialImage',
  'MaterialTag',
  'MaterialImageImportItem',
] as const;
export const auditQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).max(100000).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
    actorId: z.string().min(1).max(100).optional(),
    entityType: z.enum(auditEntityTypes).optional(),
    entityId: z.string().min(1).max(200).optional(),
    operationId: z.string().min(1).max(100).optional(),
    action: z.enum(['INSERT', 'UPDATE', 'DELETE']).optional(),
    ...createdTimeFilterFields,
  })
  .refine(validCreatedTimeRange);

export type ActorSnapshot = { id: string; username: string; nickname: string };
export type RecordProvenance = {
  entityType: string;
  entityId: string;
  entityLabel: string;
  createdBy: ActorSnapshot | null;
  updatedBy: ActorSnapshot | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};
export type AuditEntry = {
  id: string;
  operationId: string;
  source: string;
  actorId: string | null;
  actorUsername: string | null;
  actorNickname: string | null;
  action: 'INSERT' | 'UPDATE' | 'DELETE';
  entityType: string;
  entityId: string;
  entityLabel: string;
  rootType: string;
  rootId: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  changedFields: string[];
  createdAt: string;
};
export type AuditPage = {
  items: AuditEntry[];
  total: number;
  actors: ActorSnapshot[];
  references: Record<string, string>;
};

export function auditReferenceLabel(references: AuditPage['references'], id: unknown) {
  if (typeof id !== 'string' || !Object.hasOwn(references, id)) return undefined;
  const label = references[id];
  return label && label !== id ? label : undefined;
}

export function auditObjectLabel(entry: AuditEntry, references: AuditPage['references']) {
  if (entry.entityLabel && entry.entityLabel !== entry.entityId) return entry.entityLabel;
  const snapshot = entry.after ?? entry.before;
  const label = (id: unknown) => auditReferenceLabel(references, id);
  if (entry.entityType === 'ProductSchemePrice') {
    const names = [label(snapshot?.productId), label(snapshot?.schemeId)].filter(Boolean);
    if (names.length) return names.join(' · ');
  }
  if (entry.entityType === 'PriceSchemeRevision') return label(snapshot?.schemeId);
  if (entry.entityType === 'MaterialPricingPublication') return label(snapshot?.groupId);
  return label(entry.rootId);
}
