import React from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, Area, CartesianGrid } from 'recharts';
import type { MeritTrendPoint } from '../../api/stats';

const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number }>; label?: string }) => {
  if (!active || !payload || payload.length === 0) return null;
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
      <div style={{ color: '#7df9ff', fontSize: 12, marginBottom: 4, fontFamily: 'monospace' }}>{label}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{
          display: 'inline-block', width: 10, height: 10, borderRadius: '50%',
          background: '#7df9ff', boxShadow: '0 0 6px #7df9ff',
        }} />
        <span>修行积分</span>
        <span style={{ marginLeft: 'auto', color: '#d4af37', fontWeight: 'bold' }}>{payload[0].value} 分</span>
      </div>
    </div>
  );
};

export default function MeritTrendChart({ trend }: { trend: MeritTrendPoint[] }) {
  const data = trend.map((p) => ({ ...p, label: p.record_date.slice(5) }));
  return (
    <div className="glass-panel p-4">
      <div className="relative z-10 mb-3 flex items-center justify-between">
        <h3 className="font-mono text-sm tracking-widest text-accent-purple text-glow-purple">积分趋势</h3>
        <span className="text-[10px] text-text-dim">每日修行积分 · 按日期顺序</span>
      </div>
      <div className="relative z-10 h-64 w-full">
        {data.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-text-dim/60">暂无趋势数据</div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 10, right: 10, bottom: 10, left: -10 }}>
              <defs>
                <linearGradient id="meritArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7df9ff" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#7df9ff" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="label" stroke="#64748b" tick={{ fontSize: 11 }} />
              <YAxis stroke="#64748b" tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="merit_total" fill="url(#meritArea)" stroke="transparent" />
              <Line
                type="monotone"
                dataKey="merit_total"
                stroke="#7df9ff"
                strokeWidth={2.5}
                dot={{ r: 3, fill: '#a855f7', stroke: '#fff', strokeWidth: 1 }}
                activeDot={{ r: 6, fill: '#d4af37' }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
