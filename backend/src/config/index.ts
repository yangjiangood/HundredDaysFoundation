import path from 'path';

// 配置：从环境变量读取，提供默认值
export const config = {
  port: Number(process.env.PORT ?? 3000),
  jwtSecret: process.env.JWT_SECRET,
  jwtExpires: '7d',
  adminUsername: process.env.ADMIN_USERNAME,
  adminPassword: process.env.ADMIN_PASSWORD,
  cultivationStartDate: process.env.CULTIVATION_START_DATE,
  // 数据库文件路径：tsx 运行时 __dirname = backend/src/config，../../data = backend/data
  // 生产 Docker 中 backend 在 /app/backend，data 挂载于 /app/backend/data ✓
  dbPath: path.join(__dirname, '../../data/foundation.db'),
  isProd: process.env.NODE_ENV === 'production',
} as const;

// 启动时校验必填环境变量（缺失则抛错退出，避免静默异常）
export function assertConfig(): void {
  const missing: string[] = [];
  if (!config.jwtSecret) missing.push('JWT_SECRET');
  if (!config.adminUsername) missing.push('ADMIN_USERNAME');
  if (!config.adminPassword) missing.push('ADMIN_PASSWORD');
  if (!config.cultivationStartDate) missing.push('CULTIVATION_START_DATE');
  if (missing.length) {
    throw new Error(`[启动失败] 缺少必填环境变量: ${missing.join(', ')}`);
  }
}

// AI 分析模块可选配置（不参与 assertConfig 校验，缺失时功能自动降级为未开启）
export const aiApiKey = process.env.AI_API_KEY ?? '';
export const aiApiBase = process.env.AI_API_BASE || 'https://api.deepseek.com/v1';
export const aiModel = process.env.AI_MODEL || 'deepseek-v4-flash';
