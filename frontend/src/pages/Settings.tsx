import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { userApi } from '../api/user';
import { extractError } from '../api/client';
import SystemDialog from '../components/SystemDialog';

interface DialogState {
  open: boolean;
  title: string;
  content: React.ReactNode;
  variant?: 'info' | 'warn' | 'success';
  actions?: { label: string; type?: 'primary' | 'gold' | 'danger' | 'default'; onAction?: () => void }[];
}

export default function Settings() {
  const { user, refreshUser } = useAuth();
  const [startDate, setStartDate] = useState(user?.cultivation_start_date ?? '');
  const [oldPwd, setOldPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [saving, setSaving] = useState<'startDate' | 'password' | null>(null);
  const [dialog, setDialog] = useState<DialogState>({ open: false, title: '', content: '' });

  const closeDialog = () => setDialog((d) => ({ ...d, open: false }));

  // 修改修行开始日期
  const onSaveStartDate = () => {
    if (!startDate || !/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
      setDialog({
        open: true,
        title: '格式错误',
        content: '日期格式应为 YYYY-MM-DD',
        variant: 'warn',
      });
      return;
    }
    // 二次确认弹窗
    setDialog({
      open: true,
      title: '修改修行开始日期',
      variant: 'warn',
      content: '修改修行开始日期将仅影响此后的进度判定（第N天/阶段），历史记录的 stage/积分不回溯重算。确定继续？',
      actions: [
        { label: '取消', type: 'default', onAction: closeDialog },
        {
          label: '确认修改',
          type: 'primary',
          onAction: async () => {
            setSaving('startDate');
            try {
              const r = await userApi.changeCultivationStart(startDate);
              // 刷新 AuthContext.user + Layout 进度条
              await refreshUser();
              window.dispatchEvent(new Event('hdf:progress-refresh'));
              setDialog({
                open: true,
                title: '修改成功',
                variant: 'success',
                content: `【系统提示】修行开始日期已更新为 ${r.cultivation_start_date}。`,
              });
            } catch (e) {
              setDialog({
                open: true,
                title: '修改失败',
                variant: 'warn',
                content: extractError(e),
              });
            } finally {
              setSaving(null);
            }
          },
        },
      ],
    });
  };

  // 修改密码
  const onSavePassword = async () => {
    if (!oldPwd || !newPwd || !confirmPwd) {
      setDialog({ open: true, title: '校验失败', variant: 'warn', content: '请填写全部三个密码字段。' });
      return;
    }
    if (newPwd.length < 6) {
      setDialog({ open: true, title: '校验失败', variant: 'warn', content: '新密码长度至少 6 位。' });
      return;
    }
    if (newPwd !== confirmPwd) {
      setDialog({ open: true, title: '校验失败', variant: 'warn', content: '新密码与确认密码不一致。' });
      return;
    }
    setSaving('password');
    try {
      await userApi.changePassword(oldPwd, newPwd);
      setOldPwd('');
      setNewPwd('');
      setConfirmPwd('');
      setDialog({
        open: true,
        title: '修改成功',
        variant: 'success',
        content: '【系统提示】密码已更新。下次登录请使用新密码。',
      });
    } catch (e) {
      setDialog({
        open: true,
        title: '修改失败',
        variant: 'warn',
        content: extractError(e),
      });
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h2 className="font-mono text-lg tracking-widest text-accent-gold text-glow-gold">系统设置</h2>

      {/* 修行开始日期 */}
      <div className="glass-panel p-4">
        <div className="relative z-10 mb-3 flex items-center justify-between">
          <h3 className="font-mono text-sm tracking-widest text-accent-purple text-glow-purple">
            修行开始日期
          </h3>
          <span className="text-[10px] text-text-dim">
            <span className="sys-prefix">【系统提示】</span>修改后仅影响后续判定
          </span>
        </div>
        <div className="relative z-10 mb-2 text-xs text-text-dim">
          当前值：<span className="font-mono text-text-main">{user?.cultivation_start_date ?? '—'}</span>
        </div>
        <div className="relative z-10 flex flex-wrap gap-2">
          <input
            type="date"
            className="neon-input font-mono flex-1 min-w-[200px]"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <button
            type="button"
            className="gold-btn px-5 font-mono tracking-widest disabled:opacity-50"
            onClick={onSaveStartDate}
            disabled={saving === 'startDate'}
          >
            {saving === 'startDate' ? '保存中……' : '修改'}
          </button>
        </div>
      </div>

      {/* 修改密码 */}
      <div className="glass-panel p-4">
        <div className="relative z-10 mb-3">
          <h3 className="font-mono text-sm tracking-widest text-accent-purple text-glow-purple">
            修改密码
          </h3>
        </div>
        <div className="relative z-10 space-y-3">
          <div>
            <label className="mb-1 block text-xs text-text-dim">旧密码 / CURRENT</label>
            <input
              type="password"
              className="neon-input font-mono"
              value={oldPwd}
              onChange={(e) => setOldPwd(e.target.value)}
              autoComplete="current-password"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-text-dim">新密码 / NEW（至少 6 位）</label>
            <input
              type="password"
              className="neon-input font-mono"
              value={newPwd}
              onChange={(e) => setNewPwd(e.target.value)}
              autoComplete="new-password"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-text-dim">确认新密码 / CONFIRM</label>
            <input
              type="password"
              className="neon-input font-mono"
              value={confirmPwd}
              onChange={(e) => setConfirmPwd(e.target.value)}
              autoComplete="new-password"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="gold-btn px-5 font-mono tracking-widest disabled:opacity-50"
              onClick={onSavePassword}
              disabled={saving === 'password'}
            >
              {saving === 'password' ? '保存中……' : '保存修改'}
            </button>
          </div>
        </div>
      </div>

      <SystemDialog
        open={dialog.open}
        title={dialog.title}
        variant={dialog.variant}
        content={dialog.content}
        actions={dialog.actions ?? [{ label: '确定', type: 'primary' }]}
        onClose={closeDialog}
      />
    </div>
  );
}
