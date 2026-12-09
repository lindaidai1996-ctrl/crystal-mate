'use client';

import { useState } from 'react';
import { Alert, Modal } from 'antd';
import { sendWeddingEdit, type RequestWeddingEditAccess } from './guest-edit-access';

export function WeddingGuestDeleteDialog({
  guest,
  requestEditAccess,
  onCancel,
  onDeleted,
}: {
  guest: { id: string; name: string };
  requestEditAccess: RequestWeddingEditAccess;
  onCancel: () => void;
  onDeleted: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function remove() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const response = await sendWeddingEdit(requestEditAccess, 'DELETE', { id: guest.id });
      if (!response) return;
      if (response.ok) {
        onDeleted();
        return;
      }
      if (response.status === 429) setError('操作有些频繁，请一分钟后再试。');
      else setError('暂时无法删除回执，请重试。');
    } catch {
      setError('暂时无法删除回执，请重试。');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      title="确认删除宾客回执"
      okText="确认删除"
      cancelText="取消"
      confirmLoading={busy}
      okButtonProps={{ danger: true }}
      cancelButtonProps={{ disabled: busy }}
      closable={!busy}
      keyboard={!busy}
      maskClosable={false}
      onCancel={onCancel}
      onOk={remove}
    >
      <p>将删除「{guest.name}」的回执，并扣除其出席人数。删除后无法恢复。</p>
      {error && <Alert type="error" message={error} showIcon />}
    </Modal>
  );
}
