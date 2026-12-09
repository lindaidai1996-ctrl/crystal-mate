'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Button, ConfigProvider, Select } from 'antd';
import { uiTheme } from '@/lib/ui-theme';
import {
  weddingEvents,
  weddingGuestSides,
  type WeddingGuestSide,
  type WeddingList,
} from '@/lib/wedding/shared';
import weddingStyles from './wedding.module.css';
import listStyles from './guest-list.module.css';
import { WeddingGuestDeleteDialog } from './guest-delete-dialog';
import {
  hasCurrentWeddingEditAccess,
  sendWeddingEdit,
  WeddingGuestEditAccessDialog,
} from './guest-edit-access';
import { WeddingGuestNoteDrawer, type WeddingGuestNoteTarget } from './guest-note-drawer';

const sideFilterOptions = [
  { value: 'all', label: '全部归属' },
  ...weddingGuestSides,
  { value: 'unassigned', label: '未分类' },
];
const eventFilterOptions = [
  { value: 'all', label: '全部场次' },
  { value: 'jiangxi', label: '江西' },
  { value: 'hubei', label: '湖北' },
];
const guestSideOptions = [{ value: '', label: '未分类' }, ...weddingGuestSides];
const guestListTheme = { ...uiTheme, token: { ...uiTheme.token, motion: false } };
const selectClassNames = { popup: { root: listStyles.selectPopup } };

export function WeddingGuestList({ initialEditExpiresAt }: { initialEditExpiresAt: number }) {
  return (
    <ConfigProvider theme={guestListTheme}>
      <WeddingGuestListContent initialEditExpiresAt={initialEditExpiresAt} />
    </ConfigProvider>
  );
}

