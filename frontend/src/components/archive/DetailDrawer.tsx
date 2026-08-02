import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { checkinApi, type DetailResp } from '../../api/checkin';
import type { DailyRecord } from '@shared/types';
import MeritBreakdown from '../dashboard/MeritBreakdown';
import { previewSleep } from '../../utils/sleep';

const STAGE_LABEL: Record<string, string> = {
  pain: '断瘾阵痛期',
  repair: '身心修复期',
  transform: '蜕变圆满期',
  completed: '修行圆满',
};

interface DetailDrawerProps {
  open: boolean;
  date: string | null;
  cultivationStartDate: string;
  onClose: () => void;
}

function dayNumberOf(start: string, date: string): number {
  const s = new Date(start + 'T00:00:00').getTime();
  const d = new Date(date + 'T00:00:00').getTime();
  return Math.floor((d - s) / 86400000) + 1;
}

const TASK_META: { key: keyof DailyRecord; label: string; desc: string }[] = [
  { key: 'task_work', label: '凡尘课业', desc: '' },
  { key: 'task_study', label: '悟道修习', desc: '' },
  { key: 'task_training', label: '躯体淬炼', desc: '' },
  { key: 'task_sleep', label: '安寝持戒', desc: '' },
  { key: 'task_finance', label: '财库积蓄', desc: '' },
];

