import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { config } from '../config';

// 确保数据目录存在（首次启动时自动创建）
const dataDir = path.dirname(config.dbPath);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// 单例数据库连接
export const db = new Database(config.dbPath);
// WAL 模式提升读性能（单用户场景写并发极低，WAL 足够）
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
