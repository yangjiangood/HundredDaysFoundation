import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { checkinApi } from '../api/checkin';
import type { DailyRecord, Stage } from '@shared/types';
import { extractError } from '../api/client';
import SystemDialog from '../components/SystemDialog';
import RecordCard from '../components/archive/RecordCard';
import DetailDrawer from '../components/archive/DetailDrawer';

const STAGE_LABEL: Record<string, string> = {
  pain: '断瘾阵痛期',
  repair: '身心修复期',
  transform: '蜕变圆满期',
  completed: '修行圆满',
};

const FILTER_OPTIONS: { value: '' | Stage; label: string }[] = [
  { value: '', label: '全部阶段' },
  { value: 'pain', label: STAGE_LABEL.pain },
  { value: 'repair', label: STAGE_LABEL.repair },
  { value: 'transform', label: STAGE_LABEL.transform },
  { value: 'completed', label: STAGE_LABEL.completed },
];

export default function Archive() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [size] = useState(20);
  const [filter, setFilter] = useState<'' | Stage>('');
  const [total, setTotal] = useState(0);
  const [records, setRecords] = useState<DailyRecord[]>([]);
  const [detailDate, setDetailDate] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [dialog, setDialog] = useState<{ title: string; content: string; variant?: 'warn' | 'success' | 'info' } | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setErr(null);
    try {
      const resp = await checkinApi.listPage(page, size, filter || undefined);
      setRecords(resp.list);
      setTotal(resp.total);
    } catch (e) {
      setErr(extractError(e));
      setDialog({ title: '加载失败', content: extractError(e), variant: 'warn' });
    } finally {
      setLoading(false);
    }
  }, [page, size, filter, user]);

  useEffect(() => {
    load();
  }, [load]);

  const totalPages = Math.max(1, Math.ceil(total / size));
  const showPrev = page > 1;
  const showNext = page < totalPages;

  const openDetail = (date: string) => {
    setDetailDate(date);
    setDrawerOpen(true);
  };

  const clearFilter = () => {
    setFilter('');
    setPage(1);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {/* 标题 + 筛选栏 */}
      <div className="glass-panel p-4">
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-mono text-lg tracking-widest text-accent-gold text-glow-gold">修行档案库</h2>
            <p className="mt-1 text-xs text-text-dim">
              <span className="sys-prefix">【系统提示】</span>共 {total} 条修行记录 · 按日期倒序展示
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              className="neon-input py-1.5 text-xs font-mono w-auto"
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value as '' | Stage);
                setPage(1);
              }}
            >
              {FILTER_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            {filter && (
              <button
                type="button"
                className="neon-btn text-xs py-1.5 px-3"
                onClick={clearFilter}
              >
                清除筛选
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 加载/错误 */}
      {loading && (
        <div className="glass-panel p-6 text-center font-mono text-sm text-accent-purple animate-pulse-glow">
          ◈ 档案加载中 ◈
        </div>
      )}
      {!loading && err && (
        <div className="glass-panel p-6 text-center text-sm text-danger">加载失败：{err}</div>
      )}

      {/* 列表 */}
      {!loading && !err && records.length === 0 && (
        <div className="glass-panel p-10 text-center text-sm text-text-dim">
          <div className="font-mono text-3xl text-text-dim/40 mb-2">▦</div>
          <p>当前条件下无修行记录。</p>
          <p className="mt-1 text-xs">返回 Dashboard 完成首次打卡。</p>
        </div>
      )}

      {!loading && records.length > 0 && user && (
        <div className="space-y-3">
          {records.map((r) => (
            <RecordCard
              key={`${r.id ?? r.record_date}`}
              record={r}
              cultivationStartDate={user.cultivation_start_date}
              onClick={() => openDetail(r.record_date)}
            />
          ))}
        </div>
      )}

      {/* 分页导航 */}
      {!loading && records.length > 0 && totalPages > 1 && (
        <div className="glass-panel p-3">
          <div className="relative z-10 flex items-center justify-between text-sm">
            <div className="text-xs text-text-dim">
              第 {page} / {totalPages} 页
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                className="neon-btn text-xs px-3 py-1.5 disabled:opacity-40"
                disabled={!showPrev}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                ‹ 上一页
              </button>
              <div className="px-2 font-mono text-xs text-text-dim">{page}</div>
              <button
                type="button"
                className="neon-btn text-xs px-3 py-1.5 disabled:opacity-40"
                disabled={!showNext}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                下一页 ›
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 详情抽屉 */}
      <DetailDrawer
        open={drawerOpen}
        date={detailDate}
        cultivationStartDate={user?.cultivation_start_date ?? ''}
        onClose={() => setDrawerOpen(false)}
      />

      {/* 通用系统提示弹窗 */}
      <SystemDialog
        open={!!dialog}
        title={dialog?.title ?? ''}
        variant={dialog?.variant}
        content={dialog?.content ?? ''}
        onClose={() => setDialog(null)}
      />
    </div>
  );
}
