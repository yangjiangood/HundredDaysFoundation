import React from 'react';

// 模块E 阶段占位页面，待模块F/G 实现具体内容
export function DashboardPlaceholder() {
  return (
    <div className="glass-panel mx-auto mt-6 max-w-2xl p-8 text-center">
      <div className="mb-3 text-4xl text-accent-purple text-glow-purple animate-pulse-glow">◈</div>
      <h2 className="font-mono text-lg tracking-widest text-accent-gold text-glow-gold">
        每日修行面板
      </h2>
      <p className="mt-3 font-zh text-sm text-text-dim">
        <span className="sys-prefix">【系统提示】</span>
        修行面板待模块F 开启，宿主可稍后再来。
      </p>
    </div>
  );
}

export function ArchivePlaceholder() {
  return (
    <div className="glass-panel mx-auto mt-6 max-w-2xl p-8 text-center">
      <div className="mb-3 text-4xl text-accent-cyan text-glow-cyan animate-pulse-glow">▦</div>
      <h2 className="font-mono text-lg tracking-widest text-accent-gold text-glow-gold">
        修行档案库
      </h2>
      <p className="mt-3 font-zh text-sm text-text-dim">
        <span className="sys-prefix">【系统提示】</span>
        档案库待模块G 开启。
      </p>
    </div>
  );
}

export function StatsPlaceholder() {
  return (
    <div className="glass-panel mx-auto mt-6 max-w-2xl p-8 text-center">
      <div className="mb-3 text-4xl text-accent-purple text-glow-purple animate-pulse-glow">◣</div>
      <h2 className="font-mono text-lg tracking-widest text-accent-gold text-glow-gold">
        修行统计
      </h2>
      <p className="mt-3 font-zh text-sm text-text-dim">
        <span className="sys-prefix">【系统提示】</span>
        统计面板待模块G 开启。
      </p>
    </div>
  );
}

export function SettingsPlaceholder() {
  return (
    <div className="glass-panel mx-auto mt-6 max-w-2xl p-8 text-center">
      <div className="mb-3 text-4xl text-accent-cyan text-glow-cyan animate-pulse-glow">⚙</div>
      <h2 className="font-mono text-lg tracking-widest text-accent-gold text-glow-gold">
        系统设置
      </h2>
      <p className="mt-3 font-zh text-sm text-text-dim">
        <span className="sys-prefix">【系统提示】</span>
        设置面板待模块G 开启。
      </p>
    </div>
  );
}
