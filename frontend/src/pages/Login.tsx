import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import client, { extractError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { User } from '@shared/types';

interface LoginResponse {
  token: string;
  user: User;
}

export default function Login() {
  const navigate = useNavigate();
  const { login, token } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hint, setHint] = useState('宿主身份验证中……');

  // 已登录则直接跳转主页
  useEffect(() => {
    if (token) {
      navigate('/', { replace: true });
    }
  }, [token, navigate]);

  useEffect(() => {
    const t = setTimeout(() => setHint('等待宿主接入系统……'), 1500);
    return () => clearTimeout(t);
  }, []);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError('宿主编号与密令不可为空');
      return;
    }
    setSubmitting(true);
    setError(null);
    setHint('正在校验宿主身份……');
    try {
      const resp = await client.post<LoginResponse>('/auth/login', { username, password });
      login(resp.data.token, resp.data.user);
      setHint('身份验证通过，开启修行……');
      setTimeout(() => navigate('/', { replace: true }), 400);
    } catch (err) {
      setError(extractError(err));
      setHint('验证失败，宿主身份未识别');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4">
      {/* 背景扫描线 */}
      <div className="pointer-events-none absolute inset-0 opacity-20">
        <div
          className="absolute left-0 right-0 h-32 animate-scan"
          style={{
            background: 'linear-gradient(180deg, transparent, rgba(168,85,247,0.4), transparent)',
          }}
        />
      </div>

      <motion.div
        className="glass-panel relative z-10 w-full max-w-md p-8"
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 22 }}
      >
        {/* 标题区 */}
        <div className="mb-6 text-center">
          <motion.h1
            className="font-mono text-2xl font-bold tracking-widest text-accent-gold text-glow-gold md:text-3xl"
            initial={{ letterSpacing: '0.5em', opacity: 0 }}
            animate={{ letterSpacing: '0.2em', opacity: 1 }}
            transition={{ duration: 1.2 }}
          >
            百日筑基
          </motion.h1>
          <div className="mt-1 font-zh text-sm tracking-[0.3em] text-accent-purple text-glow-purple">
            归 源 重 塑 系 统
          </div>
          <div className="mt-3 text-xs text-text-dim">
            <span className="sys-prefix">【系统提示】</span>
            {hint}
          </div>
        </div>

        {/* 表单 */}
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block font-mono text-xs tracking-wider text-text-dim">
              宿主编号 / USERNAME
            </label>
            <input
              className="neon-input font-mono"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="输入宿主编号"
              autoComplete="username"
              disabled={submitting}
            />
          </div>
          <div>
            <label className="mb-1.5 block font-mono text-xs tracking-wider text-text-dim">
              修行密令 / PASSWORD
            </label>
            <input
              type="password"
              className="neon-input font-mono"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="输入修行密令"
              autoComplete="current-password"
              disabled={submitting}
            />
          </div>

          {error && (
            <motion.div
              className="rounded-lg border border-danger/60 bg-danger/10 px-3 py-2 text-xs text-danger"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
            >
              <span className="sys-prefix" style={{ color: '#ef4444', textShadow: '0 0 6px #ef4444aa' }}>
                【系统警示】
              </span>
              {error}
            </motion.div>
          )}

          <motion.button
            type="submit"
            className="gold-btn w-full font-mono tracking-widest disabled:opacity-50"
            disabled={submitting}
            whileTap={{ scale: 0.97 }}
          >
            {submitting ? '验证中……' : '开启修行'}
          </motion.button>
        </form>

        <div className="mt-6 border-t border-border-glow/50 pt-4 text-center font-zh text-[10px] text-text-dim/60">
          归源守一 · 妄念自熄
        </div>
      </motion.div>
    </div>
  );
}
