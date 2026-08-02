import fs from 'fs';
import path from 'path';
import bcrypt from 'bcrypt';
import { db } from './index';
import { config } from '../config';

// 启动迁移：建表 + 用户首次初始化
export function migrate(): void {
  // 1. 执行建表脚本
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf-8');
  db.exec(schema);
  console.log('[db] 建表完成');

  // 2. 用户首次初始化（仅 users 表为空时，落实方案 4.4 规则1）
  const row = db.prepare('SELECT COUNT(*) AS c FROM users').get() as { c: number };
  if (row.c === 0) {
    assertInitConfig();
    const hash = bcrypt.hashSync(config.adminPassword!, 10);
    db.prepare(
      'INSERT INTO users (username, password_hash, cultivation_start_date) VALUES (?, ?, ?)'
    ).run(config.adminUsername, hash, config.cultivationStartDate);
    console.log(`[db] 宿主账号初始化完成: ${config.adminUsername}，修行起始: ${config.cultivationStartDate}`);
  } else {
    console.log('[db] 宿主账号已存在，跳过初始化（环境变量不再覆盖）');
  }
}

// 首次初始化所需环境变量校验
function assertInitConfig(): void {
  const missing: string[] = [];
  if (!config.adminUsername) missing.push('ADMIN_USERNAME');
  if (!config.adminPassword) missing.push('ADMIN_PASSWORD');
  if (!config.cultivationStartDate) missing.push('CULTIVATION_START_DATE');
  if (missing.length) {
    throw new Error(`[初始化失败] 首次启动需要环境变量: ${missing.join(', ')}`);
  }
}
