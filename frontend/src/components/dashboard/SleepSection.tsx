import React from 'react';
import { motion } from 'framer-motion';
import { previewSleep } from '../../utils/sleep';

interface SleepSectionProps {
  bedTime: string; // 输入值，空字符串表示未填
  onBedTimeChange: (v: string) => void;
  phoneInBed: boolean;
  onPhoneInBedChange: (v: boolean) => void;
}

const STATUS_BORDER: Record<string, string> = {
  perfect: '#22c55e',
  normal: '#7df9ff',
  fail: '#ef4444',
  empty: '#94a3b8',
};

export default function SleepSection({
  bedTime,
  onBedTimeChange,
  phoneInBed,
  onPhoneInBedChange,
}: SleepSectionProps) {
  // 实时预览（前端镜像，最终以后端 submit 为准）
  const preview = previewSleep(phoneInBed, bedTime || null);
  const borderColor = STATUS_BORDER[preview.status];

  return (
    <div className="glass-panel p-4">
      <div className="relative z-10 mb-3 flex items-center justify-between">
        <h3 className="font-mono text-sm tracking-widest text-accent-purple text-glow-purple">
          安寝记录
        </h3>
        <span className="text-xs text-text-dim">系统自动判定安寝持戒</span>
      </div>

      <div className="relative z-10 grid gap-3 sm:grid-cols-2">
        {/* 上床收纳手机时间 */}
        <div>
          <label className="mb-1 block text-xs text-text-dim">
            上床收纳手机时间 / BED_TIME
          </label>
          <input
            type="time"
            className="neon-input font-mono text-sm"
            value={bedTime}
            onChange={(e) => onBedTimeChange(e.target.value)}
          />
          <div className="mt-1 text-[10px] text-text-dim/70">
            范围 22:00–05:00（跨午夜自动归一化）
          </div>
        </div>

        {/* 卧床持手机 */}
        <div>
          <label className="mb-1 block text-xs text-text-dim">卧床是否持手机</label>
          <button
            type="button"
            onClick={() => onPhoneInBedChange(!phoneInBed)}
            className={`flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-sm transition-all ${
              phoneInBed
                ? 'border-danger bg-danger/15 text-danger'
                : 'border-border-glow bg-black/30 text-text-dim'
            }`}
          >
            <span>{phoneInBed ? '卧床私持手机（违戒）' : '未持手机（守戒）'}</span>
            <span
              className={`flex h-4 w-4 items-center justify-center rounded border text-[10px] ${
                phoneInBed ? 'border-danger bg-danger text-white' : 'border-text-dim/40'
              }`}
            >
              {phoneInBed ? '!' : ''}
            </span>
          </button>
          <div className="mt-1 text-[10px] text-text-dim/70">
            勾选将触发 -15 扣减
          </div>
        </div>
      </div>

      {/* 实时判定预览 */}
      <motion.div
        className="relative z-10 mt-3 rounded-lg border p-3"
        style={{ borderColor }}
        animate={{ boxShadow: [`0 0 0px ${borderColor}00`, `0 0 12px ${borderColor}55`, `0 0 0px ${borderColor}00`] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <div className="flex items-center gap-2 text-xs">
          <span className="sys-prefix">【系统判定】</span>
          <span style={{ color: borderColor }}>{preview.hint}</span>
        </div>
        {preview.violations.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-2">
            {preview.violations.map((v, i) => (
              <span
                key={i}
                className="rounded border border-danger/50 bg-danger/10 px-2 py-0.5 text-[10px] text-danger"
              >
                {v.ruleName} -{v.penalty}
              </span>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}
