import { Router, Request, Response } from 'express';
import { db } from '../db';
import { requireAuth } from '../middleware/auth.middleware';
import { calcMerit } from '../services/merit.service';
import { getDayNumber, getStage, TOTAL_DAYS } from '../services/stage.service';
import { getTodayStr } from '../utils/date';

const router = Router();

// 当日打卡状态
router.get('/today', requireAuth, (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const user = db.prepare('SELECT cultivation_start_date FROM users WHERE id=?').get(userId) as { cultivation_start_date: string };
  const today = getTodayStr();
  const record = db.prepare('SELECT * FROM daily_records WHERE user_id=? AND record_date=?').get(userId, today);
  const dayNumber = getDayNumber(user.cultivation_start_date, today);
  res.json({ record, day_number: dayNumber, stage: getStage(dayNumber), today });
});

// 修行进度
router.get('/progress', requireAuth, (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const user = db.prepare('SELECT cultivation_start_date FROM users WHERE id=?').get(userId) as { cultivation_start_date: string };
  const today = getTodayStr();
  const dayNumber = getDayNumber(user.cultivation_start_date, today);
  const stage = getStage(dayNumber);
  const cumulative = db.prepare('SELECT COALESCE(SUM(merit_total),0) AS s FROM daily_records WHERE user_id=?').get(userId) as { s: number };
  const stageMerit = db.prepare('SELECT COALESCE(SUM(merit_total),0) AS s FROM daily_records WHERE user_id=? AND stage=?').get(userId, stage) as { s: number };
  res.json({
    day_number: dayNumber,
    stage,
    total_days: TOTAL_DAYS,
    cumulative_merit: cumulative.s,
    stage_merit: stageMerit.s,
    cultivation_start_date: user.cultivation_start_date,
  });
});

// 提交打卡
router.post('/submit', requireAuth, (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const user = db.prepare('SELECT cultivation_start_date FROM users WHERE id=?').get(userId) as { cultivation_start_date: string };
  const body = req.body ?? {};
  const recordDate: string = body.record_date || getTodayStr();

  const task_work = body.task_work ? 1 : 0;
  const task_study = body.task_study ? 1 : 0;
  const task_training = body.task_training ? 1 : 0;
  const task_finance = body.task_finance ? 1 : 0;
  const phone_in_bed = body.phone_in_bed ? 1 : 0;
  const bed_time: string | null = body.bed_time || null;
  const insight: string | null = body.insight || null;
  const training_mode: string | null = body.training_mode || null;

  // 校验：勾选躯体淬炼需填写训练模式与记录（4.4 规则5）
  if (task_training === 1 && (!training_mode || !body.training)) {
    return res.status(400).json({ error: '勾选躯体淬炼需填写训练模式与训练记录' });
  }

  // 查当日是否已触发禁色戒
  const hasLust = !!db.prepare("SELECT 1 FROM violation_logs WHERE user_id=? AND record_date=? AND rule_type='lust' LIMIT 1").get(userId, recordDate);

  const result = calcMerit({
    task_work, task_study, task_training, task_finance,
    phone_in_bed, bed_time, hasLustViolation: hasLust,
  });

  const dayNumber = getDayNumber(user.cultivation_start_date, recordDate);
  const stage = getStage(dayNumber);

  const tx = db.transaction(() => {
    // upsert daily_records（ON CONFLICT 保留 created_at）
    db.prepare(`INSERT INTO daily_records
      (user_id, record_date, task_work, task_study, task_training, task_sleep, task_finance, training_mode, bed_time, phone_in_bed, insight, merit_total, stage, created_at, updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?, datetime('now'), datetime('now'))
      ON CONFLICT(user_id, record_date) DO UPDATE SET
        task_work=excluded.task_work, task_study=excluded.task_study, task_training=excluded.task_training,
        task_sleep=excluded.task_sleep, task_finance=excluded.task_finance, training_mode=excluded.training_mode,
        bed_time=excluded.bed_time, phone_in_bed=excluded.phone_in_bed, insight=excluded.insight,
        merit_total=excluded.merit_total, stage=excluded.stage, updated_at=datetime('now')`)
      .run(userId, recordDate, task_work, task_study, task_training, result.task_sleep, task_finance, training_mode, bed_time, phone_in_bed, insight, result.merit_total, stage);

    // upsert body_training_records
    if (task_training === 1 && training_mode && body.training) {
      const t = body.training;
      if (training_mode === 'home') {
        db.prepare(`INSERT INTO body_training_records
          (user_id, record_date, mode, warmup_done, dead_bug_done, pushup_done, kegel_done, gym_plan, gym_volume, duration_min, remark, created_at)
          VALUES (?,?,?,?,?,?,?,NULL,NULL,NULL,?, datetime('now'))
          ON CONFLICT(user_id, record_date) DO UPDATE SET
            mode=excluded.mode, warmup_done=excluded.warmup_done, dead_bug_done=excluded.dead_bug_done,
            pushup_done=excluded.pushup_done, kegel_done=excluded.kegel_done, gym_plan=NULL, gym_volume=NULL,
            duration_min=NULL, remark=excluded.remark`)
          .run(userId, recordDate, 'home', t.warmup_done ? 1 : 0, t.dead_bug_done ? 1 : 0, t.pushup_done ? 1 : 0, t.kegel_done ? 1 : 0, t.remark || null);
      } else {
        db.prepare(`INSERT INTO body_training_records
          (user_id, record_date, mode, warmup_done, dead_bug_done, pushup_done, kegel_done, gym_plan, gym_volume, duration_min, remark, created_at)
          VALUES (?,?,?,?,?,?,?,?,?,?,?, datetime('now'))
          ON CONFLICT(user_id, record_date) DO UPDATE SET
            mode=excluded.mode, warmup_done=0, dead_bug_done=0, pushup_done=0, kegel_done=0,
            gym_plan=excluded.gym_plan, gym_volume=excluded.gym_volume, duration_min=excluded.duration_min, remark=excluded.remark`)
          .run(userId, recordDate, 'gym', 0, 0, 0, 0, t.gym_plan || null, t.gym_volume || null, t.duration_min || null, t.remark || null);
      }
    } else {
      // 未勾选躯体淬炼则删除当日训练记录
      db.prepare('DELETE FROM body_training_records WHERE user_id=? AND record_date=?').run(userId, recordDate);
    }

    // 删除当日非 lust 违戒（phone/late/task_miss 重新核算），保留禁色戒记录
    db.prepare("DELETE FROM violation_logs WHERE user_id=? AND record_date=? AND rule_type!='lust'").run(userId, recordDate);
    for (const v of result.violations) {
      if (v.rule_type === 'lust') continue; // lust 由独立接口维护，submit 不重复插入
      db.prepare(`INSERT INTO violation_logs (user_id, record_date, rule_type, rule_name, penalty, note, review_required, reviewed, created_at)
        VALUES (?,?,?,?,?,?,?,?, datetime('now'))`)
        .run(userId, recordDate, v.rule_type, v.rule_name, v.penalty, null, v.review_required, 0);
    }

    // 重写当日 merit_logs
    db.prepare('DELETE FROM merit_logs WHERE user_id=? AND record_date=?').run(userId, recordDate);
    for (const log of result.merit_logs) {
      db.prepare("INSERT INTO merit_logs (user_id, record_date, change, reason, category, created_at) VALUES (?,?,?,?,?, datetime('now'))")
        .run(userId, recordDate, log.change, log.reason, log.category);
    }
  });
  tx();

  // 返回完整记录
  const record = db.prepare('SELECT * FROM daily_records WHERE user_id=? AND record_date=?').get(userId, recordDate);
  const training = db.prepare('SELECT * FROM body_training_records WHERE user_id=? AND record_date=?').get(userId, recordDate);
  const violations = db.prepare('SELECT * FROM violation_logs WHERE user_id=? AND record_date=? ORDER BY id').all(userId, recordDate);
  const merit_logs = db.prepare('SELECT * FROM merit_logs WHERE user_id=? AND record_date=? ORDER BY id').all(userId, recordDate);

  res.json({ record, training, violations, merit_logs, day_number: dayNumber, stage });
});

