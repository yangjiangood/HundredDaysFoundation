import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import SystemDialog from '../SystemDialog';
import type { Stage } from '@shared/types';
import { configApi, type StageTextItem } from '../../api/config';
import { statsApi, type StageSummaryResp } from '../../api/stats';

// 阶段徽章配置（颜色与 Layout.tsx STAGE_META 一致）
const STAGE_BADGE: Record<Stage, { symbol: string; label: string; color: string }> = {
  pain: { symbol: '◈', label: '断瘾阵痛期', color: '#ef4444' },
  repair: { symbol: '◈', label: '身心修复期', color: '#7df9ff' },
  transform: { symbol: '◈', label: '蜕变圆满期', color: '#a855f7' },
  completed: { symbol: '☯', label: '修行圆满', color: '#fbbf24' },
};

// 上一阶段映射
const PREV_STAGE: Record<Stage, Stage | null> = {
  pain: null,
  repair: 'pain',
  transform: 'repair',
  completed: 'transform',
};

interface StageTransitionDialogProps {
  open: boolean;
  stage: Stage;
  dayNumber: number;
  today: string;
  onClose: () => void;
}

export default function StageTransitionDialog({
  open,
  stage,
  dayNumber,
  today,
  onClose,
}: StageTransitionDialogProps) {
  const [text, setText] = useState<StageTextItem | null>(null);
  const [summary, setSummary] = useState<StageSummaryResp | null>(null);
  const [summaryError, setSummaryError] = useState(false);

  const badge = STAGE_BADGE[stage] ?? STAGE_BADGE.pain;
  const prevStage = PREV_STAGE[stage];

  useEffect(() => {
    if (!open) return;
    setText(null);
    setSummary(null);
    setSummaryError(false);
    configApi
      .stageText()
      .then((r) => setText(r.stages[stage] ?? null))
      .catch(() => setText(null));
    if (prevStage) {
      statsApi
        .stageSummary(prevStage)
        .then(setSummary)
        .catch(() => setSummaryError(true));
    }
  }, [open, stage, prevStage]);

  return (
    <SystemDialog
      open={open}
      title="阶段进阶"
      variant="success"
      onClose={onClose}
      content={
        <div className="space-y-4">
          {/* 阶段徽章 */}
          <motion.div
            className="flex flex-col items-center py-2"
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.1 }}
          >
            <div
              className="font-mono text-5xl"
              style={{
                color: badge.color,
                textShadow: `0 0 20px ${badge.color}, 0 0 40px ${badge.color}88`,
                animation: 'pulse-glow 2s ease-in-out infinite',
              }}
            >
              {badge.symbol}
            </div>
            <div className="mt-2 font-mono text-lg tracking-widest" style={{ color: badge.color, textShadow: `0 0 8px ${badge.color}88` }}>
              {badge.label}
            </div>
            <div className="mt-1 text-xs text-text-dim">第 {dayNumber} 天 · {today}</div>
          </motion.div>

          {/* 上一阶段小结卡 */}
          {prevStage && (
            <AnimatePresence>
              <motion.div
                className="rounded-lg border p-3"
                style={{ borderColor: `${STAGE_BADGE[prevStage].color}44`, background: `${STAGE_BADGE[prevStage].color}0a` }}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
              >
                <div className="mb-2 text-center text-xs text-text-dim">
                  ── {STAGE_BADGE[prevStage].label} 修行小结 ──
                </div>
                {summaryError ? (
                  <div className="text-center text-xs text-text-dim/60">数据加载失败</div>
                ) : !summary ? (
                  <div className="text-center text-xs text-text-dim/60">加载中……</div>
                ) : summary.days === 0 ? (
                  <div className="text-center text-xs text-text-dim/60">该阶段暂无记录</div>
                ) : (
                  <div className="grid grid-cols-2 gap-2 text-center text-xs">
                    <div>
                      <div className="text-text-dim">打卡天数</div>
                      <div className="font-mono text-base" style={{ color: STAGE_BADGE[prevStage].color }}>{summary.days}</div>
                    </div>
                    <div>
                      <div className="text-text-dim">阶段积分</div>
                      <div className="font-mono text-base text-accent-gold">{summary.merit}</div>
                    </div>
                    <div>
                      <div className="text-text-dim">圆满日</div>
                      <div className="font-mono text-base text-success">{summary.perfect_days}</div>
                    </div>
                    <div>
                      <div className="text-text-dim">违戒次数</div>
                      <div className="font-mono text-base text-danger">{summary.violations}</div>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          )}

          {/* 系统提示文案 */}
          <div className="border-t border-white/10 pt-3 text-sm leading-relaxed text-text-dim">
            {text ? (
              <>
                <span className="sys-prefix text-accent-purple">【系统提示】</span>
                {text.desc}
                <br />
                恪守天规，继续修行。
              </>
            ) : (
              <span className="text-text-dim">宿主已进入新阶段。恪守天规，继续修行。</span>
            )}
          </div>
        </div>
      }
      actions={[{ label: '继续修行', type: 'gold', onAction: onClose }]}
    />
  );
}
