'use client';

import { useState } from 'react';
import { Alert, Button, Input, Space } from 'antd';
import { ResponsiveDrawer } from '@/components/responsive/responsiveDialog';
import { weddingAdminNoteLimit } from '@/lib/wedding/shared';
import { sendWeddingEdit, type RequestWeddingEditAccess } from './guest-edit-access';

export type WeddingGuestNoteTarget = { id: string; name: string; adminNote: string };

export function WeddingGuestNoteDrawer({
  guest,
  requestEditAccess,
  onClose,
  onSaved,
}: {
  guest: WeddingGuestNoteTarget;
  requestEditAccess: RequestWeddingEditAccess;
  onClose: () => void;
  onSaved: (note: string) => void;
}) {
  const [note, setNote] = useState(guest.adminNote);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function save() {
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      const response = await sendWeddingEdit(requestEditAccess, 'PATCH', {
        id: guest.id,
        adminNote: note,
        expectedAdminNote: guest.adminNote,
      });
      if (!response) return;
      if (response.status === 429) {
        setError('操作有些频繁，请一分钟后再试。');
        return;
      }
      if (response.status === 409) {
        setError('这份备注已被修改，或回执已删除。请刷新名单后重新编辑。');
        return;
      }
      if (!response.ok) throw new Error('Unable to save note');
      const { adminNote } = (await response.json()) as { adminNote: string };
      onSaved(adminNote);
    } catch {
      setError('备注保存失败，请重试。');
    } finally {
      setSaving(false);
    }
  }

  return (
    <ResponsiveDrawer
      open
      placement="right"
      width="min(460px, 100vw)"
      title={`管理员备注 · ${guest.name}`}
      closable={!saving}
      keyboard={!saving}
      maskClosable={false}
      onClose={() => !saving && onClose()}
      footer={
        <Space style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button disabled={saving} onClick={onClose}>
            取消
          </Button>
          <Button
            type="primary"
            loading={saving}
            disabled={note.trim() === guest.adminNote || note.length > weddingAdminNoteLimit}
            onClick={save}
          >
            保存
          </Button>
        </Space>
      }
    >
      <Space direction="vertical" size={16} style={{ width: '100%' }}>
        <Input.TextArea
          aria-label="管理员备注"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          autoSize={{ minRows: 5, maxRows: 14 }}
          count={{ show: true, max: weddingAdminNoteLimit }}
          disabled={saving}
        />
        {error && <Alert type="error" message={error} showIcon />}
      </Space>
    </ResponsiveDrawer>
  );
}
