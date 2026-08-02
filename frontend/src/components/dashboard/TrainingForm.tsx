import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { TrainingMode } from '@shared/types';
import type { HomeTraining, GymTraining } from '../../api/checkin';

export type TrainingValue = HomeTraining | GymTraining | null;

interface TrainingFormProps {
  mode: TrainingMode;
  onModeChange: (mode: TrainingMode) => void;
  value: TrainingValue;
  onChange: (v: TrainingValue) => void;
}

const HOME_ITEMS: { key: keyof HomeTraining; label: string }[] = [
  { key: 'warmup_done', label: '热身激活' },
  { key: 'dead_bug_done', label: '静态死虫' },
  { key: 'pushup_done', label: '跪姿俯卧撑' },
  { key: 'kegel_done', label: '凯格尔' },
];

export default function TrainingForm({ mode, onModeChange, value, onChange }: TrainingFormProps) {
  const switchMode = (m: TrainingMode) => {
    if (m === mode) return;
    // 切换模式重置训练记录
    onChange(m === 'home'
      ? { warmup_done: false, dead_bug_done: false, pushup_done: false, kegel_done: false, remark: null }
      : { gym_plan: null, gym_volume: null, duration_min: null, remark: null });
    onModeChange(m);
  };

  return (
    <div className="glass-panel p-4">
      <div className="relative z-10 mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-mono text-sm tracking-widest text-accent-purple text-glow-purple">
          躯体淬炼记录
        </h3>
        <div className="flex overflow-hidden rounded-lg border border-border-glow">
          {(['home', 'gym'] as TrainingMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => switchMode(m)}
              className={`px-3 py-1.5 text-xs font-mono transition-all ${
                mode === m
                  ? 'bg-accent-purple/30 text-accent-purple text-glow-purple'
                  : 'bg-black/30 text-text-dim hover:text-text-main'
              }`}
            >
              {m === 'home' ? '居家' : '健身房'}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {mode === 'home' ? (
          <motion.div
            key="home"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 space-y-3"
          >
            <div className="grid grid-cols-2 gap-2">
              {HOME_ITEMS.map((item) => {
                const v = (value as HomeTraining | null)?.[item.key] as boolean | undefined;
                const checked = !!v;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() =>
                      onChange({ ...(value as HomeTraining), [item.key]: !checked } as HomeTraining)
                    }
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-all ${
                      checked
                        ? 'border-accent-purple bg-accent-purple/15 text-text-main'
                        : 'border-border-glow bg-black/30 text-text-dim'
                    }`}
                  >
                    <span
                      className={`flex h-4 w-4 items-center justify-center rounded border text-[10px] ${
                        checked ? 'border-accent-purple bg-accent-purple text-white' : 'border-text-dim/40'
                      }`}
                    >
                      {checked ? '✓' : ''}
                    </span>
                    {item.label}
                  </button>
                );
              })}
            </div>
            <textarea
              className="neon-input min-h-[60px] resize-y text-sm"
              placeholder="备注（可选）：训练感受 / 完成度"
              value={(value as HomeTraining | null)?.remark ?? ''}
              onChange={(e) =>
                onChange({ ...(value as HomeTraining), remark: e.target.value || null } as HomeTraining)
              }
            />
          </motion.div>
        ) : (
          <motion.div
            key="gym"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 space-y-3"
          >
            <div>
              <label className="mb-1 block text-xs text-text-dim">训练计划</label>
              <input
                className="neon-input text-sm"
                placeholder="如：推日 - 卧推/肩推/飞鸟"
                value={(value as GymTraining | null)?.gym_plan ?? ''}
                onChange={(e) =>
                  onChange({ ...(value as GymTraining), gym_plan: e.target.value || null } as GymTraining)
                }
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs text-text-dim">训练容量</label>
                <input
                  className="neon-input text-sm"
                  placeholder="如：卧推 60kg×8×4"
                  value={(value as GymTraining | null)?.gym_volume ?? ''}
                  onChange={(e) =>
                    onChange({ ...(value as GymTraining), gym_volume: e.target.value || null } as GymTraining)
                  }
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-text-dim">时长（分钟）</label>
                <input
                  type="number"
                  min={0}
                  className="neon-input text-sm"
                  placeholder="如：60"
                  value={(value as GymTraining | null)?.duration_min ?? ''}
                  onChange={(e) =>
                    onChange({
                      ...(value as GymTraining),
                      duration_min: e.target.value ? Number(e.target.value) : null,
                    } as GymTraining)
                  }
                />
              </div>
            </div>
            <textarea
              className="neon-input min-h-[60px] resize-y text-sm"
              placeholder="备注（可选）"
              value={(value as GymTraining | null)?.remark ?? ''}
              onChange={(e) =>
                onChange({ ...(value as GymTraining), remark: e.target.value || null } as GymTraining)
              }
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
