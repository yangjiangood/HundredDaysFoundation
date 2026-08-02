import { Router, Request, Response } from 'express';
import { db } from '../db';
import { requireAuth } from '../middleware/auth.middleware';
import { STAGE_TEXTS } from '../utils/static-text';

const router = Router();

// 总览（含阶段积分汇总，落实方案 5.6）
router.get('/overview', requireAuth, (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const cumulative = db.prepare('SELECT COALESCE(SUM(merit_total),0) AS s FROM daily_records WHERE user_id=?').get(userId) as { s: number };
  const days = db.prepare('SELECT COUNT(*) AS c FROM daily_records WHERE user_id=?').get(userId) as { c: number };
  const violations = db.prepare('SELECT COUNT(*) AS c FROM violation_logs WHERE user_id=?').get(userId) as { c: number };
  const taskSum = db.prepare(`SELECT COALESCE(SUM(task_work),0) a, COALESCE(SUM(task_study),0) b, COALESCE(SUM(task_training),0) c, COALESCE(SUM(task_sleep),0) d, COALESCE(SUM(task_finance),0) e FROM daily_records WHERE user_id=?`).get(userId) as any;
  const totalTasks = days.c * 5;
  const taskRate = totalTasks > 0 ? (taskSum.a + taskSum.b + taskSum.c + taskSum.d + taskSum.e) / totalTasks : 0;
  // 三阶段汇总（按 daily_records.stage 分组）
  const stages = (['pain', 'repair', 'transform'] as const).map(st => {
    const m = db.prepare('SELECT COALESCE(SUM(merit_total),0) s, COUNT(*) c FROM daily_records WHERE user_id=? AND stage=?').get(userId, st) as any;
    const v = db.prepare(`SELECT COUNT(*) c FROM violation_logs WHERE user_id=? AND record_date IN (SELECT record_date FROM daily_records WHERE user_id=? AND stage=?)`).get(userId, userId, st) as any;
    return { stage: st, label: STAGE_TEXTS[st].label, merit: m.s, days: m.c, violations: v.c };
  });
  res.json({
    cumulative_merit: cumulative.s,
    checkin_days: days.c,
    violation_count: violations.c,
    task_completion_rate: Math.round(taskRate * 100) / 100,
    stages,
  });
});

// 积分趋势折线图
router.get('/merit-trend', requireAuth, (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const trend = db.prepare('SELECT record_date, merit_total FROM daily_records WHERE user_id=? ORDER BY record_date ASC').all(userId);
  res.json({ trend });
});

// 5 项任务完成率（分母=打卡天数）
router.get('/task-rate', requireAuth, (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const days = db.prepare('SELECT COUNT(*) c FROM daily_records WHERE user_id=?').get(userId) as { c: number };
  const s = db.prepare(`SELECT COALESCE(SUM(task_work),0) work, COALESCE(SUM(task_study),0) study, COALESCE(SUM(task_training),0) training, COALESCE(SUM(task_sleep),0) sleep, COALESCE(SUM(task_finance),0) finance FROM daily_records WHERE user_id=?`).get(userId) as any;
  const d = days.c || 1;
  res.json({ rates: { work: s.work / d, study: s.study / d, training: s.training / d, sleep: s.sleep / d, finance: s.finance / d } });
});

// 违戒类型分布
router.get('/violation-distribution', requireAuth, (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const dist = db.prepare("SELECT rule_type, rule_name, COUNT(*) AS c FROM violation_logs WHERE user_id=? GROUP BY rule_type, rule_name ORDER BY c DESC").all(userId);
  res.json({ distribution: dist });
});

// 淬炼统计（居家/健身房分别，落实方案 5.6）
router.get('/training', requireAuth, (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const home = db.prepare(`SELECT COUNT(*) c, COALESCE(SUM(warmup_done),0) warmup, COALESCE(SUM(dead_bug_done),0) deadbug, COALESCE(SUM(pushup_done),0) pushup, COALESCE(SUM(kegel_done),0) kegel FROM body_training_records WHERE user_id=? AND mode='home'`).get(userId) as any;
  const gym = db.prepare(`SELECT COUNT(*) c, COALESCE(SUM(duration_min),0) dur FROM body_training_records WHERE user_id=? AND mode='gym'`).get(userId) as any;
  res.json({
    home: { count: home.c, warmup: home.warmup, dead_bug: home.deadbug, pushup: home.pushup, kegel: home.kegel },
    gym: { count: gym.c, total_duration: gym.dur },
  });
});

