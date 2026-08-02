/**
 * 批量造测试数据脚本
 * - 修改修开日到 2026-05-15（今天 2026-08-02 = 第80天 transform 阶段）
 * - 清空所有打卡数据，生成 45 天多样化记录覆盖 pain/repair/transform 三阶段
 * - 用法：npx tsx scripts/seed-test-data.ts
 */
import BetterSqlite3 from 'better-sqlite3';

// ===== 常量（镜像 shared/types.ts）=====
const MERIT = { TASK_BONUS: 10, FULL_BONUS: 20, PENALTY_PHONE: 15, PENALTY_LATE: 10, PENALTY_TASK_MISS: 10 };
const SLEEP = { PERFECT_MIN: 1410, THRESHOLD_MIN: 1440 };

// ===== 工具函数 =====
function getDayNumber(start: string, date: string): number {
  const s = new Date(start + 'T00:00:00').getTime();
  const d = new Date(date + 'T00:00:00').getTime();
  return Math.floor((d - s) / 86400000) + 1;
}

function getStage(day: number): string {
  if (day <= 30) return 'pain';
  if (day <= 60) return 'repair';
  if (day <= 100) return 'transform';
  return 'completed';
}

function normalizeBedTime(bedTime: string | null): number | null {
  if (!bedTime) return null;
  const m = bedTime.match(/^(\d{2}):(\d{2})$/);
  if (!m) return null;
  const h = parseInt(m[1], 10);
  const min = parseInt(m[2], 10);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  const base = h * 60 + min;
  if (h >= 22 && h <= 23) return base;
  if (h >= 0 && h <= 5) return base + 1440;
  return null;
}

