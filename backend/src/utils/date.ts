// 获取上海时区（UTC+8）当日 YYYY-MM-DD
// Docker 中设 TZ=Asia/Shanghai，开发环境 Windows 上海时区，统一用 +8 偏移确保一致
export function getTodayStr(): string {
  const now = new Date();
  const shanghai = new Date(now.getTime() + 8 * 60 * 60 * 1000);
  return shanghai.toISOString().slice(0, 10);
}
