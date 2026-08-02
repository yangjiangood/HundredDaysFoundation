import { Router, Request, Response } from 'express';
import bcrypt from 'bcrypt';
import { db } from '../db';
import { signToken } from '../utils/jwt';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

// 登录（公开接口）
router.post('/login', (req: Request, res: Response) => {
  const { username, password } = req.body ?? {};
  if (!username || !password) {
    return res.status(400).json({ error: '缺少 username 或 password' });
  }
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username) as
    | { id: number; username: string; password_hash: string; cultivation_start_date: string }
    | undefined;
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: '账号或密码错误' });
  }
  const token = signToken({ userId: user.id, username: user.username });
  res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      cultivation_start_date: user.cultivation_start_date,
    },
  });
});

// 获取当前用户（受保护）
router.get('/me', requireAuth, (req: Request, res: Response) => {
  const user = db
    .prepare('SELECT id, username, cultivation_start_date, created_at FROM users WHERE id = ?')
    .get(req.user!.userId) as
    | { id: number; username: string; cultivation_start_date: string; created_at: string }
    | undefined;
  if (!user) {
    return res.status(404).json({ error: '用户不存在' });
  }
  res.json(user);
});

// 修改密码（受保护）
router.post('/password', requireAuth, (req: Request, res: Response) => {
  const { oldPassword, newPassword } = req.body ?? {};
  if (!oldPassword || !newPassword) {
    return res.status(400).json({ error: '缺少 oldPassword 或 newPassword' });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ error: '新密码长度至少 6 位' });
  }
  const user = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user!.userId) as
    | { password_hash: string }
    | undefined;
  if (!user || !bcrypt.compareSync(oldPassword, user.password_hash)) {
    return res.status(400).json({ error: '旧密码错误' });
  }
  const newHash = bcrypt.hashSync(newPassword, 10);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(newHash, req.user!.userId);
  res.json({ success: true });
});

export default router;
