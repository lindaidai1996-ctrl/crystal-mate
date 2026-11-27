import { Alert, Input, Select } from 'antd';
import { useTranslations } from 'next-intl';
import { variables } from '@/lib/price-schemes/formula';
import {
  formulaRules,
  ruleAmountError,
  ruleKeys,
  type FormulaRuleInput,
} from '@/lib/price-schemes/formula-rules';
import css from './priceSchemes.module.css';

export function SchemeFormulaBuilder({
  draft,
  customFormula,
  disabled,
  onChange,
}: {
  draft: FormulaRuleInput;
  customFormula: boolean;
  disabled: boolean;
  onChange: (draft: FormulaRuleInput) => void;
}) {
  const t = useTranslations('priceSchemes');
  const unit = formulaRules[draft.rule].unit;
  const error = ruleAmountError(draft.rule, draft.amount);

  return (
    <div className={css.stack}>
      {customFormula && <Alert type="info" message={t('customFormula')} />}
      <div className={css.ruleFields}>
        <div className={css.label}>
          <span>{t('ruleBase')}</span>
          <Select
            aria-label={t('ruleBase')}
            placeholder={t('chooseBase')}
            value={draft.base}
            disabled={disabled}
            options={variables.map((key) => ({ value: key, label: t(key) }))}
            onChange={(base) => onChange({ ...draft, base })}
          />
        </div>
        <div className={css.label}>
          <span>{t('ruleOperation')}</span>
          <Select
            aria-label={t('ruleOperation')}
            value={draft.rule}
            disabled={disabled}
            options={ruleKeys.map((rule) => ({ value: rule, label: t(`rules.${rule}`) }))}
            onChange={(rule) => onChange({ ...draft, rule })}
          />
        </div>
        {unit && (
          <label className={css.label}>
            {t('ruleAmount')}
            <Input
              inputMode="decimal"
              disabled={disabled}
              status={error ? 'error' : undefined}
              value={draft.amount}
              onChange={(event) => onChange({ ...draft, amount: event.target.value })}
              suffix={unit}
            />
          </label>
        )}
      </div>
      {draft.rule === 'fee' && <p className={css.muted}>{t('feeHelp')}</p>}
      {error && <Alert type="warning" message={t(error)} />}
    </div>
  );
}