export default function DetailDrawer({ open, date, cultivationStartDate, onClose }: DetailDrawerProps) {
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState<DetailResp | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !date) return;
    setLoading(true);
    setErr(null);
    checkinApi
      .detail(date)
      .then((d) => setDetail(d))
      .catch((e) => setErr(e?.message ?? String(e)))
      .finally(() => setLoading(false));
  }, [open, date]);

  const closeBtn = (
    <button
      type="button"
      onClick={onClose}
      className="text-text-dim hover:text-text-main text-xl leading-none"
      aria-label="关闭"
    >
      ×
    </button>
  );

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* 背景蒙层 */}
          <motion.div
            key="mask"
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          {/* 抽屉本体 */}
          <motion.aside
            key="drawer"
            className="fixed right-0 top-0 z-50 h-full w-full max-w-[560px] overflow-y-auto border-l border-accent-purple/40 bg-[#0a0a0f] shadow-[0_0_40px_rgba(168,85,247,0.25)]"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 280, damping: 30 }}
            style={{ backgroundImage: 'radial-gradient(1200px 200px at 50% -80px, rgba(168,85,247,0.12), transparent 60%)' }}
          >
            <div className="scanline-overlay pointer-events-none absolute inset-0 z-0 opacity-40" />
            <div className="relative z-10 p-5 space-y-4">
              {/* 顶部标题 */}
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-mono text-xs tracking-widest text-text-dim">RECORD_DETAIL</div>
                  <div className="mt-1 flex items-center gap-2">
                    <h3 className="font-mono text-xl font-bold text-accent-gold text-glow-gold">
                      {date ?? ''}
                    </h3>
                    <span className="stage-badge border-accent-purple text-accent-purple">
                      第 {date ? dayNumberOf(cultivationStartDate, date) : '—'} 天
                    </span>
                  </div>
                </div>
                {closeBtn}
              </div>

              {loading && <div className="glass-panel p-6 text-center text-sm text-accent-purple">加载中……</div>}
              {err && <div className="glass-panel p-6 text-center text-sm text-danger">加载失败：{err}</div>}

              {!loading && !err && detail?.record && (
                <>
                  {/* 阶段徽章 */}
                  <div className="glass-panel p-4">
                    <div className="relative z-10 flex items-center justify-between">
                      <span className="text-xs text-text-dim">阶段</span>
                      <span className="font-mono text-sm text-accent-purple">
                        {STAGE_LABEL[detail.record.stage as keyof typeof STAGE_LABEL] ?? detail.record.stage}
                      </span>
                    </div>
                    <div className="relative z-10 mt-2">
                      <MeritBreakdown
                        meritTotal={detail.record.merit_total}
                        meritLogs={detail.merit_logs}
                        violations={detail.violations}
                      />
                    </div>
                  </div>

                  {/* 任务状态 */}
                  <div className="glass-panel p-4">
                    <div className="relative z-10 mb-3 font-mono text-sm tracking-widest text-accent-purple text-glow-purple">
                      任务状态
                    </div>
                    <div className="relative z-10 grid grid-cols-2 gap-2">
                      {TASK_META.map((t) => {
                        const done = !!detail.record![t.key];
                        return (
                          <div
                            key={t.key}
                            className={`flex items-center justify-between rounded border px-3 py-2 text-sm ${
                              done
                                ? 'border-accent-purple bg-accent-purple/15 text-text-main'
                                : 'border-border-glow bg-black/30 text-text-dim'
                            }`}
                          >
                            <span>{t.label}</span>
                            <span
                              className={`h-4 w-4 flex items-center justify-center rounded border text-[10px] ${
                                done ? 'border-accent-purple bg-accent-purple text-white' : 'border-text-dim/40'
                              }`}
                            >
                              {done ? '✓' : ''}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* 安寝信息（bed_time + phone_in_bed + 判定结果） */}
                    <div className="relative z-10 mt-3 rounded-lg border border-border-glow/60 bg-black/30 p-3">
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-dim">
                        <span>上床收纳手机时间：<span className="text-text-main font-mono">{detail.record.bed_time ?? '未填写'}</span></span>
                        <span>
                          卧床持手机：
                          <span className={detail.record.phone_in_bed ? 'text-danger' : 'text-success'}>
                            {detail.record.phone_in_bed ? '是（违戒）' : '否'}
                          </span>
                        </span>
                      </div>
                      <div className="mt-1 text-xs">
                        <span className="sys-prefix">【判定】</span>
                        {previewSleep(!!detail.record.phone_in_bed, detail.record.bed_time ?? null).hint}
                      </div>
                    </div>
                  </div>

                  {/* 淬炼记录 */}
                  {detail.training && (
                    <div className="glass-panel p-4">
                      <div className="relative z-10 mb-3 flex items-center justify-between">
                        <span className="font-mono text-sm tracking-widest text-accent-purple text-glow-purple">
                          淬炼记录
                        </span>
                        <span className="text-xs text-text-dim">
                          {detail.training.mode === 'home' ? '居家' : '健身房'}
                        </span>
                      </div>
                      {detail.training.mode === 'home' ? (
                        <div className="relative z-10 grid grid-cols-2 gap-2 text-sm">
                          {(['warmup_done', 'dead_bug_done', 'pushup_done', 'kegel_done'] as const).map((k) => {
                            const label = { warmup_done: '热身激活', dead_bug_done: '静态死虫', pushup_done: '跪姿俯卧撑', kegel_done: '凯格尔' }[k];
                            const done = !!detail.training![k];
                            return (
                              <div key={k} className={`flex items-center justify-between rounded border px-3 py-2 ${done ? 'border-accent-purple/60 text-text-main' : 'border-border-glow text-text-dim'}`}>
                                <span>{label}</span>
                                <span>{done ? '✓' : '-'}</span>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="relative z-10 space-y-2 text-sm text-text-dim">
                          {detail.training.gym_plan && <div>计划：<span className="text-text-main">{detail.training.gym_plan}</span></div>}
                          {detail.training.gym_volume && <div>容量：<span className="text-text-main">{detail.training.gym_volume}</span></div>}
                          {detail.training.duration_min != null && <div>时长：<span className="text-text-main font-mono">{detail.training.duration_min} 分钟</span></div>}
                        </div>
                      )}
                      {detail.training.remark && (
                        <div className="relative z-10 mt-2 text-xs text-text-dim border-t border-border-glow/40 pt-2">
                          备注：{detail.training.remark}
                        </div>
                      )}
                    </div>
                  )}

                  {/* 当日感悟 */}
                  {detail.record.insight && (
                    <div className="glass-panel p-4">
                      <div className="relative z-10 mb-2 font-mono text-sm tracking-widest text-accent-purple text-glow-purple">
                        当日感悟
                      </div>
                      <div className="relative z-10 whitespace-pre-wrap text-sm text-text-main leading-relaxed">
                        {detail.record.insight}
                      </div>
                    </div>
                  )}

                  {/* 违戒日志 + 复盘笔记 */}
                  {detail.violations.length > 0 && (
                    <div className="glass-panel p-4">
                      <div className="relative z-10 mb-3 font-mono text-sm tracking-widest text-danger" style={{ textShadow: '0 0 6px #ef444466' }}>
                        违戒日志（{detail.violations.length} 条）
                      </div>
                      <div className="relative z-10 space-y-3">
                        {detail.violations.map((v) => {
                          const refl = detail.reflections.find((x) => x.violation_id === v.id);
                          return (
                            <div key={v.id} className="rounded-lg border border-danger/50 bg-danger/10 p-3">
                              <div className="flex items-center justify-between text-xs">
                                <span className="text-danger font-bold">{v.rule_name}</span>
                                <span className="text-danger font-mono">
                                  {v.penalty > 0 ? `-${v.penalty}` : '清零'}
                                </span>
                              </div>
                              {v.note && <div className="mt-1 text-xs text-text-dim">{v.note}</div>}
                              {refl && (
                                <div className="mt-2 rounded border border-border-glow/60 bg-black/30 p-2">
                                  <div className="text-[10px] text-text-dim">复盘笔记（{refl.created_at}）</div>
                                  <div className="mt-1 text-xs text-text-main whitespace-pre-wrap">{refl.content}</div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
