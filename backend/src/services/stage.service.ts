import { Stage, STAGE_RANGES, TOTAL_DAYS } from '../../../shared/types';

// 计算第几天（从 cultivation_start_date 起算，含当天，从 1 开始）
export function getDayNumber(startDate: string, today: string): number {
  const start = new Date(startDate + 'T00:00:00');
  const now = new Date(today + 'T00:00:00');
  const diffDays = Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  return diffDays + 1;
}

// 根据天数返回阶段（与方案 5.2.3 一致）
export function getStage(dayNumber: number): Stage {
  if (dayNumber < 1) return 'pain';            // 修行前默认归入断瘾阵痛期
  if (dayNumber > STAGE_RANGES.transform[1]) return 'completed';
  if (dayNumber <= STAGE_RANGES.pain[1]) return 'pain';
  if (dayNumber <= STAGE_RANGES.repair[1]) return 'repair';
  return 'transform';
}

export { TOTAL_DAYS };
