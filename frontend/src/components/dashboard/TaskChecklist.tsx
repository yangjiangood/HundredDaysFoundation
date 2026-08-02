import React from 'react';
import { motion } from 'framer-motion';

export interface TaskState {
  task_work: boolean;
  task_study: boolean;
  task_training: boolean;
  task_finance: boolean;
}

interface TaskChecklistProps {
  state: TaskState;
  onChange: (patch: Partial<TaskState>) => void;
  // 安寝持戒只读展示（系统自动判定）
  sleepStatus: 'perfect' | 'normal' | 'fail' | 'empty';
  sleepHint: string;
  taskSleep: number; // 已提交记录的最终判定值（0/1），用于显示已提交状态
}

const TASKS: { key: keyof TaskState; label: string; icon: string; desc: string }[] = [
  { key: 'task_work', label: '凡尘课业', icon: '◈', desc: '当日工作/课业完成' },
  { key: 'task_study', label: '悟道修习', icon: '◇', desc: '读书/学习/修习' },
  { key: 'task_training', label: '躯体淬炼', icon: '◊', desc: '居家/健身房训练' },
  { key: 'task_finance', label: '财库积蓄', icon: '◆', desc: '理财/储蓄/记账' },
];

const SLEEP_STATUS_META = {
  perfect: { label: '圆满', color: '#22c55e' },
  normal: { label: '正常', color: '#7df9ff' },
  fail: { label: '未完成', color: '#ef4444' },
  empty: { label: '待判定', color: '#94a3b8' },
};

export default function TaskChecklist({
  state,
  onChange,
  sleepStatus,
  sleepHint,
  taskSleep,
}: TaskChecklistProps) {
  return (
    <div className="glass-panel p-4">
      <div className="relative z-10 mb-3 flex items-center justify-between">
        <h3 className="font-mono text-sm tracking-widest text-accent-purple text-glow-purple">
          每日修行任务
        </h3>
        <span className="text-xs text-text-dim">勾选已完成的修行项</span>
      </div>

      <div className="relative z-10 grid grid-cols-2 gap-3">
        {TASKS.map((t) => {
          const checked = state[t.key];
          return (
            <motion.button
              key={t.key}
              type="button"
              onClick={() => onChange({ [t.key]: !checked } as Partial<TaskState>)}
              className={`relative overflow-hidden rounded-xl border p-3 text-left transition-all ${
                checked
                  ? 'border-accent-purple bg-accent-purple/15 shadow-glow-purple'
                  : 'border-border-glow bg-black/30 hover:border-accent-purple/60'
              }`}
              whileTap={{ scale: 0.97 }}
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-mono text-2xl" style={{ color: checked ? '#a855f7' : '#64748b' }}>
                    {t.icon}
                  </div>
                  <div className="mt-1 font-zh text-sm" style={{ color: checked ? '#e2e8f0' : '#94a3b8' }}>
                    {t.label}
                  </div>
                  <div className="mt-0.5 text-[10px] text-text-dim">{t.desc}</div>
                </div>
                <div
                  className={`flex h-5 w-5 items-center justify-center rounded border text-xs ${
                    checked ? 'border-accent-purple bg-accent-purple text-white' : 'border-text-dim/40'
                  }`}
                >
                  {checked ? '✓' : ''}
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* 安寝持戒：只读展示（系统自动判定，不可手勾） */}
      <div className="relative z-10 mt-3 rounded-xl border border-border-glow/60 bg-black/30 p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-mono text-2xl text-text-dim">◈</span>
            <div>
              <div className="font-zh text-sm text-text-dim">安寝持戒</div>
              <div className="text-[10px] text-text-dim/70">系统自动判定，不可手勾</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span
              className="stage-badge"
              style={{
                color: SLEEP_STATUS_META[sleepStatus].color,
                borderColor: SLEEP_STATUS_META[sleepStatus].color,
              }}
            >
              {taskSleep === 1 ? '已完成' : SLEEP_STATUS_META[sleepStatus].label}
            </span>
          </div>
        </div>
        <div className="mt-2 text-[11px] text-text-dim">{sleepHint}</div>
      </div>
    </div>
  );
}
