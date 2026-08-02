import client from './client';
import type { DailyRecord, BodyTrainingRecord, ViolationLog, MeritLog, Stage, TrainingMode } from '@shared/types';

// GET /api/checkin/today
export interface TodayResp {
  record: (DailyRecord & { training?: BodyTrainingRecord }) | null;
  day_number: number;
  stage: Stage;
  today: string;
}

// GET /api/checkin/progress
export interface ProgressResp {
  day_number: number;
  stage: Stage;
  total_days: number;
  cumulative_merit: number;
  stage_merit: number;
  cultivation_start_date: string;
}

// POST /api/checkin/submit 请求体
export interface SubmitBody {
  record_date?: string;
  task_work: boolean;
  task_study: boolean;
  task_training: boolean;
  task_finance: boolean;
  phone_in_bed: boolean;
  bed_time: string | null;
  insight: string | null;
  training_mode: TrainingMode | null;
  training?: HomeTraining | GymTraining | null;
}

export interface HomeTraining {
  warmup_done: boolean;
  dead_bug_done: boolean;
  pushup_done: boolean;
  kegel_done: boolean;
  remark?: string | null;
}

export interface GymTraining {
  gym_plan?: string | null;
  gym_volume?: string | null;
  duration_min?: number | null;
  remark?: string | null;
}

export interface SubmitResp {
  record: DailyRecord;
  training: BodyTrainingRecord | null;
  violations: ViolationLog[];
  merit_logs: MeritLog[];
  day_number: number;
  stage: Stage;
}

// GET /api/checkin/:date 某日详情（含 training/violations/merit_logs/reflections）
export interface DetailResp {
  record: DailyRecord | null;
  training: BodyTrainingRecord | null;
  violations: ViolationLog[];
  merit_logs: MeritLog[];
  reflections: { id: number; violation_id: number; content: string; created_at: string }[];
}

// GET /api/checkin/list/page 档案列表分页
export interface ListPageResp {
  list: DailyRecord[];
  total: number;
  page: number;
  size: number;
}

export const checkinApi = {
  today: () => client.get<TodayResp>('/checkin/today').then((r) => r.data),
  progress: () => client.get<ProgressResp>('/checkin/progress').then((r) => r.data),
  submit: (body: SubmitBody) => client.post<SubmitResp>('/checkin/submit', body).then((r) => r.data),
  detail: (date: string) => client.get<DetailResp>(`/checkin/${date}`).then((r) => r.data),
  listPage: (page = 1, size = 20, stage?: string) =>
    client
      .get<ListPageResp>('/checkin/list/page', {
        params: { page, size, ...(stage ? { stage } : {}) },
      })
      .then((r) => r.data),
};
