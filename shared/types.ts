// 共享类型与常量（前后端通用，无运行时依赖）

// ============ 枚举类型 ============
export type Stage = 'pain' | 'repair' | 'transform' | 'completed';
export type TrainingMode = 'home' | 'gym';
export type RuleType = 'lust' | 'phone_in_bed' | 'late_sleep' | 'task_miss';
export type MeritCategory = 'task_bonus' | 'full_bonus' | 'penalty';

// ============ 业务常量 ============

// 阶段区间（第 N 天，与方案 5.2.3 一致）
export const STAGE_RANGES = {
  pain: [1, 30],
  repair: [31, 60],
  transform: [61, 100],
} as const;

// 积分规则常量（与方案 5.2.2 一致）
export const MERIT = {
  TASK_BONUS: 10,        // 单项任务完成奖励
  FULL_BONUS: 20,        // 五项全完成额外奖励
  PENALTY_PHONE: 15,     // 卧床私持手机
  PENALTY_LATE: 10,      // 熬夜超时
  PENALTY_TASK_MISS: 10, // 任务未完成（每项）
} as const;

// 安寝判定常量（分钟数，已跨午夜归一化；与方案 5.2.2 一致）
export const SLEEP = {
  STANDARD: '23:30',    // 标准时间
  PERFECT_MIN: 1410,    // 23:30 = 完美上限
  THRESHOLD_MIN: 1440,  // 00:00 = 宽松阈值上限（超过即熬夜）
} as const;

// 修行总周期
export const TOTAL_DAYS = 100;

// ============ 实体类型 ============
export interface User {
  id: number;
  username: string;
  cultivation_start_date: string; // YYYY-MM-DD
  created_at: string;
}

export interface DailyRecord {
  id: number;
  user_id: number;
  record_date: string; // YYYY-MM-DD
  task_work: number;
  task_study: number;
  task_training: number;
  task_sleep: number;     // 系统自动判定，不可手勾
  task_finance: number;
  training_mode: TrainingMode | null;
  bed_time: string | null; // HH:MM 上床收纳手机时间
  phone_in_bed: number;
  insight: string | null;
  merit_total: number;
  stage: Stage;
  created_at: string;
  updated_at: string;
}

export interface BodyTrainingRecord {
  id: number;
  user_id: number;
  record_date: string;
  mode: TrainingMode;
  warmup_done: number;     // 居家：热身激活
  dead_bug_done: number;   // 居家：静态死虫
  pushup_done: number;     // 居家：跪姿俯卧撑
  kegel_done: number;      // 居家：凯格尔
  gym_plan: string | null; // 健身房：训练计划
  gym_volume: string | null;
  duration_min: number | null;
  remark: string | null;
  created_at: string;
}

export interface ViolationLog {
  id: number;
  user_id: number;
  record_date: string;
  rule_type: RuleType;
  rule_name: string;
  penalty: number;
  note: string | null;
  review_required: number; // 1=需复盘（禁色戒）
  reviewed: number;        // 1=已复盘（落实 5.3.1）
  created_at: string;
}

export interface ReflectionNote {
  id: number;
  violation_id: number;
  user_id: number;
  content: string;
  created_at: string;
}

export interface MeritLog {
  id: number;
  user_id: number;
  record_date: string;
  change: number;
  reason: string;
  category: MeritCategory;
  created_at: string;
}
