import React from 'react';
import { motion } from 'framer-motion';
import type { DailyRecord } from '@shared/types';

const STAGE_LABEL: Record<string, string> = {
  pain: '断瘾阵痛期',
  repair: '身心修复期',
  transform: '蜕变圆满期',
  completed: '修行圆满',
};

interface RecordCardProps {
  record: DailyRecord;
  cultivationStartDate: string; // 用于计算第N天
  onClick: () => void;
}

const STAGE_COLOR: Record<string, { bg: string; border: string; text: string }> = {
  pain: { bg: '#991b1b1a', border: '#dc2626', text: '#fca5a5' },
  repair: { bg: '#1d4ed81a', border: '#3b82f6', text: '#93c5fd' },
  transform: { bg: '#d4af371a', border: '#d4af37', text: '#fbbf24' },
  completed: { bg: '#16a34a1a', border: '#22c55e', text: '#86efac' },
};

const TASKS: { key: keyof DailyRecord; label: string }[] = [
  { key: 'task_work', label: '尘' },
  { key: 'task_study', label: '悟' },
  { key: 'task_training', label: '淬' },
  { key: 'task_sleep', label: '寝' },
  { key: 'task_finance', label: '财' },
];

// 计算第 N 天
function dayNumberOf(start: string, date: string): number {
  const s = new Date(start + 'T00:00:00').getTime();
  const d = new Date(date + 'T00:00:00').getTime();
  return Math.floor((d - s) / 86400000) + 1;
}

export default function RecordCard({ record, cultivationStartDate, onClick }: RecordCardProps) {
  const stageColor = STAGE_COLOR[record.stage] ?? STAGE_COLOR.pain;
  const day = dayNumberOf(cultivationStartDate, record.record_date);
  const meritColor = record.merit_total === 0 ? '#ef4444' : record.merit_total >= 50 ? '#d4af37' : '#94a3b8';

  return (
    <motion.div
      className="glass-panel p-4 cursor-pointer hover:border-accent-purple transition-all"
      whileHover={{ y: -2, scale: 1.005 }}
      whileTap={{ scale: 0.995 }}
      onClick={onClick}
    >
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
        {/* 左：日期 / 第N天 / 阶段徽章 */}
        <div className="flex items-center gap-3">
          <div>
            <div className="font-mono text-sm text-text-main">{record.record_date}</div>
            <div className="text-xs text-text-dim">第 {day} 天</div>
          </div>
          <span
            className="stage-badge"
            style={{ color: stageColor.text, borderColor: stageColor.border, background: stageColor.bg }}
          >
            {STAGE_LABEL[record.stage] ?? record.stage}
          </span>
        </div>

        {/* 右：积分大数字 */}
        <div className="text-right">
          <div className="font-mono text-2xl font-bold" style={{ color: meritColor, textShadow: meritColor === '#d4af37' ? '0 0 10px #d4af37aa' : undefined }}>
            {record.merit_total}
          </div>
          <div className="text-[10px] text-text-dim">修行积分</div>
        </div>
      </div>

      {/* 下：5 任务图标条 */}
      <div className="relative z-10 mt-3 flex items-center gap-1.5">
        {TASKS.map((t) => {
          const done = !!record[t.key];
          return (
            <div
              key={t.key}
              className={`flex h-7 w-7 items-center justify-center rounded text-[11px] font-bold transition-all ${
                done
                  ? 'bg-accent-purple/30 text-accent-purple border border-accent-purple/60 shadow-glow-purple'
                  : 'border border-border-glow/50 text-text-dim/50 bg-black/20'
              }`}
              title={t.label}
            >
              {done ? '✓' : t.label}
            </div>
          );
        })}
        <div className="ml-auto text-[10px] text-text-dim/70">
          {Object.values(TASKS).filter((t) => record[t.key]).length}/5
        </div>
      </div>
    </motion.div>
  );
}
