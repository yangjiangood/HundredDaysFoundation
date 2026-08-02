import React from 'react';
import { ResponsiveContainer, PieChart, Pie, Legend, Tooltip } from 'recharts';

export interface TaskRate {
  work: number;
  study: number;
  training: number;
  sleep: number;
  finance: number;
}

const META: { key: keyof TaskRate; name: string; fill: string }[] = [
  { key: 'work', name: '凡尘课业', fill: '#a855f7' },
  { key: 'study', name: '悟道修习', fill: '#7df9ff' },
  { key: 'training', name: '躯体淬炼', fill: '#d4af37' },
  { key: 'sleep', name: '安寝持戒', fill: '#ec4899' },
  { key: 'finance', name: '财库积蓄', fill: '#3b82f6' },
];

// 自定义 Tooltip，彻底规避 Recharts 默认样式在深色主题下的渲染缺陷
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
      <div style={{ color: '#94a3b8', fontSize: 11, marginBottom: 4 }}>任务完成率</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{
          display: 'inline-block', width: 10, height: 10, borderRadius: '50%',
          background: item.payload.fill, boxShadow: `0 0 6px ${item.payload.fill}`,
        }} />
        <span>{item.name}</span>
        <span style={{ marginLeft: 'auto', color: item.payload.fill, fontWeight: 'bold' }}>{item.value}%</span>
      </div>
    </div>
  );
};

export default function TaskRateChart({ rates }: { rates: TaskRate }) {
  const data = META.map((m) => ({ name: m.name, value: Math.round(rates[m.key] * 100), fill: m.fill }));
  const avg = Math.round((Object.values(rates).reduce((s, n) => s + n, 0) / Object.values(rates).length) * 100);

  return (
    <div className="glass-panel p-4">
      <div className="relative z-10 mb-3 flex items-center justify-between">
        <h3 className="font-mono text-sm tracking-widest text-accent-purple text-glow-purple">任务完成率</h3>
        <span className="text-[10px] text-text-dim">分母 = 已打卡天数</span>
      </div>
      <div className="relative z-10 h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius="55%"
              outerRadius="85%"
              dataKey="value"
              nameKey="name"
              paddingAngle={2}
              stroke="#0a0a0f"
              strokeWidth={2}
              isAnimationActive={false}
              label={({ value }: { value: number }) => `${value}%`}
              labelLine={false}
            />
            <Tooltip
              cursor={{ fill: '#a855f722' }}
              content={<CustomTooltip />}
            />
            <Legend
              formatter={(v) => <span style={{ color: '#94a3b8', fontSize: 12 }}>{v}</span>}
              iconType="circle"
              wrapperStyle={{ fontSize: 12 }}
            />
          </PieChart>
        </ResponsiveContainer>
        {/* 中心平均完成率 */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
          <div className="text-[10px] text-text-dim/70">平均</div>
          <div className="font-mono text-2xl font-bold text-accent-gold text-glow-gold">{avg}%</div>
        </div>
      </div>
    </div>
  );
}
