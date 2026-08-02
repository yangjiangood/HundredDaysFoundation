import express from 'express';
import morgan from 'morgan';
import path from 'path';

import './env'; // 必须最先导入，确保 .env 加载在 config 读取前

import { config, assertConfig } from './config';
import { migrate } from './db/migrate';
import authRouter from './routes/auth.routes';
import checkinRouter from './routes/checkin.routes';
import violationRouter from './routes/violation.routes';
import statsRouter from './routes/stats.routes';
import configRouter from './routes/config.routes';
import aiRouter from './routes/ai.routes';

// 启动前：校验配置 + 建表 + 用户初始化
assertConfig();
migrate();

const app = express();

app.use(express.json());
app.use(morgan('dev'));

// 健康检查
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// 业务路由
app.use('/api/auth', authRouter);
app.use('/api/checkin', checkinRouter);
app.use('/api/violation', violationRouter);
app.use('/api/stats', statsRouter);
app.use('/api/config', configRouter);
app.use('/api/ai', aiRouter);

// 静态资源托管（前端 Vite 构建产物）
// tsx 运行时 __dirname = backend/src，frontend/dist 在 ../../frontend/dist
// Docker 中 backend 源码在 /app/backend/src，frontend/dist 在 /app/frontend/dist
const frontendDist = path.join(__dirname, '../../frontend/dist');
app.use(express.static(frontendDist));

// SPA fallback：非 /api 开头的 GET 请求统一返回 index.html
app.get(/^\/(?!api).*/, (_req, res) => {
  res.sendFile(path.join(frontendDist, 'index.html'), (err) => {
    if (err) {
      res.status(404).send('前端未构建，请先执行 frontend 构建或访问 /api/health 验证后端');
    }
  });
});

// 全局错误处理
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[error]', err);
  res.status(err.status ?? 500).json({
    error: err.message ?? '服务器内部错误',
  });
});

app.listen(config.port, () => {
  console.log(`[server] 百日筑基·归源重塑系统已启动，监听 :${config.port}`);
});
