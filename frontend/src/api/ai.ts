import client from './client';

export interface AiStatus {
  enabled: boolean;
}
export interface WeeklyReport {
  period: string;
  summary: string;
  highlights: string[];
  warnings: string[];
  suggestions: string[];
  trend: string;
}
export interface ViolationAnalysis {
  patterns: { rule: string; trigger: string; frequency: string; suggestion: string }[];
  root_cause: string;
  improvement_plan: string;
}
export interface StageReview {
  stage: string;
  review: string;
  score: number;
  strengths: string[];
  next_stage_advice: string;
}

export const aiApi = {
  status: () => client.get<AiStatus>('/ai/status').then((r) => r.data),
  // AI 调用耗时较长，单独设 60s timeout 覆盖全局 15s
  weeklyReport: () =>
    client.post<WeeklyReport | { error: string }>('/ai/weekly-report', {}, { timeout: 60000 }).then((r) => r.data),
  violationAnalysis: () =>
    client.post<ViolationAnalysis | { error: string }>('/ai/violation-analysis', {}, { timeout: 60000 }).then((r) => r.data),
  stageReview: (stage: string) =>
    client.post<StageReview | { error: string }>('/ai/stage-review', { stage }, { timeout: 60000 }).then((r) => r.data),
};
