import {
  normalizeFormula,
  parseFormula,
  variables,
  type Variable,
  type Variables,
} from './formula';

export const formulaRules = {
  base: { expression: '{base}', unit: null },
  markup: { expression: '{base} * (1 + {value}%)', unit: '%' },
  discount: { expression: '{base} * (1 - {value}%)', unit: '%' },
  surcharge: { expression: '{base} + {value}', unit: '¥' },
  reduction: { expression: '{base} - {value}', unit: '¥' },
  multiplier: { expression: '{base} * {value}', unit: '×' },
  fee: { expression: '{base} / (1 - {value}%)', unit: '%' },
} as const;

export type FormulaRule = keyof typeof formulaRules;
export type FormulaRuleInput = { base?: Variable; rule: FormulaRule; amount: string };
export const emptyRule: FormulaRuleInput = { rule: 'base', amount: '' };
export const ruleKeys = Object.keys(formulaRules) as FormulaRule[];
const decimalPattern = '\\d{1,16}(?:\\.\\d{1,8})?';
const decimalInput = new RegExp(`^${decimalPattern}$`);

export function ruleAmountError(rule: FormulaRule, amount: string) {
  if (!formulaRules[rule].unit || !amount.trim()) return null;
  const decimal = amount.trim().replace(/^\./, '0.');
  if (!decimalInput.test(decimal)) return 'ruleNumberError';
  if (rule === 'fee' && Number(decimal) >= 100) return 'feeRange';
  if (rule === 'discount' && Number(decimal) > 100) return 'discountRange';
  return null;
}

export function buildRuleFormula({ base, rule, amount }: FormulaRuleInput): string {
  if (!base) return '';
  const { expression, unit } = formulaRules[rule];
  const decimal = amount.trim().replace(/^\./, '0.');
  if (unit && (!decimal || ruleAmountError(rule, amount))) return '';
  return expression.replace('{base}', base).replace('{value}', decimal);
}

export function readRuleFormula(formula: string): FormulaRuleInput | null {
  if (!formula.trim()) return emptyRule;
  try {
    parseFormula(formula);
  } catch {
    return null;
  }
  const normalized = normalizeFormula(formula).replace(/\s/g, '');
  for (const rule of ruleKeys) {
    const pattern = formulaRules[rule].expression
      .replace(/\s/g, '')
      .replace(/[()*+]/g, '\\$&')
      .replace('{base}', `(${variables.join('|')})`)
      .replace('{value}', `(${decimalPattern})`);
    const match = normalized.match(new RegExp(`^${pattern}$`));
    if (!match) continue;
    const input = { base: match[1] as Variable, rule, amount: match[2] ?? '' };
    if (buildRuleFormula(input)) return input;
  }
  return null;
}

export const exampleValues: Variables = {
  cost: '80',
  costWithLabor: '100',
  quote: '120',
  direct: '200',
};
