import React, { useCallback, useEffect, useState } from 'react';
import { statsApi, type OverviewResp, type MeritTrendResp, type TaskRateResp, type ViolationDistResp, type TrainingStatsResp } from '../api/stats';
import { extractError } from '../api/client';
import SystemDialog from '../components/SystemDialog';
import OverviewCard from '../components/stats/OverviewCard';
import StageSummary from '../components/stats/StageSummary';
import MeritTrendChart from '../components/stats/MeritTrendChart';
import TaskRateChart from '../components/stats/TaskRateChart';
import ViolationBarChart from '../components/stats/ViolationBarChart';
import AIMentorCard from '../components/stats/AIMentorCard';
import { checkinApi, type ProgressResp } from '../api/checkin';

type TrainTab = 'home' | 'gym';

const HOME_ITEMS: { key: keyof TrainingStatsResp['home']; label: string; max?: number }[] = [
  { key: 'warmup', label: '热身激活' },
  { key: 'dead_bug', label: '静态死虫' },
  { key: 'pushup', label: '跪姿俯卧撑' },
  { key: 'kegel', label: '凯格尔' },
];

export default function Stats() {
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<OverviewResp | null>(null);
  const [trend, setTrend] = useState<MeritTrendResp | null>(null);
  const [taskRate, setTaskRate] = useState<TaskRateResp | null>(null);
  const [violation, setViolation] = useState<ViolationDistResp | null>(null);
  const [training, setTraining] = useState<TrainingStatsResp | null>(null);
  const [progress, setProgress] = useState<ProgressResp | null>(null);
  const [trainTab, setTrainTab] = useState<TrainTab>('home');
  const [dialog, setDialog] = useState<{ title: string; content: string; variant?: 'warn' } | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [o, t, tr, v, train, p] = await Promise.all([
        statsApi.overview(),
        statsApi.meritTrend(),
        statsApi.taskRate(),
        statsApi.violationDist(),
        statsApi.training(),
        checkinApi.progress(),
      ]);
      setOverview(o);
      setTrend(t);
      setTaskRate(tr);
      setViolation(v);
      setTraining(train);
      setProgress(p);
    } catch (e) {
      setDialog({ title: '加载失败', content: extractError(e), variant: 'warn' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl py-20 text-center">
        <div className="glass-panel inline-block px-8 py-6 font-mono text-sm text-accent-purple text-glow-purple">
          <div className="animate-pulse-glow">◈ 统计计算中 ◈</div>
          <div className="mt-1 text-xs text-text-dim">
            <span className="sys-prefix">【系统提示】</span>正在聚合修行数据……
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {/* 顶部概览 */}
      {overview && <OverviewCard overview={overview} />}

      {/* 三阶段汇总 */}
      {overview && <StageSummary stages={overview.stages} />}

      {/* AI 修行导师 */}
      {progress && <AIMentorCard currentStage={progress.stage} />}

      {/* 折线图 */}
      {trend && <MeritTrendChart trend={trend.trend} />}

      {/* 两列：任务完成率 + 违戒分布 */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {taskRate && <TaskRateChart rates={taskRate.rates} />}
        {violation && <ViolationBarChart distribution={violation.distribution} />}
      </div>

      {/* 淬炼统计 Tab */}
      {training && (
        <div className="glass-panel p-4">
          <div className="relative z-10 mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-mono text-sm tracking-widest text-accent-purple text-glow-purple">淬炼统计</h3>
            <div className="flex overflow-hidden rounded-lg border border-border-glow">
              {(['home', 'gym'] as TrainTab[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`px-3 py-1.5 text-xs font-mono transition-all ${
                    trainTab === t
                      ? 'bg-accent-purple/30 text-accent-purple text-glow-purple'
                      : 'bg-black/30 text-text-dim hover:text-text-main'
                  }`}
                  onClick={() => setTrainTab(t)}
                >
                  {t === 'home' ? '居家模式' : '健身房模式'}
                </button>
              ))}
            </div>
          </div>

          {trainTab === 'home' ? (
            <div className="relative z-10 space-y-2">
              <div className="mb-2 text-xs text-text-dim">
                居家训练总次数：<span className="font-mono text-accent-purple">{training.home.count}</span>
              </div>
              {HOME_ITEMS.map((item) => {
                const value = training.home[item.key] as number;
                const max = Math.max(1, training.home.count);
                const pct = Math.round((value / max) * 100);
                return (
                  <div key={item.key}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-text-dim">{item.label}</span>
                      <span className="font-mono text-accent-purple">
                        {value}/{max} ({pct}%)
                      </span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-black/50 border border-border-glow/40">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          background: 'linear-gradient(90deg, #a855f7, #7df9ff)',
                          boxShadow: '0 0 8px #a855f788',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="relative z-10 grid grid-cols-2 gap-3">
              <div className="rounded border border-border-glow/50 bg-black/30 p-3">
                <div className="text-[10px] text-text-dim">健身房训练次数</div>
                <div className="mt-1 font-mono text-2xl font-bold text-accent-gold text-glow-gold">
                  {training.gym.count}
                </div>
                <div className="text-[10px] text-text-dim/70">次</div>
              </div>
              <div className="rounded border border-border-glow/50 bg-black/30 p-3">
                <div className="text-[10px] text-text-dim">累计训练时长</div>
                <div className="mt-1 font-mono text-2xl font-bold text-accent-gold text-glow-gold">
                  {(training.gym.total_duration / 60).toFixed(1)}
                </div>
                <div className="text-[10px] text-text-dim/70">小时（{training.gym.total_duration} 分钟）</div>
              </div>
            </div>
          )}
        </div>
      )}

      <SystemDialog
        open={!!dialog}
        title={dialog?.title ?? ''}
        variant={dialog?.variant}
        content={dialog?.content ?? ''}
        onClose={() => setDialog(null)}
        actions={[{ label: '重试', type: 'primary', onAction: () => { setDialog(null); loadAll(); } }]}
      />
    </div>
  );
}
