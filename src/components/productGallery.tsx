'use client';

import { SchemePriceList } from './priceSchemes/schemePriceList';

import { formatCurrency } from '@/lib/format-money';

import { Tag } from 'antd';
import { RecordAuditSummary, useRecordProvenance } from './audit-history';
import type { PaginationProps } from 'antd';
import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Link } from '@/i18n/navigation';
import type { Product } from '@/lib/client-types';
import { CatalogGallery, CatalogGalleryImage } from './catalogGallery';
import { ProductInlineEdit, type ProductQuickEditChange } from './productInlineEdit';
import { TextTag } from './text-tag';
import { CatalogNote } from './catalogNote';
import { MobileDetails } from './responsive/mobileDetails';
import { ProductDiyEntry } from './productDiyEntry';
import catalogStyles from './productCatalog.module.css';
import galleryStyles from './productGallery.module.css';

export function ProductGallery({
  items,
  listPath,
  loading,
  pagination,
  renderActions,
  renderDetails,
  onQuickEdit,
  onOpenDiy,
}: {
  items: Product[];
  listPath: string;
  loading: boolean;
  pagination: PaginationProps;
  renderActions: (item: Product) => ReactNode;
  renderDetails?: (item: Product) => ReactNode;
  onQuickEdit: (item: Product, change: ProductQuickEditChange) => Promise<void>;
  onOpenDiy: (item: Product) => void;
}) {
  const { records: provenance, failed: auditFailed } = useRecordProvenance('Product', items);
  const t = useTranslations('products');
  const sources = useTranslations('productSources');
  const locale = useLocale();

  return (
    <CatalogGallery loading={loading} pagination={pagination} emptyDescription={t('empty')}>
      {items.map((item) => (
        <article key={item.id} className={`${catalogStyles.card} ${galleryStyles.card}`}>
          <CatalogGalleryImage images={item.images} name={item.name} soldOut={item.stock === 0} />
          <div className={galleryStyles.body}>
            <header className={galleryStyles.identity}>
              <Link
                className={galleryStyles.name}
                href={`${listPath}/${item.id}`}
                title={item.name}
              >
                {item.name}
              </Link>
              <div className={galleryStyles.subheading}>
                <div className={galleryStyles.meta}>
                  <span className={galleryStyles.code}>{item.code}</span>
                  <span>{item.category.name}</span>
                  {item.origin && <span>{sources(item.origin)}</span>}
                </div>
                <Tag bordered={false} className={galleryStyles.publication}>
                  {item.published ? t('published') : t('unpublished')}
                </Tag>
              </div>
            </header>
            <div className={galleryStyles.pricing}>
              <dl className={galleryStyles.metrics}>
                <div className={galleryStyles.metric}>
                  <dt>{t('price')}</dt>
                  <dd className={galleryStyles.money}>
                    <ProductInlineEdit
                      product={item}
                      field="price"
                      onSave={(change) => onQuickEdit(item, change)}
                    >
                      {formatCurrency(item.priceCents / 100, locale)}
                    </ProductInlineEdit>
                  </dd>
                </div>
                <div className={galleryStyles.metric}>
                  <dt>{t('stockQuantity')}</dt>
                  <dd className={galleryStyles.stock}>
                    <ProductInlineEdit
                      product={item}
                      field="stock"
                      onSave={(change) => onQuickEdit(item, change)}
                    >
                      {item.stock}
                    </ProductInlineEdit>
                  </dd>
                </div>
              </dl>
              <SchemePriceList prices={item.schemePrices} />
            </div>
            <ProductDiyEntry product={item} onOpen={onOpenDiy} className={galleryStyles.diy} />
            {(item.tags.length > 0 || item.description.trim() || renderDetails) && (
              <div className={galleryStyles.details}>
                <MobileDetails>
                  {!!item.tags.length && (
                    <div className="product-tags">
                      {item.tags.map((tag) => (
                        <TextTag key={tag.id} text={tag.name} />
                      ))}
                    </div>
                  )}
                  <CatalogNote text={item.description} />
                  {renderDetails && (
                    <div className={galleryStyles.specifications}>{renderDetails(item)}</div>
                  )}
                </MobileDetails>
              </div>
            )}
            <div className={galleryStyles.audit}>
              <RecordAuditSummary
                entityType="Product"
                entityId={item.id}
                record={provenance[item.id]}
                failed={auditFailed}
              />
            </div>
            <footer className={galleryStyles.footer}>{renderActions(item)}</footer>
          </div>
        </article>
      ))}
    </CatalogGallery>
  );
}
