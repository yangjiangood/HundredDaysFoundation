import React from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import type { ViolationDistItem } from '../../api/stats';

const COLOR_BY_RULE: Record<string, string> = {
  lust: '#ef4444',
  phone_in_bed: '#f97316',
  late_sleep: '#a855f7',
  task_miss: '#64748b',
};

// 自定义 Tooltip
const CustomTooltip = ({ active, payload }: { active?: boolean; payload?: Array<{ name: string; value: number; payload: { fill: string } }> }) => {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0];
  return (
    <div style={{
      background: '#0a0a0f',
      border: '1px solid #a855f788',
      borderRadius: 8,
      padding: '8px 12px',
      boxShadow: '0 0 20px #a855f733',
      color: '#e2e8f0',
      fontSize: 12,
      fontFamily: 'monospace',
    }}>
      <div style={{ color: '#94a3b8', fontSize: 11, marginBottom: 4 }}>违戒类型</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{
          display: 'inline-block', width: 10, height: 10, borderRadius: 2,
          background: item.payload.fill, boxShadow: `0 0 6px ${item.payload.fill}`,
        }} />
        <span>{item.name}</span>
        <span style={{ marginLeft: 'auto', color: item.payload.fill, fontWeight: 'bold' }}>{item.value} 次</span>
      </div>
    </div>
  );
};

export default function ViolationBarChart({ distribution }: { distribution: ViolationDistItem[] }) {
  const data = distribution.map((d) => ({
    name: d.rule_name,
    value: d.c,
    fill: COLOR_BY_RULE[d.rule_type] ?? '#a855f7',
  }));
  return (
    <div className="glass-panel p-4">
      <div className="relative z-10 mb-3 flex items-center justify-between">
        <h3 className="font-mono text-sm tracking-widest text-accent-purple text-glow-purple">违戒类型分布</h3>
        <span className="text-[10px] text-text-dim">按记录次数排序</span>
      </div>
      <div className="relative z-10 h-56 w-full">
        {data.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-text-dim/60">
            <span className="stage-badge border-success text-success">◈ 无违戒记录 ◈</span>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 10, bottom: 20, left: -10 }}>
              <XAxis dataKey="name" stroke="#64748b" tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis stroke="#64748b" tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip
                cursor={{ fill: '#1f293744' }}
                content={<CustomTooltip />}
              />
              <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={36} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