// 档案分页列表（放在 /:date 之前避免被动态参数匹配）
router.get('/list/page', requireAuth, (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const page = Math.max(1, Number(req.query.page ?? 1));
  const size = Math.min(100, Math.max(1, Number(req.query.size ?? 20)));
  const stage = req.query.stage as string | undefined;
  let sql = 'SELECT id, record_date, stage, merit_total, task_work, task_study, task_training, task_sleep, task_finance FROM daily_records WHERE user_id=?';
  const params: any[] = [userId];
  if (stage) { sql += ' AND stage=?'; params.push(stage); }
  sql += ' ORDER BY record_date DESC LIMIT ? OFFSET ?';
  params.push(size, (page - 1) * size);
  const list = db.prepare(sql).all(...params);
  let countSql = 'SELECT COUNT(*) AS c FROM daily_records WHERE user_id=?';
  const countParams: any[] = [userId];
  if (stage) { countSql += ' AND stage=?'; countParams.push(stage); }
  const total = db.prepare(countSql).get(...countParams) as { c: number };
  res.json({ list, total: total.c, page, size });
});

// 某日详情
router.get('/:date', requireAuth, (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const date = req.params.date;
  const record = db.prepare('SELECT * FROM daily_records WHERE user_id=? AND record_date=?').get(userId, date);
  const training = db.prepare('SELECT * FROM body_training_records WHERE user_id=? AND record_date=?').get(userId, date);
  const violations = db.prepare('SELECT * FROM violation_logs WHERE user_id=? AND record_date=? ORDER BY id').all(userId, date);
  const merit_logs = db.prepare('SELECT * FROM merit_logs WHERE user_id=? AND record_date=? ORDER BY id').all(userId, date);
  const reflections = db.prepare(`SELECT rn.id, rn.violation_id, rn.content, rn.created_at FROM reflection_notes rn
    JOIN violation_logs vl ON rn.violation_id=vl.id WHERE vl.user_id=? AND vl.record_date=?`).all(userId, date);
  res.json({ record, training, violations, merit_logs, reflections });
});

export default router;
