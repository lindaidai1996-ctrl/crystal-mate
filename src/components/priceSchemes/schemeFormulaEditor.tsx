'use client';
import { Alert, Button, Collapse, Input, InputNumber, Select, Switch, Tabs } from 'antd';
import { useEffect, useRef, useState } from 'react';
import type { TextAreaRef } from 'antd/es/input/TextArea';
import { useTranslations } from 'next-intl';
import { apiFetch } from '@/lib/client-api';
import type { ProductPage } from '@/lib/client-types';
import { calculateScheme, parseFormula, variables } from '@/lib/price-schemes/formula';
import { buildRuleFormula, emptyRule, readRuleFormula } from '@/lib/price-schemes/formula-rules';
import type { PriceContext, SchemeInput } from '@/lib/price-schemes/contracts';
import { SchemeFormulaAssistant } from './schemeFormulaAssistant';
import { SchemeFormulaBuilder } from './schemeFormulaBuilder';
import { SchemeFormulaExample } from './schemeFormulaExample';
import css from './priceSchemes.module.css';

type EditorMode = 'guided' | 'assistant' | 'manual';
const previewInput: SchemeInput = {
  name: 'preview',
  formula: 'direct',
  rounding: 'CENT',
  common: false,
  position: 0,
};

export function SchemeFormulaEditor({
  value,
  disabled = false,
  onChange,
}: {
  value: SchemeInput;
  disabled?: boolean;
  onChange: (value: SchemeInput) => void;
}) {
  const t = useTranslations('priceSchemes');
  const formula = useRef<TextAreaRef>(null);
  const [mode, setMode] = useState<EditorMode>(() =>
    readRuleFormula(value.formula) ? 'guided' : 'manual',
  );
  const [rule, setRule] = useState(() => readRuleFormula(value.formula) ?? emptyRule);
  const [query, setQuery] = useState('');
  const [options, setOptions] = useState<Array<{ value: string; label: string }>>([]);
  const [productId, setProductId] = useState<string>();
  const [context, setContext] = useState<PriceContext>();
  const [searchFailed, setSearchFailed] = useState(false);
  const [contextFailed, setContextFailed] = useState(false);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      apiFetch<ProductPage>(`/api/products?pageSize=20&q=${encodeURIComponent(query)}`, {
        signal: controller.signal,
      })
        .then((page) => {
          if (controller.signal.aborted) return;
          setOptions(
            page.items.map((item) => ({ value: item.id, label: `${item.name} · ${item.code}` })),
          );
          setSearchFailed(false);
        })
        .catch(() => {
          if (!controller.signal.aborted) setSearchFailed(true);
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);
  useEffect(() => {
    if (!productId) return;
    const controller = new AbortController();
    // Fetch the variable context independently of the editable formula.
    apiFetch<{ context: PriceContext }>('/api/price-schemes/evaluate', {
      method: 'POST',
      signal: controller.signal,
      body: JSON.stringify({ productId, input: previewInput }),
    })
      .then((result) => {
        if (!controller.signal.aborted) setContext(result.context);
      })
      .catch(() => {
        if (!controller.signal.aborted) setContextFailed(true);
      });
    return () => controller.abort();
  }, [productId]);
  let syntax = false;
  try {
    parseFormula(value.formula);
    syntax = true;
  } catch {
    /* shown below */
  }
  const result = context
    ? calculateScheme(value.formula, value.rounding, context.values, context.applicable)
    : null;
  function insert(text: string) {
    const input = formula.current?.resizableTextArea?.textArea;
    const start = input?.selectionStart ?? value.formula.length,
      end = input?.selectionEnd ?? start;
    const updated = value.formula.slice(0, start) + text + value.formula.slice(end);
    if (updated.length > 1000) return;
    setRule(readRuleFormula(updated) ?? emptyRule);
    onChange({ ...value, formula: updated });
    requestAnimationFrame(() => {
      input?.focus();
      input?.setSelectionRange(start + text.length, start + text.length);
    });
  }
  return (
    <div className={css.stack}>
      <label className={css.label}>
        {t('name')}
        <Input
          value={value.name}
          maxLength={60}
          disabled={disabled}
          onChange={(event) => onChange({ ...value, name: event.target.value })}
        />
      </label>
      <section className={css.formulaWorkspace} aria-label={t('formula')}>
        <Tabs
          aria-label={t('formulaMode')}
          activeKey={mode}
          tabBarGutter={20}
          onChange={(key) => setMode(key as EditorMode)}
          items={[
            {
              key: 'guided',
              label: t('guidedMode'),
              disabled,
              children: (
                <SchemeFormulaBuilder
                  draft={rule}
                  customFormula={readRuleFormula(value.formula) === null}
                  disabled={disabled}
                  onChange={(draft) => {
                    setRule(draft);
                    onChange({ ...value, formula: buildRuleFormula(draft) });
                  }}
                />
              ),
            },
            {
              key: 'assistant',
              label: t('aiMode'),
              disabled,
              children: (
                <SchemeFormulaAssistant
                  formula={value.formula}
                  rounding={value.rounding}
                  disabled={disabled}
                  onApply={(draft) => {
                    const guided = readRuleFormula(draft.formula);
                    setRule(guided ?? emptyRule);
                    onChange({
                      ...value,
                      formula: draft.formula,
                      rounding: draft.rounding ?? value.rounding,
                    });
                    setMode(guided ? 'guided' : 'manual');
                  }}
                />
              ),
            },
            {
              key: 'manual',
              label: t('manualMode'),
              disabled,
              children: (
                <div className={css.stack}>
                  <div className={css.variables}>
                    {variables.map((key) => (
                      <Button
                        key={key}
                        size="small"
                        disabled={disabled}
                        onClick={() => insert(` ${key} `)}
                      >
                        {t(key)}
                      </Button>
                    ))}
                  </div>
                  <label className={css.label}>
                    {t('formula')}
                    <Input.TextArea
                      ref={formula}
                      disabled={disabled}
                      value={value.formula}
                      maxLength={1000}
                      autoSize={{ minRows: 2, maxRows: 8 }}
                      onChange={(event) => {
                        const updated = event.target.value;
                        setRule(readRuleFormula(updated) ?? emptyRule);
                        onChange({ ...value, formula: updated });
                      }}
                    />
                  </label>
                  <p className={css.muted}>{t('formulaHelp')}</p>
                </div>
              ),
            },
          ]}
        />
        <Collapse
          size="small"
          items={[
            {
              key: 'variables',
              label: t('variableGuide'),
              children: (
                <dl className={css.variableGuide}>
                  {variables.map((key) => (
                    <div key={key}>
                      <dt>
                        {t(key)} <code>{key}</code>
                      </dt>
                      <dd>{t(`variableDescriptions.${key}`)}</dd>
                    </div>
                  ))}
                </dl>
              ),
            },
          ]}
        />
        {syntax ? (
          <div className={css.formulaSummary} aria-live="polite">
            {mode !== 'manual' && (
              <div className={css.formulaValue}>
                <span>{t('currentFormula')}</span>
                <code className={css.formula}>{value.formula}</code>
              </div>
            )}
            {mode !== 'assistant' && (
              <SchemeFormulaExample formula={value.formula} rounding={value.rounding} />
            )}
          </div>
        ) : (
          !!value.formula.trim() && <Alert type="warning" message={t('SYNTAX')} />
        )}
      </section>
      <label className={css.label}>
        {t('rounding')}
        <Select
          aria-label={t('rounding')}
          value={value.rounding}
          disabled={disabled}
          onChange={(rounding) => onChange({ ...value, rounding })}
          options={(['CENT', 'YUAN_UP', 'TEN_UP'] as const).map((key) => ({
            value: key,
            label: t(key),
          }))}
        />
      </label>
      <div className={css.heading}>
        <label>
          {t('common')}{' '}
          <Switch
            disabled={disabled}
            checked={value.common}
            onChange={(common) => onChange({ ...value, common })}
          />
        </label>
        <label>
          {t('position')}{' '}
          <InputNumber
            disabled={disabled}
            min={0}
            max={9999}
            precision={0}
            value={value.position}
            onChange={(position) => onChange({ ...value, position: position ?? 0 })}
          />
        </label>
      </div>
      <p className={css.muted}>{t('commonHelp')}</p>
      <div className={css.preview}>
        <strong>{t('trial')}</strong>
        <Select
          aria-label={t('chooseProduct')}
          disabled={disabled}
          placeholder={t('chooseProduct')}
          showSearch
          filterOption={false}
          onSearch={setQuery}
          loading={loading}
          value={productId}
          options={options}
          onChange={(id) => {
            setContext(undefined);
            setContextFailed(false);
            setProductId(id);
          }}
        />
        {(searchFailed || contextFailed) && <Alert type="error" message={t('loadFailed')} />}
        {context && (
          <>
            <div className={css.stats}>
              {variables.map((key) => {
                const display = calculateScheme(key, 'CENT', context.values, context.applicable);
                return (
                  <span key={key}>
                    {t(key)}：
                    {display.error
                      ? t(display.error)
                      : `¥${(display.amountCents! / 100).toFixed(2)}`}
                  </span>
                );
              })}
            </div>
            <strong>
              {t('result')}：
              {result?.error
                ? t(result.error)
                : result?.amountCents == null
                  ? '—'
                  : `¥${(result.amountCents / 100).toFixed(2)}`}
            </strong>
          </>
        )}
      </div>
    </div>
  );
}
