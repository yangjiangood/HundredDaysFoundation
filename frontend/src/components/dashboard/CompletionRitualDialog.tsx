import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ResponsiveContainer, LineChart, Line, Tooltip } from 'recharts';
import { statsApi, type CompletionReviewResp } from '../../api/stats';

interface CompletionRitualDialogProps {
  open: boolean;
  userId: number | undefined;
  onClose: () => void;
}

const STAGE_COLOR: Record<string, string> = {
  pain: '#ef4444',
  repair: '#7df9ff',
  transform: '#a855f7',
};

export default function CompletionRitualDialog({ open, userId, onClose }: CompletionRitualDialogProps) {
  const [step, setStep] = useState(0);
  const [data, setData] = useState<CompletionReviewResp | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) {
      setStep(0);
      setData(null);
      return;
    }
    setLoading(true);
    statsApi
      .completionReview()
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [open]);

  const handleClose = () => {
    if (userId != null) {
      localStorage.setItem(`hdf_completion_ritual_watched_${userId}`, '1');
    }
    onClose();
  };

  const steps = [
    // Step 0: 仪式开场
    <motion.div
      key="opening"
      className="flex flex-col items-center justify-center py-12"
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.6 }}
    >
      <motion.div
        className="font-mono text-8xl"
        style={{ color: '#fbbf24', textShadow: '0 0 30px #fbbf24, 0 0 60px #fbbf2488' }}
        initial={{ scale: 0, rotate: -180 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 100, damping: 12, delay: 0.3 }}
      >
        ☯
      </motion.div>
      <motion.div
        className="mt-6 font-mono text-2xl tracking-[0.3em] text-accent-gold text-glow-gold"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
      >
        百日筑基 · 圆满时刻
      </motion.div>
      <motion.div
        className="mt-3 text-sm text-text-dim"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
      >
        宿主已完成百日修行，脱胎换骨，归源重塑。
      </motion.div>
    </motion.div>,

    // Step 1: 修行总回顾
    <motion.div key="review" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
      <div className="text-center font-mono text-lg tracking-widest text-accent-purple text-glow-purple">
        ── 修行总回顾 ──
      </div>
      {data && (
        <>
          {/* 关键数据 */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: '累计积分', value: data.cumulative_merit, color: '#fbbf24' },
              { label: '打卡天数', value: data.checkin_days, color: '#7df9ff' },
              { label: '圆满日', value: data.perfect_days, color: '#22c55e' },
              { label: '违戒次数', value: data.violation_count, color: '#ef4444' },
            ].map((item) => (
              <div key={item.label} className="rounded-lg border border-white/10 bg-white/5 p-3 text-center">
                <div className="text-xs text-text-dim">{item.label}</div>
                <div className="font-mono text-2xl font-bold" style={{ color: item.color, textShadow: `0 0 8px ${item.color}66` }}>
                  {item.value}
                </div>
              </div>
            ))}
          </div>

          {/* 积分趋势缩略图 */}
          {data.merit_trend.length > 0 && (
            <div className="rounded-lg border border-white/10 bg-white/5 p-3">
              <div className="mb-2 text-center text-xs text-text-dim">百日积分趋势</div>
              <div className="h-32">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.merit_trend}>
                    <Line type="monotone" dataKey="merit_total" stroke="#fbbf24" strokeWidth={2} dot={false} isAnimationActive={false} />
                    <Tooltip
                      formatter={(v: number) => [`${v}`, '积分']}
                      contentStyle={{ background: '#0a0a0f', border: '1px solid #fbbf2466', borderRadius: 8, color: '#e2e8f0', fontSize: 12 }}
                      labelStyle={{ color: '#94a3b8', fontSize: 11 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* 三阶段对比 */}
          <div className="grid grid-cols-3 gap-2">
            {data.stages.map((s) => (
              <div key={s.stage} className="rounded-lg border p-2 text-center" style={{ borderColor: `${STAGE_COLOR[s.stage]}44`, background: `${STAGE_COLOR[s.stage]}0a` }}>
                <div className="text-xs" style={{ color: STAGE_COLOR[s.stage] }}>{s.label}</div>
                <div className="mt-1 font-mono text-lg text-accent-gold">{s.merit}</div>
                <div className="text-[10px] text-text-dim">{s.days}天 · {s.violations}戒</div>
              </div>
            ))}
          </div>
        </>
      )}
    </motion.div>,

    // Step 2: 修行勋章墙
    <motion.div key="achievements" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
      <div className="text-center font-mono text-lg tracking-widest text-accent-purple text-glow-purple">
        ── 修行勋章墙 ──
      </div>
      {data && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {data.achievements.map((a, i) => (
            <motion.div
              key={a.key}
              className="flex flex-col items-center rounded-lg border p-4 text-center"
              style={{
                borderColor: a.unlocked ? '#fbbf2466' : '#ffffff11',
                background: a.unlocked ? '#fbbf2408' : '#ffffff03',
              }}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: i * 0.15 }}
            >
              <div className="text-3xl" style={{ filter: a.unlocked ? 'none' : 'grayscale(1) opacity(0.3)' }}>
                {a.unlocked ? '🏆' : '🔒'}
              </div>
              <div className="mt-2 text-sm font-bold" style={{ color: a.unlocked ? '#fbbf24' : '#64748b' }}>
                {a.name}
              </div>
              <div className="text-[10px] text-text-dim">{a.desc}</div>
              {a.unlocked && (
                <div className="mt-1 text-[10px] text-success">已解锁</div>
              )}
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>,

    // Step 3: 圆满结语
    <motion.div key="epilogue" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center justify-center py-8">
      <motion.div
        className="font-mono text-6xl"
        style={{ color: '#fbbf24', textShadow: '0 0 25px #fbbf24' }}
        animate={{ scale: [1, 1.1, 1] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        ☯
      </motion.div>
      <div className="mt-6 max-w-md text-center text-sm leading-relaxed text-text-dim">
        <span className="sys-prefix text-accent-gold">【系统提示】</span>
        宿主已脱胎换骨，归源重塑完成。
        <br />
        百日筑基非终点，而是新征程之始。
        <br />
        修行不止，初心永续。
      </div>
    </motion.div>,
  ];

  const stepTitles = ['仪式开场', '修行总回顾', '修行勋章墙', '圆满结语'];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.95)', backdropFilter: 'blur(8px)' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="glass-panel relative max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6"
            initial={{ scale: 0.9, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 200, damping: 20 }}
          >
            {/* 步骤指示器 */}
            <div className="mb-4 flex items-center justify-center gap-2">
              {stepTitles.map((t, i) => (
                <div
                  key={t}
                  className="h-1.5 rounded-full transition-all duration-300"
                  style={{
                    width: i === step ? '32px' : '8px',
                    background: i === step ? '#fbbf24' : i < step ? '#fbbf2466' : '#ffffff22',
                  }}
                />
              ))}
            </div>

            {/* 步骤标题 */}
            <div className="mb-2 text-center text-xs text-text-dim">
              {step + 1} / {steps.length} · {stepTitles[step]}
            </div>

            {/* 步骤内容 */}
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <div className="animate-pulse-glow font-mono text-sm text-accent-gold text-glow-gold">
                  ◈ 仪式数据加载中 ◈
                </div>
              </div>
            ) : (
              steps[step]
            )}

            {/* 操作按钮 */}
            <div className="mt-6 flex justify-center">
              {step < steps.length - 1 ? (
                <button
                  className="gold-btn px-8 py-2 font-mono tracking-widest"
                  onClick={() => setStep((s) => s + 1)}
                >
                  继续
                </button>
              ) : (
                <button
                  className="gold-btn px-8 py-2 font-mono tracking-widest"
                  onClick={handleClose}
                >
                  开启圆满后修行
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
