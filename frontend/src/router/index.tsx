import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// 受保护路由守卫：无 token 时跳 /login，并记录来源路径
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { token, loading } = useAuth();
  const location = useLocation();

  // 初始化 me 校验中：显示加载态，避免闪烁跳转
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="glass-panel px-8 py-6 text-center font-mono text-sm text-accent-purple text-glow-purple">
          <div className="mb-2 animate-pulse-glow">◈ 系统初始化中 ◈</div>
          <div className="text-xs text-text-dim">
            <span className="sys-prefix">【系统提示】</span>正在校验宿主身份……
          </div>
        </div>
      </div>
    );
  }

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <>{children}</>;
}

// 已登录用户访问 /login 时跳转主页
export function RedirectIfAuthed({ children }: { children: React.ReactNode }) {
  const { token, loading } = useAuth();
  if (loading) return null;
  if (token) return <Navigate to="/" replace />;
  return <>{children}</>;
}
