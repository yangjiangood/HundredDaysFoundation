// 扩展 Express Request 类型，挂载当前登录用户
declare namespace Express {
  interface Request {
    user?: { userId: number; username: string };
  }
}
