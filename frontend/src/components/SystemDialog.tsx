import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export interface DialogAction {
  label: string;
  type?: 'primary' | 'gold' | 'danger' | 'default';
  onAction?: () => void;
}

export interface SystemDialogProps {
  open: boolean;
  title: string;          // 系统流标题（自动加【】包裹）
  content: React.ReactNode;
  actions?: DialogAction[];
  dismissible?: boolean;  // 是否允许点遮罩关闭，默认 true
  onClose?: () => void;
  variant?: 'info' | 'warn' | 'success';
}

const variantColor: Record<NonNullable<SystemDialogProps['variant']>, string> = {
  info: '#a855f7',
  warn: '#ef4444',
  success: '#22c55e',
};

export default function SystemDialog({
  open,
  title,
  content,
  actions = [],
  dismissible = true,
  onClose,
  variant = 'info',
}: SystemDialogProps) {
  const accent = variantColor[variant];
  const handleMask = () => {
    if (dismissible && onClose) onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          {/* 遮罩 */}
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={handleMask}
          />
          {/* 弹窗本体 */}
          <motion.div
            className="glass-panel relative z-10 w-full max-w-md p-6"
            style={{
              borderColor: accent,
              boxShadow: `0 0 30px ${accent}66, inset 0 0 20px ${accent}22`,
            }}
            initial={{ scale: 0.85, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.85, y: 20, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
          >
            {/* 扫描线动画层 */}
            <div
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl"
              style={{ opacity: 0.25 }}
            >
              <div
                className="absolute left-0 right-0 h-8 animate-scan"
                style={{
                  background: `linear-gradient(180deg, transparent, ${accent}55, transparent)`,
                }}
              />
            </div>

            {/* 标题 */}
            <div className="relative z-10 mb-3 flex items-center gap-2">
              <span
                className="inline-block h-2 w-2 animate-pulse-glow rounded-full"
                style={{ background: accent, boxShadow: `0 0 8px ${accent}` }}
              />
              <h3
                className="font-mono text-lg font-semibold tracking-wider"
                style={{ color: accent, textShadow: `0 0 8px ${accent}aa` }}
              >
                【{title}】
              </h3>
            </div>

            {/* 内容 */}
            <div className="relative z-10 max-h-[60vh] overflow-y-auto whitespace-pre-wrap font-zh text-sm leading-relaxed text-text-main">
              <span className="sys-prefix">【系统提示】</span>
              {content}
            </div>

            {/* 操作按钮 */}
            {actions.length > 0 && (
              <div className="relative z-10 mt-5 flex flex-wrap justify-end gap-2">
                {actions.map((a, i) => {
                  const cls =
                    a.type === 'gold'
                      ? 'gold-btn'
                      : a.type === 'danger'
                        ? 'neon-btn'
                        : a.type === 'primary'
                          ? 'neon-btn'
                          : 'neon-btn';
                  const style: React.CSSProperties =
                    a.type === 'danger'
                      ? { borderColor: '#ef4444', color: '#ef4444', textShadow: '0 0 6px #ef4444aa' }
                      : {};
                  return (
                    <button
                      key={i}
                      className={cls}
                      style={style}
                      onClick={() => {
                        a.onAction?.();
                        if (dismissible) onClose?.();
                      }}
                    >
                      {a.label}
                    </button>
                  );
                })}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
