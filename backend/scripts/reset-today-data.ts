/**
 * 清空当前 host 用户今日及以后的全部打卡数据（保留账号与修行开始日期）。
 * 用法：npx tsx scripts/reset-today-data.ts
 * 可重复执行；不会删除 users 表数据，也不会改修行开始日期。
 */
import BetterSqlite3 from 'better-sqlite3';

function getTodayStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const db = new BetterSqlite3('./data/foundation.db');
const userIdRow = db.prepare('SELECT id FROM users WHERE username=?').get('host') as { id: number } | undefined;
if (!userIdRow) {
  console.error('❌ 未找到 host 用户，请检查数据库');
  process.exit(1);
}
const uid = userIdRow.id;
const today = getTodayStr();
console.log('host user id =', uid, 'today =', today);

const tx = db.transaction(() => {
  // 按外键依赖顺序删除（复盘笔记 → 积分流水 → 训练记录 → 违戒日志 → 每日打卡主表）
  const r1 = db
    .prepare('DELETE FROM reflection_notes WHERE violation_id IN (SELECT id FROM violation_logs WHERE user_id=? AND record_date >= ?)')
    .run(uid, today);
  const r2 = db.prepare('DELETE FROM merit_logs WHERE user_id=? AND record_date >= ?').run(uid, today);
  const r3 = db.prepare('DELETE FROM body_training_records WHERE user_id=? AND record_date >= ?').run(uid, today);
  const r4 = db.prepare('DELETE FROM violation_logs WHERE user_id=? AND record_date >= ?').run(uid, today);
  const r5 = db.prepare('DELETE FROM daily_records WHERE user_id=? AND record_date >= ?').run(uid, today);
  console.log('deleted rows ->', {
    reflection_notes: r1.changes,
    merit_logs: r2.changes,
    body_training_records: r3.changes,
    violation_logs: r4.changes,
    daily_records: r5.changes,
  });
});
tx();

const cnt = {
  daily: (db.prepare('SELECT COUNT(*) c FROM daily_records WHERE user_id=?').get(uid) as any).c,
  violation: (db.prepare('SELECT COUNT(*) c FROM violation_logs WHERE user_id=?').get(uid) as any).c,
  training: (db.prepare('SELECT COUNT(*) c FROM body_training_records WHERE user_id=?').get(uid) as any).c,
  merit_logs: (db.prepare('SELECT COUNT(*) c FROM merit_logs WHERE user_id=?').get(uid) as any).c,
  reflection: (db.prepare('SELECT COUNT(*) c FROM reflection_notes WHERE user_id=?').get(uid) as any).c,
  cultivation_start_date: (db.prepare('SELECT cultivation_start_date FROM users WHERE id=?').get(uid) as any)
    .cultivation_start_date,
};
console.log('\nremaining counts ->', { ...cnt, users: 1 });
console.log('\n✅ 数据清空完成：保留账号 host，修开日=' + cnt.cultivation_start_date);
console.log('👉 请在浏览器刷新 http://localhost:3000 后重新打卡验收');