// 上一阶段小结（功能B：阶段过渡增强）
router.get('/stage-summary', requireAuth, (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const stage = req.query.stage as string;
  if (!['pain', 'repair', 'transform'].includes(stage)) {
    res.status(400).json({ error: '无效的阶段参数' });
    return;
  }
  const m = db.prepare('SELECT COALESCE(SUM(merit_total),0) s, COUNT(*) c FROM daily_records WHERE user_id=? AND stage=?').get(userId, stage) as { s: number; c: number };
  const v = db.prepare('SELECT COUNT(*) c FROM violation_logs WHERE user_id=? AND record_date IN (SELECT record_date FROM daily_records WHERE user_id=? AND stage=?)').get(userId, userId, stage) as { c: number };
  const perfect = db.prepare('SELECT COUNT(*) c FROM daily_records WHERE user_id=? AND stage=? AND task_work=1 AND task_study=1 AND task_training=1 AND task_sleep=1 AND task_finance=1').get(userId, stage) as { c: number };
  const taskSum = db.prepare('SELECT COALESCE(SUM(task_work),0) a, COALESCE(SUM(task_study),0) b, COALESCE(SUM(task_training),0) c, COALESCE(SUM(task_sleep),0) d, COALESCE(SUM(task_finance),0) e FROM daily_records WHERE user_id=? AND stage=?').get(userId, stage) as { a: number; b: number; c: number; d: number; e: number };
  const totalTasks = m.c * 5;
  const rate = totalTasks > 0 ? (taskSum.a + taskSum.b + taskSum.c + taskSum.d + taskSum.e) / totalTasks : 0;
  res.json({
    stage,
    label: STAGE_TEXTS[stage as keyof typeof STAGE_TEXTS].label,
    days: m.c,
    merit: m.s,
    violations: v.c,
    perfect_days: perfect.c,
    task_completion_rate: Math.round(rate * 100) / 100,
  });
});

// 圆满仪式总回顾数据（功能C：100天圆满专属仪式）
router.get('/completion-review', requireAuth, (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const cumulative = db.prepare("SELECT COALESCE(SUM(merit_total),0) s FROM daily_records WHERE user_id=? AND stage!='completed'").get(userId) as { s: number };
  const days = db.prepare("SELECT COUNT(*) c FROM daily_records WHERE user_id=? AND stage!='completed'").get(userId) as { c: number };
  const perfect = db.prepare("SELECT COUNT(*) c FROM daily_records WHERE user_id=? AND stage!='completed' AND task_work=1 AND task_study=1 AND task_training=1 AND task_sleep=1 AND task_finance=1").get(userId) as { c: number };
  const violations = db.prepare('SELECT COUNT(*) c FROM violation_logs WHERE user_id=?').get(userId) as { c: number };

  const stages = (['pain', 'repair', 'transform'] as const).map(st => {
    const sm = db.prepare('SELECT COALESCE(SUM(merit_total),0) s, COUNT(*) c FROM daily_records WHERE user_id=? AND stage=?').get(userId, st) as { s: number; c: number };
    const sv = db.prepare('SELECT COUNT(*) c FROM violation_logs WHERE user_id=? AND record_date IN (SELECT record_date FROM daily_records WHERE user_id=? AND stage=?)').get(userId, userId, st) as { c: number };
    return { stage: st, label: STAGE_TEXTS[st].label, days: sm.c, merit: sm.s, violations: sv.c };
  });

  const merit_trend = db.prepare("SELECT record_date, merit_total FROM daily_records WHERE user_id=? AND stage!='completed' ORDER BY record_date ASC").all(userId);

  const lustCount = db.prepare("SELECT COUNT(*) c FROM violation_logs WHERE user_id=? AND rule_type='lust'").get(userId) as { c: number };
  const lateCount = db.prepare("SELECT COUNT(*) c FROM violation_logs WHERE user_id=? AND rule_type='late_sleep'").get(userId) as { c: number };
  const trainingCount = db.prepare('SELECT COUNT(*) c FROM body_training_records WHERE user_id=?').get(userId) as { c: number };

  const achievements = [
    { key: 'century_persist', name: '百日坚持', unlocked: days.c >= 90, desc: '打卡≥90天' },
    { key: 'perfect_master', name: '圆满大师', unlocked: perfect.c >= 50, desc: '圆满日≥50天' },
    { key: 'pure_rule', name: '戒律清净', unlocked: lustCount.c === 0, desc: '禁色戒0次' },
    { key: 'early_sleeper', name: '早睡达人', unlocked: lateCount.c <= 5, desc: '熬夜≤5次' },
    { key: 'body_forge', name: '体魄淬炼', unlocked: trainingCount.c >= 80, desc: '训练≥80次' },
  ];

  res.json({
    cumulative_merit: cumulative.s,
    checkin_days: days.c,
    perfect_days: perfect.c,
    violation_count: violations.c,
    stages,
    merit_trend,
    achievements,
  });
});

export default router;
