'use client';

import { Alert, Button, Skeleton } from 'antd';
import { CheckOutlined } from '@ant-design/icons';
import { useTranslations } from 'next-intl';
import { useMaterialPricingGroups } from './materialPricingGroupsProvider';
import switcherStyles from './materialPricingGroupSwitcher.module.css';

const preferredGroupNames = new Set(['S925亮银', 'S925亮银配饰']);

export function MaterialPricingGroupSwitcher({
  selected,
  onChange,
}: {
  selected?: string;
  onChange: (id: string) => void;
}) {
  const t = useTranslations('materialPricing');
  const common = useTranslations('common');
  const { data, loading, failed, refreshGroups } = useMaterialPricingGroups();
  const groups = data.items;
  return (
    <section
      className={switcherStyles.section}
      aria-label={t('chooseGroup')}
      aria-busy={loading && !groups.length}
    >
      {failed && (
        <Alert
          type="error"
          showIcon
          message={t('loadError')}
          action={<Button onClick={refreshGroups}>{t('refresh')}</Button>}
        />
      )}
      <span className={switcherStyles.label}>{t('groupName')}</span>
      {loading && !groups.length ? (
        <div className={switcherStyles.options} role="status" aria-label={common('loading')}>
          {[120, 144, 112].map((width) => (
            <Skeleton.Button key={width} active style={{ width, height: 44 }} />
          ))}
        </div>
      ) : groups.length ? (
        <div className={switcherStyles.options} role="group" aria-label={t('chooseGroup')}>
          {[...groups]
            .sort((a, b) => {
              const aPreferred = Number(preferredGroupNames.has(a.name));
              const bPreferred = Number(preferredGroupNames.has(b.name));
              return bPreferred - aPreferred || a.name.localeCompare(b.name, 'zh-CN');
            })
            .map((group) => (
              <button
                key={group.id}
                type="button"
                aria-pressed={selected === group.id}
                onClick={() => onChange(group.id)}
              >
                <span>{group.name}</span>
                <CheckOutlined aria-hidden="true" className={switcherStyles.check} />
              </button>
            ))}
        </div>
      ) : null}
    </section>
  );
}
