-- 百日筑基系统建表脚本（与方案 4.2 一致）

-- 宿主账号（单用户）
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  cultivation_start_date TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 每日打卡主表
CREATE TABLE IF NOT EXISTS daily_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  record_date TEXT NOT NULL,
  task_work INTEGER NOT NULL DEFAULT 0,
  task_study INTEGER NOT NULL DEFAULT 0,
  task_training INTEGER NOT NULL DEFAULT 0,
  task_sleep INTEGER NOT NULL DEFAULT 0,
  task_finance INTEGER NOT NULL DEFAULT 0,
  training_mode TEXT,
  bed_time TEXT,
  phone_in_bed INTEGER NOT NULL DEFAULT 0,
  insight TEXT,
  merit_total INTEGER NOT NULL DEFAULT 0,
  stage TEXT NOT NULL DEFAULT 'pain',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(user_id, record_date),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 违戒日志
CREATE TABLE IF NOT EXISTS violation_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  record_date TEXT NOT NULL,
  rule_type TEXT NOT NULL,
  rule_name TEXT NOT NULL,
  penalty INTEGER NOT NULL DEFAULT 0,
  note TEXT,
  review_required INTEGER NOT NULL DEFAULT 0,
  reviewed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 违戒复盘笔记（关联违戒日志，落实 5.3.1 强制复盘）
CREATE TABLE IF NOT EXISTS reflection_notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  violation_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  content TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (violation_id) REFERENCES violation_logs(id),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 淬炼记录（居家/健身房，按 user_id+record_date 唯一，upsert 覆盖）
CREATE TABLE IF NOT EXISTS body_training_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  record_date TEXT NOT NULL,
  mode TEXT NOT NULL,
  warmup_done INTEGER NOT NULL DEFAULT 0,
  dead_bug_done INTEGER NOT NULL DEFAULT 0,
  pushup_done INTEGER NOT NULL DEFAULT 0,
  kegel_done INTEGER NOT NULL DEFAULT 0,
  gym_plan TEXT,
  gym_volume TEXT,
  duration_min INTEGER,
  remark TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(user_id, record_date),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 积分流水
CREATE TABLE IF NOT EXISTS merit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  record_date TEXT NOT NULL,
  change INTEGER NOT NULL,
  reason TEXT NOT NULL,
  category TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 索引
CREATE INDEX IF NOT EXISTS idx_daily_user_date ON daily_records(user_id, record_date);
CREATE INDEX IF NOT EXISTS idx_violation_user_date ON violation_logs(user_id, record_date);
CREATE INDEX IF NOT EXISTS idx_merit_user_date ON merit_logs(user_id, record_date);
