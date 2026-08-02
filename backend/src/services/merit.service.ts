import { db } from '../db';
import { MeritCategory, MERIT, RuleType, SLEEP } from '../../../shared/types';

// ===== bed_time 跨午夜归一化（方案 5.2.2）=====
// HH:MM → 归一化分钟数 T；HH∈[22,23] 当晚，HH∈[0,5] 次日凌晨(+1440)，其余/空 → null
export function normalizeBedTime(bedTime: string | null): number | null {
  if (!bedTime) return null;
  const m = bedTime.match(/^(\d{2}):(\d{2})$/);
  if (!m) return null;
  const h = parseInt(m[1], 10);
  const min = parseInt(m[2], 10);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  const base = h * 60 + min;
  if (h >= 22 && h <= 23) return base;       // 当晚
  if (h >= 0 && h <= 5) return base + 1440;  // 次日凌晨
  return null;                                // 白天异常
}

// ===== task_sleep 自动判定（不可手勾）=====
export function calcTaskSleep(phoneInBed: number, bedTime: string | null): {
  taskSleep: number;
  violations: { ruleType: RuleType; penalty: number }[];
} {
  const violations: { ruleType: RuleType; penalty: number }[] = [];
  const T = normalizeBedTime(bedTime);
  if (T === null) return { taskSleep: 0, violations }; // 留空/异常 → 未完成
  if (phoneInBed === 1) violations.push({ ruleType: 'phone_in_bed', penalty: MERIT.PENALTY_PHONE });
  if (T > SLEEP.THRESHOLD_MIN) violations.push({ ruleType: 'late_sleep', penalty: MERIT.PENALTY_LATE });
  // 完成条件：phone_in_bed=0 且 T≤1440(00:00)
  const taskSleep = phoneInBed === 0 && T <= SLEEP.THRESHOLD_MIN ? 1 : 0;
  return { taskSleep, violations };
}

const RULE_NAMES: Record<RuleType, string> = {
  lust: '禁色戒',
  phone_in_bed: '卧床私持手机',
  late_sleep: '熬夜超时',
  task_miss: '任务未完成',
};

// ===== 积分核算主函数（严格对应方案 5.2.2 + 附录C）=====
export interface MeritInput {
  task_work: number; task_study: number; task_training: number; task_finance: number;
  phone_in_bed: number; bed_time: string | null; hasLustViolation: boolean;
}
export interface MeritResult {
  merit_total: number; task_sleep: number;
  violations: { rule_type: RuleType; rule_name: string; penalty: number; review_required: number }[];
  merit_logs: { change: number; reason: string; category: MeritCategory }[];
}

export function calcMerit(input: MeritInput): MeritResult {
  const { taskSleep, violations: sleepViolations } = calcTaskSleep(input.phone_in_bed, input.bed_time);

  // 禁色戒最高优先级：清零，不再叠加其他扣减（方案 5.2.2 注1）
  if (input.hasLustViolation) {
    return {
      merit_total: 0,
      task_sleep: taskSleep,
      violations: [{ rule_type: 'lust', rule_name: RULE_NAMES.lust, penalty: 0, review_required: 1 }],
      merit_logs: [{ change: 0, reason: '禁色戒触发，当日积分清零', category: 'penalty' }],
    };
  }

  const violations: MeritResult['violations'] = [];
  const merit_logs: MeritResult['merit_logs'] = [];

  // 任务奖励：每项 +10
  const tasksDone = input.task_work + input.task_study + input.task_training + input.task_finance + taskSleep;
  const taskBonus = tasksDone * MERIT.TASK_BONUS;
  if (taskBonus > 0) merit_logs.push({ change: taskBonus, reason: `完成 ${tasksDone} 项修行任务`, category: 'task_bonus' });

  // 圆满奖励：五项全完成 +20
  const fullBonus = tasksDone === 5 ? MERIT.FULL_BONUS : 0;
  if (fullBonus > 0) merit_logs.push({ change: fullBonus, reason: '五项圆满，额外奖励', category: 'full_bonus' });

  // 违戒扣减：phone + late（来自 task_sleep 判定）
  let penaltyTotal = 0;
  for (const v of sleepViolations) {
    violations.push({ rule_type: v.ruleType, rule_name: RULE_NAMES[v.ruleType], penalty: v.penalty, review_required: 0 });
    merit_logs.push({ change: -v.penalty, reason: RULE_NAMES[v.ruleType], category: 'penalty' });
    penaltyTotal += v.penalty;
  }

  // task_miss 缺项扣减：每缺 1 项 -10
  const missCount = 5 - tasksDone;
  if (missCount > 0) {
    const missPenalty = missCount * MERIT.PENALTY_TASK_MISS;
    violations.push({ rule_type: 'task_miss', rule_name: RULE_NAMES.task_miss, penalty: missPenalty, review_required: 0 });
    merit_logs.push({ change: -missPenalty, reason: `任务未完成 ${missCount} 项`, category: 'penalty' });
    penaltyTotal += missPenalty;
  }

  const merit_total = Math.max(0, taskBonus + fullBonus - penaltyTotal);
  return { merit_total, task_sleep: taskSleep, violations, merit_logs };
}

// ===== 重新核算某日积分（供模块D禁色戒触发复用）=====
// 读取 daily_records + 当日违戒，重算 merit_total 与 merit_logs；不动 violation_logs
export function recalcForDate(userId: number, recordDate: string): void {
  const record = db.prepare('SELECT * FROM daily_records WHERE user_id=? AND record_date=?').get(userId, recordDate) as
    | { id: number; task_work: number; task_study: number; task_training: number; task_finance: number; phone_in_bed: number; bed_time: string | null }
    | undefined;
  if (!record) return; // 当日未打卡，无需重算
  const hasLust = !!db.prepare("SELECT 1 FROM violation_logs WHERE user_id=? AND record_date=? AND rule_type='lust' LIMIT 1").get(userId, recordDate);
  const result = calcMerit({
    task_work: record.task_work, task_study: record.task_study, task_training: record.task_training, task_finance: record.task_finance,
    phone_in_bed: record.phone_in_bed, bed_time: record.bed_time, hasLustViolation: hasLust,
  });
  const tx = db.transaction(() => {
    db.prepare("UPDATE daily_records SET merit_total=?, task_sleep=?, updated_at=datetime('now') WHERE id=?")
      .run(result.merit_total, result.task_sleep, record.id);
    db.prepare('DELETE FROM merit_logs WHERE user_id=? AND record_date=?').run(userId, recordDate);
    for (const log of result.merit_logs) {
      db.prepare("INSERT INTO merit_logs (user_id, record_date, change, reason, category, created_at) VALUES (?,?,?,?,?, datetime('now'))")
        .run(userId, recordDate, log.change, log.reason, log.category);
    }
  });
  tx();
}
