import React from 'react';
import { motion } from 'framer-motion';
import type { MeritLog, ViolationLog } from '@shared/types';

interface MeritBreakdownProps {
  meritTotal: number;
  meritLogs: MeritLog[];
  violations: ViolationLog[];
}

const CATEGORY_META = {
  task_bonus: { label: '任务奖励', color: '#22c55e' },
  full_bonus: { label: '圆满奖励', color: '#fbbf24' },
  penalty: { label: '违戒扣减', color: '#ef4444' },
};

export default function MeritBreakdown({ meritTotal, meritLogs, violations }: MeritBreakdownProps) {
  return (
    <div className="space-y-3">
      {/* 总积分大数字 */}
      <div className="text-center">
        <div className="text-xs text-text-dim">今日修行积分</div>
        <motion.div
          className="font-mono text-5xl font-bold text-accent-gold text-glow-gold"
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 15 }}
        >
          {meritTotal}
        </motion.div>
      </div>

      {/* 违戒标记 */}
      {violations.length > 0 && (
        <div className="rounded-lg border border-danger/50 bg-danger/10 p-2">
          <div className="mb-1 text-[10px] text-danger">
            <span className="sys-prefix" style={{ color: '#ef4444', textShadow: '0 0 6px #ef4444aa' }}>
              【系统警示】
            </span>
            检测到 {violations.length} 项违戒
          </div>
          <div className="flex flex-wrap gap-1.5">
            {violations.map((v) => (
              <span
                key={v.id}
                className="rounded border border-danger/40 bg-black/40 px-2 py-0.5 text-[10px] text-danger"
              >
                {v.rule_name}
                {v.penalty > 0 ? ` -${v.penalty}` : ' 清零'}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 积分流水 */}
      <div>
        <div className="mb-1.5 text-xs text-text-dim">积分流水</div>
        <div className="space-y-1">
          {meritLogs.length === 0 && (
            <div className="text-[11px] text-text-dim/60">无流水记录</div>
          )}
          {meritLogs.map((log) => {
            const meta = CATEGORY_META[log.category];
            const positive = log.change >= 0;
            return (
              <div
                key={log.id}
                className="flex items-center justify-between rounded border border-border-glow/40 bg-black/30 px-2.5 py-1.5 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="inline-block h-1.5 w-1.5 rounded-full"
                    style={{ background: meta.color }}
                  />
                  <span className="text-text-dim">{log.reason}</span>
                  <span className="text-[10px] text-text-dim/60">{meta.label}</span>
                </div>
                <span
                  className="font-mono font-semibold"
                  style={{ color: positive ? '#22c55e' : '#ef4444' }}
                >
                  {positive ? '+' : ''}
                  {log.change}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
