import React, { useCallback, useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { motion } from 'framer-motion';
import client from '../api/client';
import { useAuth } from '../context/AuthContext';

interface ProgressInfo {
  day_number: number;
  stage: string;
  total_days: number;
  cumulative_merit: number;
  stage_merit: number;
  cultivation_start_date: string;
}

const STAGE_META: Record<string, { label: string; color: string }> = {
  pain: { label: '断瘾阵痛期', color: '#ef4444' },
  repair: { label: '身心修复期', color: '#7df9ff' },
  transform: { label: '蜕变圆满期', color: '#a855f7' },
  completed: { label: '修行圆满', color: '#fbbf24' },
};

const NAV_ITEMS = [
  { to: '/', label: '修行', icon: '◈' },
  { to: '/archive', label: '档案', icon: '▦' },
  { to: '/stats', label: '统计', icon: '◣' },
  { to: '/settings', label: '设置', icon: '⚙' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const [progress, setProgress] = useState<ProgressInfo | null>(null);

  const refreshProgress = useCallback(() => {
    client
      .get<ProgressInfo>('/checkin/progress')
      .then((r) => setProgress(r.data))
      .catch(() => {
        /* 静默失败，进度条区域隐藏即可 */
      });
  }, []);

  useEffect(() => {
    refreshProgress();
    // 监听 Dashboard 提交成功后的进度刷新事件
    window.addEventListener('hdf:progress-refresh', refreshProgress);
    return () => window.removeEventListener('hdf:progress-refresh', refreshProgress);
  }, [refreshProgress]);

  const stage = progress ? STAGE_META[progress.stage] ?? STAGE_META.pain : null;
  const dayPct = progress
    ? Math.min(100, (progress.day_number / progress.total_days) * 100)
    : 0;

  const Sidebar = (
    <aside className="hidden md:flex md:w-56 md:flex-col md:gap-2 md:border-r md:border-border-glow md:bg-black/30 md:py-6">
      <div className="px-6 py-3 font-mono text-sm tracking-widest text-accent-purple text-glow-purple">
        百日筑基
      </div>
      <nav className="mt-4 flex flex-1 flex-col gap-1 px-3">
        {NAV_ITEMS.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-4 py-2.5 font-mono text-sm transition-all ${
                isActive
                  ? 'bg-accent-purple/20 text-accent-purple text-glow-purple shadow-glow-purple'
                  : 'text-text-dim hover:bg-accent-purple/10 hover:text-text-main'
              }`
            }
          >
            <span className="text-base">{n.icon}</span>
            <span>{n.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="px-4 py-3 text-xs text-text-dim">
        <div className="mb-1 truncate">宿主：{user?.username}</div>
        <button
          className="neon-btn w-full text-xs"
          style={{ borderColor: '#ef4444', color: '#ef4444', textShadow: '0 0 6px #ef4444aa' }}
          onClick={() => logout()}
        >
          断开连接
        </button>
      </div>
    </aside>
  );

  const TopBar = (
    <header className="glass-panel relative z-10 mx-3 mt-3 rounded-xl px-4 py-3 md:mx-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <motion.div
            className="h-2.5 w-2.5 rounded-full bg-accent-purple"
            animate={{ boxShadow: ['0 0 6px #a855f7', '0 0 14px #a855f7', '0 0 6px #a855f7'] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
          <div className="font-mono text-sm">
            <span className="text-accent-gold text-glow-gold">
              第 {progress?.day_number ?? '--'} / {progress?.total_days ?? 100} 天
            </span>
            {stage && (
              <span
                className="stage-badge ml-3"
                style={{ color: stage.color, borderColor: stage.color }}
              >
                {stage.label}
              </span>
            )}
          </div>
        </div>
        <div className="text-right font-mono text-xs text-text-dim">
          累积功德 <span className="text-accent-cyan text-glow-cyan">{progress?.cumulative_merit ?? 0}</span>
          <span className="mx-2 text-text-dim/40">|</span>
          阶段 <span className="text-accent-purple">{progress?.stage_merit ?? 0}</span>
        </div>
      </div>
      {/* 流光进度条 */}
      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-black/50">
        <motion.div
          className="shimmer-bar h-full rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${dayPct}%` }}
          transition={{ duration: 1, ease: 'easeOut' }}
        />
      </div>
    </header>
  );

  const BottomNav = (
    <nav className="show-mobile fixed bottom-0 left-0 right-0 z-20 border-t border-border-glow bg-black/80 backdrop-blur-md">
      <div className="flex">
        {NAV_ITEMS.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.to === '/'}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[10px] font-mono transition-colors ${
                isActive ? 'text-accent-purple text-glow-purple' : 'text-text-dim'
              }`
            }
          >
            <span className="text-lg">{n.icon}</span>
            <span>{n.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );

  return (
    <div className="flex min-h-screen">
      {Sidebar}
      <div className="flex min-w-0 flex-1 flex-col">
        {TopBar}
        <main className="flex-1 overflow-y-auto px-3 py-4 pb-24 md:px-6 md:pb-6">
          <Outlet />
        </main>
      </div>
      {BottomNav}
    </div>
  );
}
