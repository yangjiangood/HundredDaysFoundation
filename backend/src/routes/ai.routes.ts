import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
import { aiApiKey } from '../config';
import { getWeeklyReport, getViolationAnalysis, getStageReview } from '../services/ai.service';

const router = Router();

// AI 模块状态：aiApiKey 非空即视为启用
router.get('/status', requireAuth, (_req: Request, res: Response) => {
  res.json({ enabled: !!aiApiKey });
});

// 周报：失败时返回 HTTP 200 + 降级结构
router.post('/weekly-report', requireAuth, async (req: Request, res: Response) => {
  const userId = req.user!.userId;
  try {
    const report = await getWeeklyReport(userId);
    res.json(report);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[ai] weekly-report failed:', message);
    res.json({ error: 'AI分析服务暂时不可用', detail: message });
  }
});

// 违戒分析
router.post('/violation-analysis', requireAuth, async (req: Request, res: Response) => {
  const userId = req.user!.userId;
  try {
    const analysis = await getViolationAnalysis(userId);
    res.json(analysis);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[ai] violation-analysis failed:', message);
    res.json({ error: 'AI分析服务暂时不可用', detail: message });
  }
});

// 阶段点评：body 传 { stage }
router.post('/stage-review', requireAuth, async (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const stage = typeof req.body?.stage === 'string' ? req.body.stage : '';
  if (!stage) {
    return res.status(400).json({ error: '缺少 stage 参数' });
  }
  try {
    const review = await getStageReview(userId, stage);
    res.json(review);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[ai] stage-review failed:', message);
    res.json({ error: 'AI分析服务暂时不可用', detail: message });
  }
});

export default router;