function addDays(dateStr: string, n: number): string {
  const d = new Date(dateStr + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

// ===== 积分核算（镜像 merit.service.ts calcMerit）=====
interface DayInput {
  task_work: number; task_study: number; task_training: number; task_finance: number;
  phone_in_bed: number; bed_time: string | null; hasLust: boolean;
  training_mode: string | null;
}
interface DayResult {
  merit_total: number; task_sleep: number;
  violations: { rule_type: string; rule_name: string; penalty: number; review_required: number }[];
  merit_logs: { change: number; reason: string; category: string }[];
}

function calcMerit(input: DayInput): DayResult {
  const T = normalizeBedTime(input.bed_time);
  const sleepViolations: { ruleType: string; penalty: number }[] = [];
  if (T !== null) {
    if (input.phone_in_bed === 1) sleepViolations.push({ ruleType: 'phone_in_bed', penalty: MERIT.PENALTY_PHONE });
    if (T > SLEEP.THRESHOLD_MIN) sleepViolations.push({ ruleType: 'late_sleep', penalty: MERIT.PENALTY_LATE });
  }
  const taskSleep = input.phone_in_bed === 0 && T !== null && T <= SLEEP.THRESHOLD_MIN ? 1 : 0;

  if (input.hasLust) {
    return {
      merit_total: 0, task_sleep: taskSleep,
      violations: [{ rule_type: 'lust', rule_name: '禁色戒', penalty: 0, review_required: 1 }],
      merit_logs: [{ change: 0, reason: '禁色戒触发，当日积分清零', category: 'penalty' }],
    };
  }

  const RULE_NAMES: Record<string, string> = { lust: '禁色戒', phone_in_bed: '卧床私持手机', late_sleep: '熬夜超时', task_miss: '任务未完成' };
  const violations: DayResult['violations'] = [];
  const merit_logs: DayResult['merit_logs'] = [];
  const tasksDone = input.task_work + input.task_study + input.task_training + input.task_finance + taskSleep;
  const taskBonus = tasksDone * MERIT.TASK_BONUS;
  if (taskBonus > 0) merit_logs.push({ change: taskBonus, reason: `完成 ${tasksDone} 项修行任务`, category: 'task_bonus' });
  const fullBonus = tasksDone === 5 ? MERIT.FULL_BONUS : 0;
  if (fullBonus > 0) merit_logs.push({ change: fullBonus, reason: '五项圆满，额外奖励', category: 'full_bonus' });
  let penaltyTotal = 0;
  for (const v of sleepViolations) {
    violations.push({ rule_type: v.ruleType, rule_name: RULE_NAMES[v.ruleType], penalty: v.penalty, review_required: 0 });
    merit_logs.push({ change: -v.penalty, reason: RULE_NAMES[v.ruleType], category: 'penalty' });
    penaltyTotal += v.penalty;
  }
  const missCount = 5 - tasksDone;
  if (missCount > 0) {
    const missPenalty = missCount * MERIT.PENALTY_TASK_MISS;
    violations.push({ rule_type: 'task_miss', rule_name: RULE_NAMES.task_miss, penalty: missPenalty, review_required: 0 });
    merit_logs.push({ change: -missPenalty, reason: `任务未完成 ${missCount} 项`, category: 'penalty' });
    penaltyTotal += missPenalty;
  }
  return { merit_total: Math.max(0, taskBonus + fullBonus - penaltyTotal), task_sleep: taskSleep, violations, merit_logs };
}

// ===== 数据模式定义（79天，2026-05-15 ~ 2026-08-01）=====
type Pattern = 'skip' | 'perfect' | 'perfect_gym' | 'late' | 'phone' | 'lust' | 'partial3' | 'partial2';

const PATTERNS: Pattern[] = [
  // pain (day 1-30, 2026-05-15 ~ 2026-06-13): 20天打卡
  'perfect','perfect','late','perfect','skip',
  'partial3','perfect','phone','skip','perfect',
  'perfect_gym','lust','perfect','late','skip',
  'perfect','partial2','skip','perfect','phone',
  'perfect_gym','skip','late','perfect','skip',
  'partial3','perfect','skip','perfect','skip',
  // repair (day 31-60, 2026-06-14 ~ 2026-07-13): 15天打卡
  'perfect_gym','perfect','lust','perfect','skip',
  'late','perfect_gym','skip','perfect','partial3',
  'perfect','phone','skip','perfect_gym','perfect',
  'skip','late','perfect','skip','perfect',
  'partial2','skip','perfect_gym','lust','skip',
  'perfect','skip','perfect','skip','skip',
  // transform (day 61-79, 2026-07-14 ~ 2026-08-01): 10天打卡
  'perfect_gym','perfect','late','skip','perfect',
  'phone','perfect_gym','skip','perfect','partial3',
  'skip','perfect','perfect','skip','perfect',
  'skip','perfect_gym','skip','perfect',
];

const INSIGHTS = [
  '今日心绪清明，杂念渐少，修行渐入佳境。',
  '工作繁忙但仍坚持修习，归源守一。',
  '晨起精神饱满，躯体淬炼后浑身通畅。',
  '略有浮躁，需加强静心修习。',
  '读书有所悟，修行之道在于持之以恒。',
  '今日杂念较多，需反省自律。',
  '身体渐复，淬炼效果显著。',
  '理财有方，财库渐丰，心亦安定。',
  '今日修行圆满，精气神皆备。',
  '睡前思绪难平，需加强呼吸法修习。',
  '归源守一，妄念自熄，心渐清明。',
  '今日有所懈怠，明日当加倍精进。',
  '修行之路漫长，唯有坚持方得始终。',
  '身心渐复，感受到蜕变的力量。',
  '今日感悟：自律即自由，守戒即归源。',
];

const REVIEW_TEXTS = [
  '今日不慎触犯禁色戒，根因在于睡前思绪不宁、未及时收摄。改进措施：睡前一小时收纳手机至卧室外，配合静心指引呼吸法，归源守一，誓不再犯。',
  '反思今日之失，源于杂念丛生、定力不足。今后当加强悟道修习，以正念驱邪念，归源守一。',
  '禁色戒之失，警示我修行尚浅。当加倍精进，恪守天规，不负百日筑基之誓。',
];

// ===== 主逻辑 =====
const db = new BetterSqlite3('./data/foundation.db');
const START_DATE = '2026-05-15';
const TODAY = '2026-08-02';
const uid = (db.prepare('SELECT id FROM users WHERE username=?').get('host') as { id: number }).id;

console.log('host uid =', uid);
console.log('修改修行开始日期 →', START_DATE, '(今天第', getDayNumber(START_DATE, TODAY), '天，阶段', getStage(getDayNumber(START_DATE, TODAY)), ')');

// 1) 修改修开日
db.prepare('UPDATE users SET cultivation_start_date=? WHERE id=?').run(START_DATE, uid);

// 2) 清空所有打卡数据（全部日期，非仅今日）
const tx = db.transaction(() => {
  db.prepare('DELETE FROM reflection_notes WHERE user_id=?').run(uid);
  db.prepare('DELETE FROM merit_logs WHERE user_id=?').run(uid);
  db.prepare('DELETE FROM body_training_records WHERE user_id=?').run(uid);
  db.prepare('DELETE FROM violation_logs WHERE user_id=?').run(uid);
  db.prepare('DELETE FROM daily_records WHERE user_id=?').run(uid);
});
tx();
console.log('已清空全部历史打卡数据');

// 3) 批量生成数据
let reviewIdx = 0;
const stats = { total: 0, perfect: 0, late: 0, phone: 0, lust: 0, partial: 0, gym: 0, home: 0 };

const insertTx = db.transaction(() => {
  for (let i = 0; i < PATTERNS.length; i++) {
    const pattern = PATTERNS[i];
    if (pattern === 'skip') continue;

    const recordDate = addDays(START_DATE, i);
    if (recordDate >= TODAY) continue; // 不造今天及以后的数据

    const dayNum = getDayNumber(START_DATE, recordDate);
    const stage = getStage(dayNum);

    // 根据模式构造输入
    let input: DayInput;
    let training: { mode: string; warmup?: number; dead_bug?: number; pushup?: number; kegel?: number; gym_plan?: string; gym_volume?: string; duration_min?: number; remark?: string } | null = null;

    switch (pattern) {
      case 'perfect':
        input = { task_work: 1, task_study: 1, task_training: 1, task_finance: 1, phone_in_bed: 0, bed_time: '23:00', hasLust: false, training_mode: 'home' };
        training = { mode: 'home', warmup: 1, dead_bug: 1, pushup: 1, kegel: 0, remark: '居家淬炼完成' };
        stats.home++;
        stats.perfect++;
        break;
      case 'perfect_gym':
        input = { task_work: 1, task_study: 1, task_training: 1, task_finance: 1, phone_in_bed: 0, bed_time: '23:00', hasLust: false, training_mode: 'gym' };
        training = { mode: 'gym', gym_plan: '推日 - 卧推/肩推/飞鸟', gym_volume: '卧推 60kg×8×4', duration_min: 60, remark: '健身房训练' };
        stats.gym++;
        stats.perfect++;
        break;
      case 'late':
        input = { task_work: 1, task_study: 1, task_training: 1, task_finance: 1, phone_in_bed: 0, bed_time: '00:30', hasLust: false, training_mode: 'home' };
        training = { mode: 'home', warmup: 1, dead_bug: 0, pushup: 1, kegel: 1, remark: null };
        stats.home++;
        stats.late++;
        break;
      case 'phone':
        input = { task_work: 1, task_study: 1, task_training: 1, task_finance: 1, phone_in_bed: 1, bed_time: '23:30', hasLust: false, training_mode: 'home' };
        training = { mode: 'home', warmup: 1, dead_bug: 1, pushup: 0, kegel: 0, remark: null };
        stats.home++;
        stats.phone++;
        break;
      case 'lust':
        input = { task_work: 1, task_study: 1, task_training: 1, task_finance: 1, phone_in_bed: 0, bed_time: '23:00', hasLust: true, training_mode: 'home' };
        training = { mode: 'home', warmup: 1, dead_bug: 1, pushup: 1, kegel: 1, remark: null };
        stats.home++;
        stats.lust++;
        break;
      case 'partial3':
        input = { task_work: 1, task_study: 1, task_training: 0, task_finance: 1, phone_in_bed: 0, bed_time: '23:00', hasLust: false, training_mode: null };
        stats.partial++;
        break;
      case 'partial2':
        input = { task_work: 1, task_study: 1, task_training: 0, task_finance: 0, phone_in_bed: 0, bed_time: '23:00', hasLust: false, training_mode: null };
        stats.partial++;
        break;
      default:
        continue;
    }

    const result = calcMerit(input);
    stats.total++;

    // 插入 daily_records
    db.prepare(`INSERT INTO daily_records
      (user_id, record_date, task_work, task_study, task_training, task_sleep, task_finance, training_mode, bed_time, phone_in_bed, insight, merit_total, stage, created_at, updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?, datetime('now'), datetime('now'))`)
      .run(uid, recordDate, input.task_work, input.task_study, input.task_training, result.task_sleep, input.task_finance,
        input.training_mode, input.bed_time, input.phone_in_bed,
        INSIGHTS[i % INSIGHTS.length], result.merit_total, stage);

    // 插入 body_training_records
    if (training && input.task_training === 1) {
      const t = training;
      const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
      if (t.mode === 'home') {
        db.prepare('INSERT INTO body_training_records (user_id, record_date, mode, warmup_done, dead_bug_done, pushup_done, kegel_done, gym_plan, gym_volume, duration_min, remark, created_at) VALUES (?,?,?,?,?,?,?,NULL,NULL,NULL,?,?)')
          .run(uid, recordDate, 'home', t.warmup ?? 0, t.dead_bug ?? 0, t.pushup ?? 0, t.kegel ?? 0, t.remark ?? null, now);
      } else {
        db.prepare('INSERT INTO body_training_records (user_id, record_date, mode, warmup_done, dead_bug_done, pushup_done, kegel_done, gym_plan, gym_volume, duration_min, remark, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
          .run(uid, recordDate, 'gym', 0, 0, 0, 0, t.gym_plan ?? null, t.gym_volume ?? null, t.duration_min ?? null, t.remark ?? null, now);
      }
    }

    // 插入 violation_logs
    for (const v of result.violations) {
      const vi = db.prepare(`INSERT INTO violation_logs (user_id, record_date, rule_type, rule_name, penalty, note, review_required, reviewed, created_at)
        VALUES (?,?,?,?,?,?,?,1, datetime('now'))`)
        .run(uid, recordDate, v.rule_type, v.rule_name, v.penalty, null, v.review_required);
      // 禁色戒：插入复盘笔记
      if (v.rule_type === 'lust') {
        db.prepare(`INSERT INTO reflection_notes (violation_id, user_id, content, created_at) VALUES (?,?,?, datetime('now'))`)
          .run(vi.lastInsertRowid, uid, REVIEW_TEXTS[reviewIdx % REVIEW_TEXTS.length]);
        reviewIdx++;
      }
    }

    // 插入 merit_logs
    for (const log of result.merit_logs) {
      db.prepare("INSERT INTO merit_logs (user_id, record_date, change, reason, category, created_at) VALUES (?,?,?,?,?, datetime('now'))")
        .run(uid, recordDate, log.change, log.reason, log.category);
    }
  }
});
insertTx();

// 4) 输出统计
const counts = {
  daily: (db.prepare('SELECT COUNT(*) c FROM daily_records WHERE user_id=?').get(uid) as any).c,
  violations: (db.prepare('SELECT COUNT(*) c FROM violation_logs WHERE user_id=?').get(uid) as any).c,
  training: (db.prepare('SELECT COUNT(*) c FROM body_training_records WHERE user_id=?').get(uid) as any).c,
  merit_logs: (db.prepare('SELECT COUNT(*) c FROM merit_logs WHERE user_id=?').get(uid) as any).c,
  reflections: (db.prepare('SELECT COUNT(*) c FROM reflection_notes WHERE user_id=?').get(uid) as any).c,
  cumulative: (db.prepare('SELECT COALESCE(SUM(merit_total),0) s FROM daily_records WHERE user_id=?').get(uid) as any).s,
  painDays: (db.prepare("SELECT COUNT(*) c FROM daily_records WHERE user_id=? AND stage='pain'").get(uid) as any).c,
  repairDays: (db.prepare("SELECT COUNT(*) c FROM daily_records WHERE user_id=? AND stage='repair'").get(uid) as any).c,
  transformDays: (db.prepare("SELECT COUNT(*) c FROM daily_records WHERE user_id=? AND stage='transform'").get(uid) as any).c,
  dateRange: (() => {
    const min = (db.prepare('SELECT MIN(record_date) d FROM daily_records WHERE user_id=?').get(uid) as any).d;
    const max = (db.prepare('SELECT MAX(record_date) d FROM daily_records WHERE user_id=?').get(uid) as any).d;
    return `${min} ~ ${max}`;
  })(),
};

console.log('\n===== 造数据完成 =====');
console.log('模式统计:', stats);
console.log('数据库统计:', counts);
console.log('\n👉 请刷新浏览器 http://localhost:3000 查看 Archive / Stats / Settings');
console.log('   - 修开日已改为 2026-05-15（今天为第 80 天 · transform 阶段）');
console.log('   - 今日(2026-08-02)无打卡数据，可自行打卡测试');
console.log('   - 恢复原修开日请到 Settings 页面修改，或运行 reset-today-data.ts 后手动改回');
