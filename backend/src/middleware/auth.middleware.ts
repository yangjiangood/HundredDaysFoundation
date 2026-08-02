import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../utils/jwt';

// JWT 校验中间件：解析 Authorization: Bearer <token>
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: '未授权，缺少令牌' });
    return;
  }
  const token = authHeader.slice(7);
  try {
    const payload = verifyToken(token);
    req.user = { userId: payload.userId, username: payload.username };
    next();
  } catch {
    res.status(401).json({ error: '令牌无效或已过期' });
  }
}
