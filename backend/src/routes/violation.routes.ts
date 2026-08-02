import { Router, Request, Response } from 'express';
import { db } from '../db';
import { requireAuth } from '../middleware/auth.middleware';
import { recalcForDate } from '../services/merit.service';
import { getTodayStr } from '../utils/date';

const router = Router();

// 禁色戒忏悔触发（落实方案 5.3 时序）
router.post('/lust', requireAuth, (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const recordDate: string = req.body?.record_date || getTodayStr();
  // 防重复触发
  const existing = db.prepare("SELECT id FROM violation_logs WHERE user_id=? AND record_date=? AND rule_type='lust' LIMIT 1").get(userId, recordDate);
  if (existing) {
    return res.status(400).json({ error: '当日已触发禁色戒忏悔，无需重复' });
  }
  const info = db.prepare(`INSERT INTO violation_logs (user_id, record_date, rule_type, rule_name, penalty, review_required, reviewed, created_at)
    VALUES (?,?,?,?,0,1,0, datetime('now'))`).run(userId, recordDate, 'lust', '禁色戒');
  // 重新核算当日积分：已打卡则清零补流水，未打卡则标记后续 submit 时判 0
  recalcForDate(userId, recordDate);
  const violation = db.prepare('SELECT * FROM violation_logs WHERE id=?').get(info.lastInsertRowid);
  res.json({ success: true, violation });
});

// 待复盘检测（强制复盘浮层用，落实 5.3.1）
router.get('/pending-review', requireAuth, (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const pending = db.prepare("SELECT * FROM violation_logs WHERE user_id=? AND review_required=1 AND reviewed=0 ORDER BY created_at ASC LIMIT 1").get(userId);
  res.json({ pending: pending || null });
});

// 违戒日志列表
router.get('/list', requireAuth, (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const page = Math.max(1, Number(req.query.page ?? 1));
  const size = Math.min(100, Math.max(1, Number(req.query.size ?? 20)));
  const ruleType = req.query.rule_type as string | undefined;
  let sql = 'SELECT * FROM violation_logs WHERE user_id=?';
  const params: any[] = [userId];
  if (ruleType) { sql += ' AND rule_type=?'; params.push(ruleType); }
  sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(size, (page - 1) * size);
  const list = db.prepare(sql).all(...params);
  let countSql = 'SELECT COUNT(*) AS c FROM violation_logs WHERE user_id=?';
  const countParams: any[] = [userId];
  if (ruleType) { countSql += ' AND rule_type=?'; countParams.push(ruleType); }
  const total = db.prepare(countSql).get(...countParams) as { c: number };
  res.json({ list, total: total.c, page, size });
});

// 提交复盘（放在 /list 之后，/list 不会被 /:id 误匹配）
router.post('/:id/review', requireAuth, (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const id = Number(req.params.id);
  const content: string = req.body?.content;
  if (!content || !content.trim()) {
    return res.status(400).json({ error: '复盘内容不能为空' });
  }
  const v = db.prepare('SELECT * FROM violation_logs WHERE id=? AND user_id=?').get(id, userId) as
    | { review_required: number }
    | undefined;
  if (!v) return res.status(404).json({ error: '违戒记录不存在' });
  if (v.review_required !== 1) return res.status(400).json({ error: '该违戒无需复盘' });
  const tx = db.transaction(() => {
    db.prepare(`INSERT INTO reflection_notes (violation_id, user_id, content, created_at) VALUES (?,?,?, datetime('now'))`).run(id, userId, content.trim());
    db.prepare('UPDATE violation_logs SET reviewed=1 WHERE id=?').run(id);
  });
  tx();
  res.json({ success: true });
});

export default router;
