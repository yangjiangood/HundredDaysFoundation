import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import { checkinApi, type SubmitResp } from '../api/checkin';
import { violationApi } from '../api/violation';
import { configApi } from '../api/config';
import { extractError } from '../api/client';
import { previewSleep } from '../utils/sleep';
import { useAuth } from '../context/AuthContext';
import type { ViolationLog, TrainingMode, Stage } from '@shared/types';
import SystemDialog from '../components/SystemDialog';
import TaskChecklist, { type TaskState } from '../components/dashboard/TaskChecklist';
import TrainingForm, { type TrainingValue } from '../components/dashboard/TrainingForm';
import SleepSection from '../components/dashboard/SleepSection';
import MeritBreakdown from '../components/dashboard/MeritBreakdown';
import ReviewModal from '../components/dashboard/ReviewModal';
import StageTransitionDialog from '../components/dashboard/StageTransitionDialog';
import CompletionRitualDialog from '../components/dashboard/CompletionRitualDialog';

// 阶段顺序（用于进阶判定）
const STAGE_ORDER: Stage[] = ['pain', 'repair', 'transform', 'completed'];

export default function Dashboard() {
  const { user } = useAuth();
  // 基础状态
  const [loading, setLoading] = useState(true);
  const [dayNumber, setDayNumber] = useState(1);
  const [stage, setStage] = useState<string>('pain');
  const [today, setToday] = useState<string>('');
  const [submitted, setSubmitted] = useState(false); // 当日是否已提交
  const [lastSubmit, setLastSubmit] = useState<SubmitResp | null>(null);

  // 表单状态
  const [tasks, setTasks] = useState<TaskState>({
    task_work: false,
    task_study: false,
    task_training: false,
    task_finance: false,
  });
  const [trainingMode, setTrainingMode] = useState<TrainingMode>('home');
  const [training, setTraining] = useState<TrainingValue>(null);
  const [bedTime, setBedTime] = useState('');
  const [phoneInBed, setPhoneInBed] = useState(false);
  const [insight, setInsight] = useState('');

  // 弹窗状态
  const [pendingReview, setPendingReview] = useState<ViolationLog | null>(null);
  const [dialog, setDialog] = useState<{
    open: boolean;
    title: string;
    variant?: 'info' | 'warn' | 'success';
    content: React.ReactNode;
    actions?: { label: string; type?: 'primary' | 'gold' | 'danger'; onAction?: () => void }[];
  } | null>(null);
  const [meditationOpen, setMeditationOpen] = useState(false);
  const [meditationText, setMeditationText] = useState('');
  const [lustConfirmOpen, setLustConfirmOpen] = useState(false);
  const [stageDialogOpen, setStageDialogOpen] = useState(false);
  const [completionRitualOpen, setCompletionRitualOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [lustLoading, setLustLoading] = useState(false);

  // 安寝判定预览（基于当前表单输入）
  const sleepPreview = useMemo(() => previewSleep(phoneInBed, bedTime || null), [phoneInBed, bedTime]);

  // 加载当日数据
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [todayResp, reviewResp] = await Promise.all([
        checkinApi.today(),
        violationApi.pendingReview(),
      ]);
      setDayNumber(todayResp.day_number);
      setStage(todayResp.stage);
      setToday(todayResp.today);
      setPendingReview(reviewResp.pending);

      const r = todayResp.record;
      if (r) {
        // 回填已有记录
        setSubmitted(true);
        setTasks({
          task_work: !!r.task_work,
          task_study: !!r.task_study,
          task_training: !!r.task_training,
          task_finance: !!r.task_finance,
        });
        setTrainingMode(r.training_mode ?? (todayResp.stage === 'pain' ? 'home' : 'gym'));
        setBedTime(r.bed_time ?? '');
        setPhoneInBed(!!r.phone_in_bed);
        setInsight(r.insight ?? '');
        // 调用 detail 获取完整 training/violations/merit_logs（today 不返回这些）
        const detail = await checkinApi.detail(todayResp.today);
        // 回填训练记录
        if (detail.training) {
          const t = detail.training;
          if (t.mode === 'home') {
            setTraining({
              warmup_done: !!t.warmup_done,
              dead_bug_done: !!t.dead_bug_done,
              pushup_done: !!t.pushup_done,
              kegel_done: !!t.kegel_done,
              remark: t.remark,
            });
          } else {
            setTraining({
              gym_plan: t.gym_plan,
              gym_volume: t.gym_volume,
              duration_min: t.duration_min,
              remark: t.remark,
            });
          }
        }
        // 构造 lastSubmit 用于展示已提交结果（含完整 violations + merit_logs）
        setLastSubmit({
          record: r,
          training: detail.training,
          violations: detail.violations,
          merit_logs: detail.merit_logs,
          day_number: todayResp.day_number,
          stage: todayResp.stage,
        });
      } else {
        // 空记录，使用阶段默认模式
        setSubmitted(false);
        setTrainingMode(todayResp.stage === 'pain' ? 'home' : 'gym');
        setTraining(
          todayResp.stage === 'pain'
            ? { warmup_done: false, dead_bug_done: false, pushup_done: false, kegel_done: false, remark: null }
            : { gym_plan: null, gym_volume: null, duration_min: null, remark: null }
        );
      }

      // 阶段切换提示（localStorage 持久化已通知阶段，支持补弹，多用户隔离）
      const uid = user?.id;
      if (uid != null) {
        const stageKey = `hdf_notified_stage_${uid}`;
        const completionKey = `hdf_completion_ritual_watched_${uid}`;
        const notified = localStorage.getItem(stageKey) as Stage | null;
        const curIdx = STAGE_ORDER.indexOf(todayResp.stage as Stage);
        const oldIdx = notified ? STAGE_ORDER.indexOf(notified) : -1;
        if (todayResp.stage === 'completed') {
          // completed 阶段由圆满仪式接管
          if (!localStorage.getItem(completionKey)) {
            setCompletionRitualOpen(true);
          }
        } else if (curIdx > oldIdx && curIdx >= 1) {
          // 阶段进阶（非首次 pain），弹窗
          setStageDialogOpen(true);
        }
        // 无论是否弹窗都更新 localStorage
        localStorage.setItem(stageKey, todayResp.stage);
      }
    } catch (err) {
      setDialog({
        open: true,
        title: '加载失败',
        variant: 'warn',
        content: extractError(err),
        actions: [{ label: '重试', type: 'primary', onAction: () => loadData() }],
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // 重新检测待复盘
  const refreshPendingReview = useCallback(async () => {
    try {
      const resp = await violationApi.pendingReview();
      setPendingReview(resp.pending);
    } catch {
      /* ignore */
    }
  }, []);

  // 躯体淬炼校验：勾选 task_training 时必须填训练记录
  const trainingValid = useMemo(() => {
    if (!tasks.task_training) return true;
    if (!training) return false;
    if (trainingMode === 'home') {
      const h = training as { warmup_done: boolean; dead_bug_done: boolean; pushup_done: boolean; kegel_done: boolean };
      return h.warmup_done || h.dead_bug_done || h.pushup_done || h.kegel_done;
    }
    const g = training as { gym_plan?: string | null };
    return !!(g.gym_plan && g.gym_plan.trim());
  }, [tasks.task_training, training, trainingMode]);

  // 提交修行
  const onSubmit = async () => {
    if (tasks.task_training && !trainingValid) {
      setDialog({
        open: true,
        title: '校验失败',
        variant: 'warn',
        content: '勾选躯体淬炼需填写训练模式与训练记录（居家至少勾选一项，健身房需填写训练计划）。',
      });
      return;
    }
    setSubmitting(true);
    try {
      const resp = await checkinApi.submit({
        task_work: tasks.task_work,
        task_study: tasks.task_study,
        task_training: tasks.task_training,
        task_finance: tasks.task_finance,
        phone_in_bed: phoneInBed,
        bed_time: bedTime || null,
        insight: insight || null,
        training_mode: tasks.task_training ? trainingMode : null,
        training: tasks.task_training ? training : null,
      });
      setLastSubmit(resp);
      setSubmitted(true);
      // 通知 Layout 刷新进度
      window.dispatchEvent(new Event('hdf:progress-refresh'));
      setDialog({
        open: true,
        title: '修行已记录',
        variant: 'success',
        content: (
          <div className="space-y-3">
            <div className="text-sm">
              修行第 {resp.day_number} 天，阶段 {resp.stage}，当日积分{' '}
              <span className="font-mono text-accent-gold text-glow-gold">{resp.record.merit_total}</span>
            </div>
            <MeritBreakdown
              meritTotal={resp.record.merit_total}
              meritLogs={resp.merit_logs}
              violations={resp.violations}
            />
          </div>
        ),
      });
    } catch (err) {
      setDialog({
        open: true,
        title: '提交失败',
        variant: 'warn',
        content: extractError(err),
      });
    } finally {
      setSubmitting(false);
    }
  };

  // 禁色戒忏悔
  const onLustConfirm = async () => {
    setLustConfirmOpen(false);
    setLustLoading(true);
    try {
      await violationApi.lust(today || undefined);
      // 触发后刷新待复盘 + 当日记录 + 顶部进度条
      await Promise.all([refreshPendingReview(), loadData()]);
      window.dispatchEvent(new Event('hdf:progress-refresh'));
      setDialog({
        open: true,
        title: '禁色戒已触发',
        variant: 'warn',
        content:
          '禁色戒已记录，当日修行积分清零。系统已开启强制复盘，宿主须撰写违戒复盘方可继续修行。',
      });
    } catch (err) {
      setDialog({
        open: true,
        title: '触发失败',
        variant: 'warn',
        content: extractError(err),
      });
    } finally {
      setLustLoading(false);
    }
  };

  // 静心指引
  const onMeditation = async () => {
    setMeditationOpen(true);
    if (!meditationText) {
      try {
        const resp = await configApi.meditation();
        setMeditationText(resp.text);
      } catch (err) {
        setMeditationText('静心指引加载失败：' + extractError(err));
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="glass-panel px-8 py-6 text-center font-mono text-sm text-accent-purple text-glow-purple">
          <div className="mb-2 animate-pulse-glow">◈ 修行面板加载中 ◈</div>
          <div className="text-xs text-text-dim">
            <span className="sys-prefix">【系统提示】</span>正在同步当日修行数据……
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {/* 顶部今日积分概览 */}
      <motion.div
        className="glass-panel p-4"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="relative z-10 flex items-center justify-between">
          <div>
            <div className="text-xs text-text-dim">今日修行积分</div>
            <div className="font-mono text-4xl font-bold text-accent-gold text-glow-gold">
              {lastSubmit?.record?.merit_total ?? 0}
            </div>
          </div>
          <div className="text-right text-xs text-text-dim">
            <div>
              {submitted ? (
                <span className="text-success">✓ 今日已打卡</span>
              ) : (
                <span className="text-accent-purple">待提交修行</span>
              )}
            </div>
            <div className="mt-1">
              第 {dayNumber} 天 · {today}
            </div>
          </div>
        </div>
      </motion.div>

      {/* 四项任务勾选 */}
      <TaskChecklist
        state={tasks}
        onChange={(patch) => setTasks((s) => ({ ...s, ...patch }))}
        sleepStatus={sleepPreview.status}
        sleepHint={sleepPreview.hint}
        taskSleep={lastSubmit?.record?.task_sleep ?? 0}
      />

      {/* 躯体淬炼表单（勾选 task_training 时展开） */}
      {tasks.task_training && (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
          <TrainingForm
            mode={trainingMode}
            onModeChange={setTrainingMode}
            value={training}
            onChange={setTraining}
          />
          {!trainingValid && (
            <div className="mt-2 text-xs text-danger">
              <span className="sys-prefix" style={{ color: '#ef4444' }}>【校验】</span>
              居家至少勾选一项训练，健身房需填写训练计划
            </div>
          )}
        </motion.div>
      )}

      {/* 安寝记录 */}
      <SleepSection
        bedTime={bedTime}
        onBedTimeChange={setBedTime}
        phoneInBed={phoneInBed}
        onPhoneInBedChange={setPhoneInBed}
      />

      {/* 当日感悟 */}
      <div className="glass-panel p-4">
        <div className="relative z-10 mb-2 font-mono text-sm tracking-widest text-accent-purple text-glow-purple">
          当日感悟
        </div>
        <textarea
          className="neon-input relative z-10 min-h-[100px] resize-y text-sm"
          placeholder="记录今日修行心得、杂念起灭、身心变化……"
          value={insight}
          onChange={(e) => setInsight(e.target.value)}
          maxLength={2000}
        />
      </div>

      {/* 操作按钮区 */}
      <div className="flex flex-wrap gap-2">
        <button
          className="gold-btn flex-1 font-mono tracking-widest disabled:opacity-50"
          onClick={onSubmit}
          disabled={submitting}
        >
          {submitting ? '提交中……' : '提交修行'}
        </button>
        <button
          className="neon-btn flex-1 font-mono tracking-widest"
          onClick={onMeditation}
        >
          静心指引
        </button>
        <button
          className="neon-btn flex-1 font-mono tracking-widest disabled:opacity-50"
          style={{ borderColor: '#ef4444', color: '#ef4444', textShadow: '0 0 6px #ef4444aa' }}
          onClick={() => setLustConfirmOpen(true)}
          disabled={lustLoading}
        >
          {lustLoading ? '触发中……' : '忏悔·触犯禁色戒'}
        </button>
      </div>

      {/* 已提交记录的积分明细（持续展示） */}
      {submitted && lastSubmit && (
        <div className="glass-panel p-4">
          <div className="relative z-10 mb-3 font-mono text-sm tracking-widest text-accent-purple text-glow-purple">
            今日积分明细
          </div>
          <div className="relative z-10">
            <MeritBreakdown
              meritTotal={lastSubmit.record.merit_total}
              meritLogs={lastSubmit.merit_logs}
              violations={lastSubmit.violations}
            />
          </div>
        </div>
      )}

      {/* 弹窗集合 */}
      <ReviewModal
        violation={pendingReview}
        onReviewed={() => {
          setPendingReview(null);
          refreshPendingReview();
        }}
        onError={(msg) =>
          setDialog({ open: true, title: '复盘失败', variant: 'warn', content: msg })
        }
      />

      <SystemDialog
        open={lustConfirmOpen}
        title="禁色戒忏悔"
        variant="warn"
        content={
          '宿主确认触犯禁色戒？\n触发后当日修行积分将清零，并强制撰写违戒复盘。请如实记录，归源守一。'
        }
        actions={[
          { label: '取消', type: 'default', onAction: () => setLustConfirmOpen(false) },
          { label: '确认忏悔', type: 'danger', onAction: onLustConfirm },
        ]}
      />

      <SystemDialog
        open={meditationOpen}
        title="静心指引"
        variant="info"
        content={meditationText || '加载中……'}
        actions={[{ label: '归源守一', type: 'gold', onAction: () => setMeditationOpen(false) }]}
      />

      <StageTransitionDialog
        open={stageDialogOpen}
        stage={stage as any}
        dayNumber={dayNumber}
        today={today}
        onClose={() => setStageDialogOpen(false)}
      />

      <CompletionRitualDialog
        open={completionRitualOpen}
        userId={user?.id}
        onClose={() => setCompletionRitualOpen(false)}
      />

      <SystemDialog
        open={!!dialog?.open}
        title={dialog?.title ?? ''}
        variant={dialog?.variant}
        content={dialog?.content ?? ''}
        actions={dialog?.actions ?? [{ label: '确定', type: 'primary' }]}
        onClose={() => setDialog((d) => (d ? { ...d, open: false } : null))}
      />
    </div>
  );
}
