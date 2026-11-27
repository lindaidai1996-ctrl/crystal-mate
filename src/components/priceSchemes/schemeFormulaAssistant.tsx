import { SendOutlined } from '@ant-design/icons';
import { Alert, Button, Input, Spin } from 'antd';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { apiFetch, ClientApiError } from '@/lib/client-api';
import {
  formulaAssistantMessageLimit,
  formulaAssistantReplySchema,
  formulaAssistantRequestLimit,
  formulaAssistantTurnLimit,
  type FormulaAssistantInput,
  type FormulaProposal,
} from '@/lib/price-schemes/formula-assistant-contract';
import { type Rounding } from '@/lib/price-schemes/formula';
import { SchemeFormulaExample } from './schemeFormulaExample';
import css from './priceSchemes.module.css';

export function SchemeFormulaAssistant({
  formula,
  rounding,
  disabled,
  onApply,
}: {
  formula: string;
  rounding: Rounding;
  disabled: boolean;
  onApply: (draft: FormulaProposal) => void;
}) {
  const t = useTranslations('priceSchemes');
  const locale = useLocale();
  const [history, setHistory] = useState<FormulaAssistantInput['history']>([]);
  const [input, setInput] = useState('');
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  const active = useRef<AbortController>(null);
  const conversation = useRef<HTMLDivElement>(null);
  const limitReached = history.length >= formulaAssistantTurnLimit;
  const canSend = !disabled && !pending && !limitReached;
  const existingPrompt = formula ? t('aiReviseExisting', { formula }) : '';

  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => {
    if (conversation.current) conversation.current.scrollTop = conversation.current.scrollHeight;
  }, [history, pending]);

  function reset() {
    active.current?.abort();
    active.current = null;
    setHistory([]);
    setInput('');
    setPending('');
    setError('');
  }

  async function send(text: string) {
    const message = text.trim();
    if (!canSend || active.current || !message || message.length > formulaAssistantMessageLimit)
      return;
    const body = JSON.stringify({ locale, history, message });
    if (new TextEncoder().encode(body).byteLength > formulaAssistantRequestLimit) {
      setInput(message);
      setError(t('aiLimit'));
      return;
    }
    const controller = new AbortController();
    active.current = controller;
    setPending(message);
    setInput('');
    setError('');
    try {
      const result = await apiFetch<unknown>('/api/price-schemes/formula-assistant', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'x-assistant-privacy': 'off' },
        body,
      });
      if (controller.signal.aborted) return;
      const reply = formulaAssistantReplySchema.parse(result);
      setHistory([...history, { message, reply }]);
    } catch (failure) {
      if (controller.signal.aborted) return;
      const code = failure instanceof ClientApiError ? failure.code : undefined;
      setInput(message);
      setError(
        code === 'FORMULA_AI_NOT_CONFIGURED'
          ? t('aiNotConfigured')
          : code === 'FORMULA_AI_RATE_LIMIT'
            ? t('aiRateLimit')
            : code === 'INPUT_TOO_LARGE'
              ? t('aiLimit')
              : t('aiFailed'),
      );
    } finally {
      if (active.current === controller) {
        active.current = null;
        setPending('');
      }
    }
  }

  return (
    <div className={css.stack}>
      <div className={css.aiHeader}>
        <p className={css.muted}>{t('aiHelp')}</p>
        {(!!history.length || !!pending || !!input) && (
          <Button size="small" type="text" disabled={disabled} onClick={reset}>
            {t('aiReset')}
          </Button>
        )}
      </div>
      {!history.length && !pending ? (
        <div className={css.variables}>
          <Button size="small" disabled={disabled} onClick={() => setInput(t('aiStarter'))}>
            {t('aiStarter')}
          </Button>
          {!!existingPrompt && existingPrompt.length <= formulaAssistantMessageLimit && (
            <Button size="small" disabled={disabled} onClick={() => setInput(existingPrompt)}>
              {t('aiUseExisting')}
            </Button>
          )}
        </div>
      ) : (
        <div className={css.conversation} ref={conversation} role="log" aria-label={t('aiMode')}>
          {history.map(({ message, reply }, index) => {
            const latest = index === history.length - 1;
            return (
              <div key={index} className={css.stack}>
                <p className={css.userMessage}>{message}</p>
                <div className={css.assistantMessage}>
                  <p>{reply.text}</p>
                  {latest && reply.kind === 'question' && !!reply.options.length && (
                    <div className={css.variables}>
                      {[...new Set(reply.options)].map((option) => (
                        <Button key={option} disabled={!canSend} onClick={() => void send(option)}>
                          {option}
                        </Button>
                      ))}
                    </div>
                  )}
                  {reply.kind === 'proposal' && (
                    <>
                      <code className={css.formula}>{reply.formula}</code>
                      {reply.rounding && <small>{t(reply.rounding)}</small>}
                      {latest && (
                        <>
                          <SchemeFormulaExample
                            formula={reply.formula}
                            rounding={reply.rounding ?? rounding}
                          />
                          <Button
                            type="primary"
                            disabled={disabled || !!pending}
                            onClick={() => onApply(reply)}
                          >
                            {t('aiApply')}
                          </Button>
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
          {pending && (
            <>
              <p className={css.userMessage}>{pending}</p>
              <div className={css.assistantMessage}>
                <div className={css.thinking}>
                  <Spin size="small" /> {t('aiThinking')}
                </div>
              </div>
            </>
          )}
        </div>
      )}
      {error && <Alert type="error" message={error} />}
      {limitReached && <Alert type="info" message={t('aiLimit')} />}
      <div className={css.composer}>
        <Input.TextArea
          aria-label={t('aiPrompt')}
          placeholder={t('aiPrompt')}
          disabled={!canSend}
          autoSize={{ minRows: 2, maxRows: 4 }}
          maxLength={formulaAssistantMessageLimit}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onPressEnter={(event) => {
            if (event.shiftKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            void send(input);
          }}
        />
        <Button
          type="primary"
          loading={!!pending}
          disabled={!canSend || !input.trim()}
          icon={<SendOutlined aria-hidden />}
          onClick={() => void send(input)}
        >
          {t('aiSend')}
        </Button>
      </div>
    </div>
  );
}
