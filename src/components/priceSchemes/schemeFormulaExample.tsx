import { useFormatter, useTranslations } from 'next-intl';
import {
  calculateScheme,
  FormulaFailure,
  parseFormula,
  type Rounding,
  type Variable,
} from '@/lib/price-schemes/formula';
import { exampleValues } from '@/lib/price-schemes/formula-rules';
import css from './priceSchemes.module.css';

export function SchemeFormulaExample({
  formula,
  rounding,
}: {
  formula: string;
  rounding: Rounding;
}) {
  const t = useTranslations('priceSchemes');
  const format = useFormatter();
  let dependencies: Variable[];
  try {
    ({ dependencies } = parseFormula(formula));
  } catch (error) {
    if (!(error instanceof FormulaFailure)) throw error;
    return null;
  }
  const result = calculateScheme(formula, rounding, exampleValues);
  const money = (value: number) => format.number(value, { style: 'currency', currency: 'CNY' });
  return (
    <div className={css.example}>
      <span>
        {t('sampleHeading')}
        {dependencies.map((key) => (
          <span key={key} className={css.sampleValue}>
            {t('sampleValue', { base: t(key), amount: money(Number(exampleValues[key])) })}
          </span>
        ))}
      </span>
      <strong>
        {result.amountCents === null
          ? t(result.error ?? 'SYNTAX')
          : t('sampleResult', { amount: money(result.amountCents / 100) })}
      </strong>
    </div>
  );
}
