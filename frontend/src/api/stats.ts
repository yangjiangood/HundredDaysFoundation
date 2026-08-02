import client from './client';

export interface OverviewStageItem {
  stage: string; // pain/repair/transform
  label: string;
  merit: number;
  days: number;
  violations: number;
}

export interface OverviewResp {
  cumulative_merit: number;
  checkin_days: number;
  violation_count: number;
  task_completion_rate: number; // 0-1
  stages: OverviewStageItem[]; // 长度 3
}

export interface MeritTrendPoint {
  record_date: string;
  merit_total: number;
}

export interface MeritTrendResp {
  trend: MeritTrendPoint[];
}

export interface TaskRateResp {
  rates: {
    work: number;
    study: number;
    training: number;
    sleep: number;
    finance: number;
  };
}

export interface ViolationDistItem {
  rule_type: string;
  rule_name: string;
  c: number;
}

export interface ViolationDistResp {
  distribution: ViolationDistItem[];
}

export interface TrainingStatsResp {
  home: {
    count: number;
    warmup: number;
    dead_bug: number;
    pushup: number;
    kegel: number;
  };
  gym: {
    count: number;
    total_duration: number; // 分钟
  };
}

export interface StageSummaryResp {
  stage: string;
  label: string;
  days: number;
  merit: number;
  violations: number;
  perfect_days: number;
  task_completion_rate: number;
}

export interface Achievement {
  key: string;
  name: string;
  unlocked: boolean;
  desc: string;
}

export interface CompletionReviewResp {
  cumulative_merit: number;
  checkin_days: number;
  perfect_days: number;
  violation_count: number;
  stages: OverviewStageItem[];
  merit_trend: MeritTrendPoint[];
  achievements: Achievement[];
}

export const statsApi = {
  overview: () => client.get<OverviewResp>('/stats/overview').then((r) => r.data),
  meritTrend: () => client.get<MeritTrendResp>('/stats/merit-trend').then((r) => r.data),
  taskRate: () => client.get<TaskRateResp>('/stats/task-rate').then((r) => r.data),
  violationDist: () => client.get<ViolationDistResp>('/stats/violation-distribution').then((r) => r.data),
  training: () => client.get<TrainingStatsResp>('/stats/training').then((r) => r.data),
  stageSummary: (stage: string) => client.get<StageSummaryResp>('/stats/stage-summary', { params: { stage } }).then((r) => r.data),
  completionReview: () => client.get<CompletionReviewResp>('/stats/completion-review').then((r) => r.data),
};
