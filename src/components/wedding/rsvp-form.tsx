'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { normalizeWeddingName, weddingEvents, type WeddingReceipt } from '@/lib/wedding/shared';
import { createEditCode, readSavedEditCode, saveEditCode } from './storage';
import weddingStyles from './wedding.module.css';
import formStyles from './rsvp.module.css';

type Draft = {
  name: string;
  jiangxi: boolean;
  hubei: boolean;
  jiangxiGuests: string;
  hubeiGuests: string;
  notes: string;
};
type Conflict = { version: number; canUpdate: boolean; changed?: boolean };
const emptyDraft: Draft = {
  name: '',
  jiangxi: false,
  hubei: false,
  jiangxiGuests: '1',
  hubeiGuests: '1',
  notes: '',
};
const draftKey = 'wedding-rsvp-draft';
const editInOriginalBrowser = '请在最初提交回执的浏览器中修改，或联系婚礼主办方。';

export function WeddingRsvpForm({ onBack }: { onBack: () => void }) {
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [restored, setRestored] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [conflict, setConflict] = useState<Conflict | null>(null);
  const [receipt, setReceipt] = useState<WeddingReceipt | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const pendingCodes = useRef(new Map<string, string>());

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const saved: Partial<Draft> = JSON.parse(localStorage.getItem(draftKey) ?? '{}');
        const next = { ...emptyDraft };
        for (const key of Object.keys(emptyDraft) as (keyof Draft)[]) {
          if (typeof saved[key] === typeof emptyDraft[key])
            Object.assign(next, { [key]: saved[key] });
        }
        setDraft(next);
      } catch {
        /* A damaged or unavailable local draft does not prevent RSVP. */
      }
      setRestored(true);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!restored || receipt) return;
    try {
      localStorage.setItem(draftKey, JSON.stringify(draft));
    } catch {
      /* Keep the current form in memory. */
    }
  }, [draft, restored, receipt]);

  useEffect(() => {
    if (conflict) dialog.current?.showModal();
    else dialog.current?.close();
  }, [conflict]);

  function change<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
    setError('');
  }

  async function submit(confirmUpdate = false) {
    if (busy || (confirmUpdate && !conflict?.canUpdate)) return;
    if (!draft.jiangxi && !draft.hubei) {
      setError('请至少选择一场婚宴。');
      return;
    }
    if (!draft.name.trim()) {
      setError('请填写出席者姓名。');
      return;
    }
    const counts = [
      draft.jiangxi ? draft.jiangxiGuests : null,
      draft.hubei ? draft.hubeiGuests : null,
    ];
    if (
      counts.some(
        (value) =>
          value !== null &&
          (!/^\d+$/.test(value) || Number(value) < 1 || Number(value) > 2147483647),
      )
    ) {
      setError('请填写有效的总出席人数，人数需要是大于 0 的整数。');
      return;
    }
    setError('');
    setBusy(true);
    try {
      const normalizedName = normalizeWeddingName(draft.name);
      const editCode =
        pendingCodes.current.get(normalizedName) ||
        readSavedEditCode(draft.name) ||
        createEditCode();
      pendingCodes.current.set(normalizedName, editCode);
      // Save before sending, so a lost network response cannot lose a newly created receipt's credential.
      if (!confirmUpdate) saveEditCode(draft.name, editCode);
      const response = await fetch('/api/wedding/rsvps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: draft.name,
          jiangxiGuests: draft.jiangxi ? Number(draft.jiangxiGuests) : null,
          hubeiGuests: draft.hubei ? Number(draft.hubeiGuests) : null,
          notes: draft.notes,
          editCode,
          confirmUpdate,
          ...(confirmUpdate ? { expectedVersion: conflict?.version } : {}),
        }),
      });
      const result = await response.json();
      if (response.status === 409 && ['ALREADY_EXISTS', 'VERSION_CHANGED'].includes(result.error)) {
        setConflict({
          version: result.version,
          canUpdate: result.canUpdate === true && Number.isSafeInteger(result.version),
          changed: result.error === 'VERSION_CHANGED',
        });
        return;
      }
      if (!response.ok) {
        if (result.error === 'INVALID_EDIT_CODE') {
          setConflict((current) => current && { ...current, canUpdate: false, changed: false });
          return;
        }
        const messages: Record<string, string> = {
          TOO_MANY_REQUESTS: '提交有些频繁，请一分钟后再试。',
          INVALID_INPUT: '请检查姓名、人数和备注，姓名最多 80 字，备注最多 2000 字。',
          RECEIPT_NOT_FOUND: '原回执已不存在，请返回表单重新提交。',
        };
        setError(messages[result.error] ?? '暂时没有提交成功，你填写的内容已保留，请稍后重试。');
        return;
      }
      saveEditCode(draft.name, editCode);
      setReceipt(result.receipt);
      setConflict(null);
      try {
        localStorage.removeItem(draftKey);
      } catch {
        /* Receipt was already saved on the server. */
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setError('网络暂时没有回应，你填写的内容已保留。请重试，我们会检查是否已收到。');
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void submit();
  }

  if (receipt)
    return (
      <section className={formStyles.success} aria-live="polite">
        <h1>席位给你留好了。</h1>
        <p>{receipt.name}，你的出席回执已经收好。</p>
        <div className={formStyles.receipt}>
          {weddingEvents.map((event) => {
            const count = event.id === 'jiangxi' ? receipt.jiangxiGuests : receipt.hubeiGuests;
            return (
              count !== null && (
                <p key={event.id}>
                  <span>
                    {event.title}
                    <small>{event.date} · 11:28</small>
                  </span>
                  <strong>{count} 位</strong>
                </p>
              )
            );
          })}
          {receipt.notes && <div className={formStyles.receiptNote}>{receipt.notes}</div>}
        </div>
        <button type="button" className={weddingStyles.primaryButton} onClick={onBack}>
          查看婚宴安排
        </button>
        <button
          type="button"
          className={weddingStyles.textButton}
          onClick={() => {
            setReceipt(null);
            setError('');
          }}
        >
          修改我的回执
        </button>
      </section>
    );

  return (
    <section className={formStyles.formSection}>
      <button className={weddingStyles.backButton} type="button" onClick={onBack}>
        ← 婚宴安排
      </button>
      <h1>出席回执</h1>
      <form onSubmit={handleSubmit}>
        <fieldset disabled={busy || !restored} className={formStyles.fields}>
          <label className={formStyles.field}>
            出席者姓名 <span>必填</span>
            <input
              name="name"
              autoComplete="name"
              required
              maxLength={80}
              value={draft.name}
              onChange={(event) => change('name', event.target.value)}
              placeholder="请留下你的名字"
            />
          </label>
          <fieldset className={formStyles.eventFields}>
            <legend>
              想来哪一场 <span>可同时参加两场</span>
            </legend>
            {weddingEvents.map((event) => {
              const countKey = event.id === 'jiangxi' ? 'jiangxiGuests' : 'hubeiGuests';
              return (
                <div
                  key={event.id}
                  className={`${formStyles.eventChoice} ${draft[event.id] ? formStyles.selected : ''}`}
                >
                  <label className={formStyles.eventCheck}>
                    <input
                      type="checkbox"
                      checked={draft[event.id]}
                      onChange={(changeEvent) => change(event.id, changeEvent.target.checked)}
                    />
                    <span>
                      <strong>{event.title}</strong>
                      <small>{event.date} · 11:28</small>
                      <small>{event.place}</small>
                    </span>
                  </label>
                  {draft[event.id] && (
                    <label className={formStyles.countField}>
                      总出席人数（含小孩）
                      <input
                        aria-label={`${event.title}总出席人数（含小孩）`}
                        type="number"
                        inputMode="numeric"
                        required
                        min="1"
                        step="1"
                        value={draft[countKey]}
                        onChange={(changeEvent) => change(countKey, changeEvent.target.value)}
                      />
                      <span>位</span>
                    </label>
                  )}
                </div>
              );
            })}
          </fieldset>
          <label className={formStyles.field}>
            忌口或其他需求 <span>选填</span>
            <textarea
              rows={3}
              maxLength={2000}
              value={draft.notes}
              onChange={(event) => change('notes', event.target.value)}
              placeholder="有需要我们留意的事，尽管告诉我们"
            />
          </label>
          {error && !conflict && (
            <p className={formStyles.error} role="alert">
              {error}
            </p>
          )}
          <button className={weddingStyles.primaryButton} type="submit">
            {busy ? '正在送出回执…' : '送出我的回执'} <span aria-hidden="true">↗</span>
          </button>
        </fieldset>
      </form>
      <dialog
        ref={dialog}
        className={formStyles.dialog}
        onCancel={(event) => {
          if (busy) event.preventDefault();
          else {
            setConflict(null);
            setError('');
          }
        }}
        aria-labelledby="duplicate-title"
      >
        <h2 id="duplicate-title">
          {conflict?.changed ? '这份回执刚刚更新过' : '这个姓名已有回执'}
        </h2>
        <p>{conflict?.canUpdate ? '是否用本次填写的内容更新回执？' : editInOriginalBrowser}</p>
        {conflict?.canUpdate && (
          <p className={formStyles.confirmNote}>确认后，出席场次、人数和备注将以本次填写为准。</p>
        )}
        {error && conflict && (
          <p className={formStyles.error} role="alert">
            {error}
          </p>
        )}
        <div className={formStyles.dialogActions}>
          <button
            className={conflict?.canUpdate ? weddingStyles.textButton : weddingStyles.primaryButton}
            type="button"
            disabled={busy}
            onClick={() => {
              setConflict(null);
              setError('');
            }}
          >
            {conflict?.canUpdate ? '先不更新' : '知道了'}
          </button>
          {conflict?.canUpdate && (
            <button
              className={weddingStyles.primaryButton}
              type="button"
              disabled={busy}
              onClick={() => void submit(true)}
            >
              {busy ? '正在更新…' : '确认更新'}
            </button>
          )}
        </div>
      </dialog>
    </section>
  );
}
