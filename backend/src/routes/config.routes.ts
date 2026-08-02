import { Router, Request, Response } from 'express';
import { db } from '../db';
import { requireAuth } from '../middleware/auth.middleware';
import { MEDITATION_TEXT, SYSTEM_NOTICE, STAGE_TEXTS } from '../utils/static-text';

const router = Router();

// 静心指引文案
router.get('/meditation', requireAuth, (_req: Request, res: Response) => {
  res.json({ text: MEDITATION_TEXT });
});

// 系统公告文案
router.get('/system-notice', requireAuth, (_req: Request, res: Response) => {
  res.json({ text: SYSTEM_NOTICE });
});

// 阶段文案
router.get('/stage-text', requireAuth, (_req: Request, res: Response) => {
  res.json({ stages: STAGE_TEXTS });
});

// 修改修行开始日期（不回溯重算历史 stage，仅影响后续进度判定）
router.put('/cultivation-start', requireAuth, (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const date: string = req.body?.cultivation_start_date;
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: '日期格式应为 YYYY-MM-DD' });
  }
  db.prepare('UPDATE users SET cultivation_start_date=? WHERE id=?').run(date, userId);
  res.json({ success: true, cultivation_start_date: date });
});

export default router;