function WeddingGuestListContent({ initialEditExpiresAt }: { initialEditExpiresAt: number }) {
  const [event, setEvent] = useState('all');
  const [side, setSide] = useState('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [data, setData] = useState<WeddingList | null>(null);
  const [loaded, setLoaded] = useState<{ filters: string; revision: number } | null>(null);
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [saveError, setSaveError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [noteTarget, setNoteTarget] = useState<WeddingGuestNoteTarget | null>(null);
  const [askingForPassword, setAskingForPassword] = useState(false);
  const editExpiresAt = useRef(initialEditExpiresAt);
  const pendingAccess = useRef<Promise<boolean> | null>(null);
  const resolveAccess = useRef<((granted: boolean) => void) | null>(null);
  const filterKey = JSON.stringify([event, side, query, page]);
  const changingFilters = loaded?.filters !== filterKey;
  const loading = changingFilters || loaded?.revision !== refresh;
  const filtered = query.trim() || event !== 'all' || side !== 'all';

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams({
          event,
          side,
          q: query,
          page: String(page),
          includeAdminNotes: '1',
        });
        const response = await fetch(`/api/wedding/rsvps?${params}`, {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        if (!response.ok) throw new Error('List unavailable');
        const result: WeddingList = await response.json();
        if (!controller.signal.aborted) {
          setData(result);
          setError('');
          setLoaded({ filters: filterKey, revision: refresh });
        }
      } catch {
        if (!controller.signal.aborted) {
          setError('暂时无法读取出席名单，请重试。');
          setLoaded({ filters: filterKey, revision: refresh });
        }
      }
    }, 200);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [event, side, query, page, filterKey, refresh]);

  function requestEditAccess(expired = false) {
    if (expired) editExpiresAt.current = 0;
    if (hasCurrentWeddingEditAccess(editExpiresAt.current)) return Promise.resolve(true);
    if (!pendingAccess.current) {
      pendingAccess.current = new Promise<boolean>((resolve) => {
        resolveAccess.current = resolve;
      });
      setAskingForPassword(true);
    }
    return pendingAccess.current;
  }

  function finishEditAccess(expiresAt = 0) {
    editExpiresAt.current = expiresAt;
    const resolve = resolveAccess.current;
    resolveAccess.current = null;
    pendingAccess.current = null;
    setAskingForPassword(false);
    if (expiresAt) setRefresh((value) => value + 1);
    resolve?.(Boolean(expiresAt));
  }

  async function saveGuestSide(id: string, name: string, guestSide: WeddingGuestSide | null) {
    setSavingId(id);
    setSaveError('');
    try {
      const response = await sendWeddingEdit(requestEditAccess, 'PATCH', { id, guestSide });
      if (!response) return;
      if (response.status === 429) {
        setSaveError('操作有些频繁，请一分钟后再试。');
        return;
      }
      if (!response.ok) throw new Error('Update failed');
      setData(
        (current) =>
          current && {
            ...current,
            items: current.items.map((item) => (item.id === id ? { ...item, guestSide } : item)),
          },
      );
      setRefresh((value) => value + 1);
    } catch {
      setSaveError(`「${name}」的归属保存失败，请重新选择。`);
    } finally {
      setSavingId(null);
    }
  }

  async function openNoteEditor(item: WeddingList['items'][number]) {
    if (!(await requestEditAccess())) return;
    try {
      const params = new URLSearchParams({ id: item.id, includeAdminNotes: '1' });
      const response = await fetch(`/api/wedding/rsvps?${params}`, { cache: 'no-store' });
      if (!response.ok) throw new Error('Unable to read note');
      const { items } = (await response.json()) as WeddingList;
      const adminNote = items[0]?.adminNote;
      if (adminNote === undefined) throw new Error('Note unavailable');
      setSaveError('');
      setNoteTarget({ id: item.id, name: item.name, adminNote });
    } catch {
      setSaveError(`暂时无法读取「${item.name}」的管理员备注，请刷新名单后重试。`);
    }
  }

  return (
    <main className={`${weddingStyles.paperPage} ${listStyles.page}`}>
      <header className={`${weddingStyles.pageHeader} ${listStyles.header}`}>
        <Link href="/wedding">我们的婚礼</Link>
      </header>
      <section className={`${weddingStyles.paperBody} ${listStyles.body}`}>
        <div className={listStyles.heading}>
          <h1>宾客名单</h1>
          <button
            type="button"
            className={weddingStyles.textButton}
            onClick={() => setRefresh((value) => value + 1)}
            disabled={loading}
          >
            {loading ? '读取中…' : '刷新名单'}
          </button>
        </div>
        <div className={listStyles.summaries}>
          {weddingEvents.map((item) => (
            <div key={item.id}>
              <h2>{item.title}</h2>
              <p>
                <span>
                  <strong>{data ? data.summary[item.id].guests : '—'}</strong> 位出席
                </span>
                <span className={listStyles.replyCount}>
                  {data ? data.summary[item.id].replies : '—'} 份回执
                </span>
              </p>
              <small>{item.date} · 11:28</small>
            </div>
          ))}
        </div>
        <div className={listStyles.toolbar} role="group" aria-label="筛选宾客">
          <Select
            id="wedding-guest-side-filter"
            className={listStyles.filterSelect}
            classNames={selectClassNames}
            aria-label="按宾客归属筛选"
            value={side}
            options={sideFilterOptions}
            onChange={(value) => {
              setSide(value);
              setPage(1);
            }}
          />
          <Select
            id="wedding-event-filter"
            className={listStyles.filterSelect}
            classNames={selectClassNames}
            aria-label="按婚宴场次筛选"
            value={event}
            options={eventFilterOptions}
            onChange={(value) => {
              setEvent(value);
              setPage(1);
            }}
          />
          <input
            aria-label="搜索出席者姓名"
            type="search"
            value={query}
            onChange={(change) => {
              setQuery(change.target.value);
              setPage(1);
            }}
            placeholder="搜索姓名"
            maxLength={80}
          />
        </div>
        <p className={listStyles.note}>总人数为两场回执人数之和，含小孩。</p>
        {saveError && (
          <p className={listStyles.error} role="alert">
            {saveError}
          </p>
        )}
        {error && (
          <p className={listStyles.error} role="alert">
            {error}
            <button onClick={() => setRefresh((value) => value + 1)}>重试</button>
          </p>
        )}
        <div className={listStyles.results} aria-busy={loading}>
          {loading && changingFilters ? (
            <div className={listStyles.loading} role="status">
              正在读取出席名单…
            </div>
          ) : (
            !error &&
            data && (
              <>
                {data.items.length === 0 ? (
                  <p className={listStyles.empty}>
                    {filtered ? '还没有符合条件的回执。' : '还没有收到回执，期待第一份赴约。'}
                  </p>
                ) : (
                  <div
                    className={listStyles.tableWrap}
                    role="region"
                    aria-label="宾客回执表格"
                    tabIndex={0}
                  >
                    <table>
                      <thead>
                        <tr>
                          <th scope="col">姓名</th>
                          <th scope="col">总人数</th>
                          <th scope="col">归属</th>
                          <th scope="col">宾客备注</th>
                          <th scope="col">管理员备注</th>
                          <th scope="col">操作</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.items.map((item) => (
                          <tr key={item.id} aria-busy={savingId === item.id}>
                            <th scope="row">{item.name}</th>
                            <td>
                              <strong>{(item.jiangxiGuests ?? 0) + (item.hubeiGuests ?? 0)}</strong>{' '}
                              位
                              <small className={listStyles.breakdown}>
                                {item.jiangxiGuests !== null && `江西 ${item.jiangxiGuests}`}
                                {item.jiangxiGuests !== null && item.hubeiGuests !== null && ' · '}
                                {item.hubeiGuests !== null && `湖北 ${item.hubeiGuests}`}
                              </small>
                            </td>
                            <td>
                              <Select<WeddingGuestSide | ''>
                                id={`wedding-guest-side-${item.id}`}
                                className={listStyles.guestSide}
                                classNames={selectClassNames}
                                size="small"
                                aria-label={`${item.name}的归属`}
                                disabled={savingId !== null || loading}
                                value={item.guestSide ?? ''}
                                options={guestSideOptions}
                                onChange={(value) => {
                                  void saveGuestSide(item.id, item.name, value || null);
                                }}
                              />
                            </td>
                            <td className={listStyles.notes}>{item.notes || '—'}</td>
                            <td className={listStyles.notes}>
                              <div className={listStyles.adminNote}>
                                <span>
                                  {item.adminNote === undefined
                                    ? '验证后查看'
                                    : item.adminNote || '—'}
                                </span>
                                <Button
                                  type="text"
                                  size="small"
                                  aria-label={`编辑${item.name}的管理员备注`}
                                  disabled={loading}
                                  onClick={() => void openNoteEditor(item)}
                                >
                                  编辑
                                </Button>
                              </div>
                            </td>
                            <td className={listStyles.action}>
                              <Button
                                type="text"
                                danger
                                aria-label={`删除${item.name}的回执`}
                                disabled={savingId !== null || loading}
                                onClick={async () => {
                                  if (!(await requestEditAccess())) return;
                                  setSaveError('');
                                  setDeleteTarget({ id: item.id, name: item.name });
                                }}
                              >
                                删除
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <div className={listStyles.pagination}>
                  <span>共 {data.total} 份回执</span>
                  {data.total > data.pageSize && (
                    <div>
                      <button disabled={data.page <= 1} onClick={() => setPage(data.page - 1)}>
                        上一页
                      </button>
                      <span>
                        {data.page} / {Math.ceil(data.total / data.pageSize)}
                      </span>
                      <button
                        disabled={data.page * data.pageSize >= data.total}
                        onClick={() => setPage(data.page + 1)}
                      >
                        下一页
                      </button>
                    </div>
                  )}
                </div>
              </>
            )
          )}
        </div>
      </section>
      {deleteTarget && (
        <WeddingGuestDeleteDialog
          guest={deleteTarget}
          requestEditAccess={requestEditAccess}
          onCancel={() => setDeleteTarget(null)}
          onDeleted={() => {
            setDeleteTarget(null);
            setRefresh((value) => value + 1);
          }}
        />
      )}
      {noteTarget && (
        <WeddingGuestNoteDrawer
          guest={noteTarget}
          requestEditAccess={requestEditAccess}
          onClose={() => setNoteTarget(null)}
          onSaved={(adminNote) => {
            setData(
              (current) =>
                current && {
                  ...current,
                  items: current.items.map((item) =>
                    item.id === noteTarget.id ? { ...item, adminNote } : item,
                  ),
                },
            );
            setNoteTarget(null);
            setRefresh((value) => value + 1);
          }}
        />
      )}
      {askingForPassword && (
        <WeddingGuestEditAccessDialog
          onClose={() => finishEditAccess()}
          onVerified={finishEditAccess}
        />
      )}
    </main>
  );
}
