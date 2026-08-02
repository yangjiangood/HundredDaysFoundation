// 安寝判定预览工具（前端镜像后端 calcTaskSleep，仅用于实时预览，最终以后端 submit 结果为准）
// 严格对应 backend/src/services/merit.service.ts 的 normalizeBedTime + calcTaskSleep 逻辑
import { MERIT, SLEEP } from '@shared/types';
import type { RuleType } from '@shared/types';

// bed_time 跨午夜归一化：HH∈[22,23] 当晚；HH∈[0,5] 次日凌晨(+1440)；其余/空 → null
export function normalizeBedTime(bedTime: string | null): number | null {
  if (!bedTime) return null;
  const m = bedTime.match(/^(\d{2}):(\d{2})$/);
  if (!m) return null;
  const h = parseInt(m[1], 10);
  const min = parseInt(m[2], 10);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  const base = h * 60 + min;
  if (h >= 22 && h <= 23) return base; // 当晚
  if (h >= 0 && h <= 5) return base + 1440; // 次日凌晨
  return null; // 白天异常
}

export interface SleepPreview {
  taskSleep: number;
  violations: { ruleType: RuleType; penalty: number; ruleName: string }[];
  hint: string; // 系统流判定提示
  status: 'perfect' | 'normal' | 'fail' | 'empty';
}

const RULE_NAMES: Record<RuleType, string> = {
  lust: '禁色戒',
  phone_in_bed: '卧床私持手机',
  late_sleep: '熬夜超时',
  task_miss: '任务未完成',
};

// 镜像后端 calcTaskSleep，额外返回 hint 与 status 供 UI 展示
export function previewSleep(phoneInBed: boolean, bedTime: string | null): SleepPreview {
  const phone = phoneInBed ? 1 : 0;
  const T = normalizeBedTime(bedTime);
  const violations: SleepPreview['violations'] = [];

  if (T === null) {
    return {
      taskSleep: 0,
      violations,
      hint: '未录入上床收纳手机时间，安寝持戒判定为未完成',
      status: 'empty',
    };
  }

  if (phone === 1) {
    violations.push({ ruleType: 'phone_in_bed', penalty: MERIT.PENALTY_PHONE, ruleName: RULE_NAMES.phone_in_bed });
  }
  if (T > SLEEP.THRESHOLD_MIN) {
    violations.push({ ruleType: 'late_sleep', penalty: MERIT.PENALTY_LATE, ruleName: RULE_NAMES.late_sleep });
  }

  const taskSleep = phone === 0 && T <= SLEEP.THRESHOLD_MIN ? 1 : 0;

  let hint = '';
  let status: SleepPreview['status'] = 'normal';
  if (taskSleep === 1) {
    if (T < SLEEP.PERFECT_MIN) {
      hint = `完美安寝（${bedTime} 早于 23:30），安寝持戒判定完成`;
      status = 'perfect';
    } else {
      hint = `正常安寝（${bedTime}，23:30~00:00 之间），安寝持戒判定完成`;
      status = 'normal';
    }
  } else {
    if (phone === 1 && T > SLEEP.THRESHOLD_MIN) {
      hint = `卧床持手机且熬夜（${bedTime}），安寝持戒判定未完成，预期扣减 ${MERIT.PENALTY_PHONE + MERIT.PENALTY_LATE}`;
    } else if (phone === 1) {
      hint = `卧床私持手机，安寝持戒判定未完成，预期扣减 ${MERIT.PENALTY_PHONE}`;
    } else {
      hint = `熬夜超时（${bedTime} 超 00:00），安寝持戒判定未完成，预期扣减 ${MERIT.PENALTY_LATE}`;
    }
    status = 'fail';
  }

  return { taskSleep, violations, hint, status };
}
