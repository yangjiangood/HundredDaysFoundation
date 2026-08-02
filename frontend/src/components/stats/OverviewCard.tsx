import React from 'react';
import type { OverviewResp } from '../../api/stats';

const CARDS: { key: keyof Pick<OverviewResp, 'cumulative_merit' | 'checkin_days' | 'violation_count' | 'task_completion_rate'>; label: string; icon: string; color: string; formatter?: (v: number) => string }[] = [
  { key: 'cumulative_merit', label: '累计修行积分', icon: '◆', color: '#d4af37', formatter: (v) => `${v}` },
  { key: 'checkin_days', label: '打卡天数', icon: '▦', color: '#7df9ff', formatter: (v) => `${v} 天` },
  { key: 'violation_count', label: '总违戒次数', icon: '⚠', color: '#ef4444', formatter: (v) => `${v} 次` },
  { key: 'task_completion_rate', label: '任务总完成率', icon: '◐', color: '#a855f7', formatter: (v) => `${Math.round(v * 100)}%` },
];

export default function OverviewCard({ overview }: { overview: OverviewResp }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {CARDS.map((c) => {
        const raw = overview[c.key] as number;
        const val = c.formatter ? c.formatter(raw) : `${raw}`;
        return (
          <div key={c.key} className="glass-panel p-4">
            <div className="relative z-10 flex items-center justify-between">
              <span className="font-mono text-2xl" style={{ color: c.color, textShadow: `0 0 10px ${c.color}55` }}>
                {c.icon}
              </span>
              <span className="text-[10px] text-text-dim/70">{c.label}</span>
            </div>
            <div
              className="relative z-10 mt-2 font-mono text-2xl font-bold"
              style={{ color: c.color, textShadow: `0 0 8px ${c.color}88` }}
            >
              {val}
            </div>
          </div>
        );
      })}
    </div>
  );
}
