import React from 'react';
import type { OverviewStageItem } from '../../api/stats';

const STAGE_COLOR: Record<string, { main: string; bg: string; border: string }> = {
  pain: { main: '#ef4444', bg: '#991b1b1a', border: '#dc262666' },
  repair: { main: '#3b82f6', bg: '#1d4ed81a', border: '#3b82f666' },
  transform: { main: '#d4af37', bg: '#d4af371a', border: '#d4af3766' },
  completed: { main: '#22c55e', bg: '#16a34a1a', border: '#22c55e66' },
};

export default function StageSummary({ stages }: { stages: OverviewStageItem[] }) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
      {stages.map((s) => {
        const color = STAGE_COLOR[s.stage] ?? STAGE_COLOR.pain;
        const empty = s.days === 0;
        return (
          <div
            key={s.stage}
            className="glass-panel p-4"
            style={{
              backgroundImage: empty ? undefined : `radial-gradient(300px 120px at 80% -20%, ${color.main}20, transparent 70%)`,
              borderColor: empty ? undefined : color.border,
              opacity: empty ? 0.6 : 1,
            }}
          >
            <div className="relative z-10 flex items-center justify-between">
              <span className="stage-badge" style={{ color: color.main, borderColor: color.main, background: color.bg }}>
                {s.label}
              </span>
              <span className="text-[10px] text-text-dim/70">{s.days} 天</span>
            </div>
            <div className="relative z-10 mt-3 grid grid-cols-2 gap-2 text-xs">
              <div className="rounded border border-border-glow/50 bg-black/30 p-2">
                <div className="text-[10px] text-text-dim">阶段积分</div>
                <div className="mt-0.5 font-mono text-lg font-bold" style={{ color: color.main, textShadow: `0 0 6px ${color.main}88` }}>
                  {s.merit}
                </div>
              </div>
              <div className="rounded border border-border-glow/50 bg-black/30 p-2">
                <div className="text-[10px] text-text-dim">违戒次数</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-danger">{s.violations}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
