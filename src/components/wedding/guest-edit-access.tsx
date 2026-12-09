'use client';

import { useId, useState } from 'react';
import { Alert, Form, Input, Modal } from 'antd';

export type RequestWeddingEditAccess = (expired?: boolean) => Promise<boolean>;

export function hasCurrentWeddingEditAccess(expiresAt: number) {
  return expiresAt > Date.now();
}

export async function sendWeddingEdit(
  requestAccess: RequestWeddingEditAccess,
  method: 'PATCH' | 'DELETE',
  body: object,
) {
  if (!(await requestAccess())) return null;
  const send = () =>
    fetch('/api/wedding/rsvps', {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  const response = await send();
  if (response.status !== 401) return response;
  return (await requestAccess(true)) ? send() : null;
}

export function WeddingGuestEditAccessDialog({
  onClose,
  onVerified,
}: {
  onClose: () => void;
  onVerified: (expiresAt: number) => void;
}) {
  const formId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function unlock({ password }: { password: string }) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/wedding/rsvps?action=unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const result = await response.json();
      if (response.ok) {
        onVerified(result.expiresAt);
      } else if (result.error === 'INVALID_EDIT_PASSWORD') {
        setError('密码不正确，请重试。');
      } else if (result.error === 'TOO_MANY_REQUESTS') {
        setError('验证次数过多，请一分钟后再试。');
      } else if (result.error === 'EDIT_PASSWORD_NOT_CONFIGURED') {
        setError('服务端尚未配置编辑密码。');
      } else {
        setError('暂时无法验证，请重试。');
      }
    } catch {
      setError('暂时无法验证，请重试。');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      title="验证编辑密码"
      okText="验证"
      cancelText="取消"
      confirmLoading={busy}
      okButtonProps={{ htmlType: 'submit', form: formId }}
      cancelButtonProps={{ disabled: busy }}
      closable={!busy}
      keyboard={!busy}
      maskClosable={false}
      zIndex={1100}
      onCancel={onClose}
    >
      <p>验证成功后，此浏览器 7 天内可以直接编辑。</p>
      <Form<{ password: string }> id={formId} layout="vertical" onFinish={unlock} disabled={busy}>
        <Form.Item
          name="password"
          label="编辑密码"
          rules={[{ required: true, pattern: /^\d{6}$/, message: '请输入六位编辑密码' }]}
        >
          <Input.Password inputMode="numeric" maxLength={6} autoComplete="off" autoFocus />
        </Form.Item>
        {error && <Alert type="error" message={error} showIcon />}
      </Form>
    </Modal>
  );
}
