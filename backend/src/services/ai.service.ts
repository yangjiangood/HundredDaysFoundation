import { db } from '../db';
import { aiApiKey, aiApiBase, aiModel } from '../config';
import { getTodayStr } from '../utils/date';

// ===== 返回类型定义（与前端 api/ai.ts 对齐）=====
export interface WeeklyReport {
  period: string;
  summary: string;
  highlights: string[];
  warnings: string[];
  suggestions: string[];
  trend: string;
}

export interface ViolationPattern {
  rule: string;
  trigger: string;
  frequency: string;
  suggestion: string;
}

export interface ViolationAnalysis {
  patterns: ViolationPattern[];
  root_cause: string;
  improvement_plan: string;
}

export interface StageReview {
  stage: string;
  review: string;
  score: number;
  strengths: string[];
  next_stage_advice: string;
}

// ===== 固定系统提示 =====
const SYSTEM_PROMPT = `你是「百日筑基·归源重塑系统」的AI修行导师。基于宿主的修行数据，给出简洁、有针对性的分析。
要求：
1. 保持系统流暗黑科幻叙事风格，称呼用户为「宿主」
2. 分析基于数据，不编造
3. 建议具体可执行，不超过3条
4. 返回严格JSON，不要markdown代码块`;

// ===== 工具：安全取值（缺失/类型不符时填默认）=====
function asStr(v: unknown, def = ''): string {
  return typeof v === 'string' ? v : def;
}
function asNum(v: unknown, def = 0): number {
  return typeof v === 'number' && !Number.isNaN(v) ? v : def;
}
function asStrArr(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
}
function asObjArr(v: unknown): Record<string, unknown>[] {
  return Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => !!x && typeof x === 'object') : [];
}

// ===== 上海时区日期（偏移 daysAgo 天）=====
function shanghaiDateStr(daysAgo: number): string {
  const now = new Date();
  const shanghaiMs = now.getTime() + 8 * 60 * 60 * 1000;
  const target = new Date(shanghaiMs - daysAgo * 24 * 60 * 60 * 1000);
  return target.toISOString().slice(0, 10);
}

// ===== LLM 调用核心：OpenAI 兼容 chat/completions =====
// 网络失败/超时/HTTP错误 → 抛错（由路由层捕获降级）
// JSON.parse 失败 → 返回空对象（由调用方填默认值）
export async function callLLM(systemPrompt: string, userPrompt: string): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    const resp = await fetch(`${aiApiBase}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${aiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: aiModel,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.7,
        response_format: { type: 'json_object' },
      }),
      signal: controller.signal,
    });
    if (!resp.ok) {
      throw new Error(`LLM接口返回 ${resp.status}: ${await resp.text()}`);
    }
    const data = await resp.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('LLM返回内容为空');
    }
    try {
      return JSON.parse(content);
    } catch {
      // JSON.parse 失败：返回空对象，由调用方填默认值
      return {};
    }
  } finally {
    clearTimeout(timer);
  }
}

// ===== 数据采集 =====
interface DailyRow {
  record_date: string;
  task_work: number; task_study: number; task_training: number; task_sleep: number; task_finance: number;
  training_mode: string | null;
  bed_time: string | null;
  phone_in_bed: number;
  insight: string | null;
  merit_total: number;
  stage: string;
}
interface ViolationRow {
  record_date: string;
  rule_type: string;
  rule_name: string;
  penalty: number;
  review_required: number;
  reviewed: number;
}
interface MeritLogRow {
  record_date: string;
  change: number;
  reason: string;
  category: string;
}

function fetchDailyRange(userId: number, startDate: string, endDate: string): DailyRow[] {
  return db.prepare(
    'SELECT record_date, task_work, task_study, task_training, task_sleep, task_finance, training_mode, bed_time, phone_in_bed, insight, merit_total, stage FROM daily_records WHERE user_id=? AND record_date>=? AND record_date<=? ORDER BY record_date ASC'
  ).all(userId, startDate, endDate) as DailyRow[];
}
function fetchViolationRange(userId: number, startDate: string, endDate: string): ViolationRow[] {
  return db.prepare(
    'SELECT record_date, rule_type, rule_name, penalty, review_required, reviewed FROM violation_logs WHERE user_id=? AND record_date>=? AND record_date<=? ORDER BY record_date ASC'
  ).all(userId, startDate, endDate) as ViolationRow[];
}
function fetchMeritLogRange(userId: number, startDate: string, endDate: string): MeritLogRow[] {
  return db.prepare(
    'SELECT record_date, change, reason, category FROM merit_logs WHERE user_id=? AND record_date>=? AND record_date<=? ORDER BY record_date ASC'
  ).all(userId, startDate, endDate) as MeritLogRow[];
}

const STAGE_LABEL: Record<string, string> = {
  pain: '断瘾阵痛期',
  repair: '身心修复期',
  transform: '蜕变圆满期',
  completed: '修行圆满',
};

function formatDailyTable(rows: DailyRow[]): string {
  if (!rows.length) return '（无打卡记录）';
  const header = '日期 | 工作 | 学习 | 淬炼 | 安寝 | 财务 | 训练模式 | 上床时间 | 床上手机 | 积分 | 阶段 | 顿悟';
  const body = rows.map((r) =>
    `${r.record_date} | ${r.task_work ? '✓' : '✗'} | ${r.task_study ? '✓' : '✗'} | ${r.task_training ? '✓' : '✗'} | ${r.task_sleep ? '✓' : '✗'} | ${r.task_finance ? '✓' : '✗'} | ${r.training_mode ?? '-'} | ${r.bed_time ?? '-'} | ${r.phone_in_bed ? '是' : '否'} | ${r.merit_total} | ${STAGE_LABEL[r.stage] ?? r.stage} | ${r.insight ?? '-'}`
  ).join('\n');
  return `${header}\n${body}`;
}
function formatViolationTable(rows: ViolationRow[]): string {
  if (!rows.length) return '（无违戒记录）';
  return rows.map((v) => `${v.record_date} | ${v.rule_name} | 扣${v.penalty} | ${v.review_required ? '需复盘' : '常规'} | ${v.reviewed ? '已复盘' : '未复盘'}`).join('\n');
}
function aggregateMerit(logs: MeritLogRow[]): string {
  if (!logs.length) return '（无积分流水）';
  let bonus = 0, penalty = 0;
  for (const l of logs) {
    if (l.change >= 0) bonus += l.change; else penalty += l.change;
  }
  return `奖励合计 +${bonus}，扣减合计 ${penalty}，净变化 ${bonus + penalty}`;
}

// ===== 周报：取最近14天数据（本周7天+上周7天）=====
export async function getWeeklyReport(userId: number): Promise<WeeklyReport> {
  const today = getTodayStr();
  const startDate = shanghaiDateStr(13); // 含今日共14天
  const daily = fetchDailyRange(userId, startDate, today);
  const violations = fetchViolationRange(userId, startDate, today);
  const meritLogs = fetchMeritLogRange(userId, startDate, today);

  // 聚合指标
  const checkinDays = daily.length;
  const totalMerit = daily.reduce((s, r) => s + r.merit_total, 0);
  const taskDone = daily.reduce((s, r) => s + r.task_work + r.task_study + r.task_training + r.task_sleep + r.task_finance, 0);
  const violationCount = violations.length;
  const lustCount = violations.filter((v) => v.rule_type === 'lust').length;
  const lateCount = violations.filter((v) => v.rule_type === 'late_sleep').length;
  const phoneCount = violations.filter((v) => v.rule_type === 'phone_in_bed').length;

  const userPrompt = `请基于宿主近14天（${startDate} 至 ${today}）的修行数据生成周报。

【聚合指标】
打卡天数：${checkinDays}/14
累计积分：${totalMerit}
任务完成总数：${taskDone}（满分 ${checkinDays * 5}）
违戒次数：${violationCount}（其中禁色戒 ${lustCount}、熬夜 ${lateCount}、床上手机 ${phoneCount}）

【每日打卡明细】
${formatDailyTable(daily)}

【违戒明细】
${formatViolationTable(violations)}

【积分流水汇总】
${aggregateMerit(meritLogs)}

请返回严格JSON，字段如下：
{
  "period": "周报时间范围描述",
  "summary": "整体总结（2-3句，系统流风格）",
  "highlights": ["亮点1", "亮点2"],
  "warnings": ["警示1", "警示2"],
  "suggestions": ["建议1", "建议2", "建议3"],
  "trend": "趋势判断：上升/平稳/下滑，附一句说明"
}`;

  const raw = await callLLM(SYSTEM_PROMPT, userPrompt);
  return {
    period: asStr(raw.period, `${startDate} 至 ${today}`),
    summary: asStr(raw.summary, '本周数据已记录，AI分析暂未生成。'),
    highlights: asStrArr(raw.highlights),
    warnings: asStrArr(raw.warnings),
    suggestions: asStrArr(raw.suggestions),
    trend: asStr(raw.trend, '平稳'),
  };
}

// ===== 违戒分析：取全部违戒数据，分析模式 =====
export async function getViolationAnalysis(userId: number): Promise<ViolationAnalysis> {
  const violations = db.prepare(
    'SELECT record_date, rule_type, rule_name, penalty, review_required, reviewed FROM violation_logs WHERE user_id=? ORDER BY record_date ASC'
  ).all(userId) as ViolationRow[];

  // 按规则类型聚合
  const grouped: Record<string, { name: string; count: number; totalPenalty: number; dates: string[]; reviewedCount: number }> = {};
  for (const v of violations) {
    if (!grouped[v.rule_type]) {
      grouped[v.rule_type] = { name: v.rule_name, count: 0, totalPenalty: 0, dates: [], reviewedCount: 0 };
    }
    grouped[v.rule_type].count++;
    grouped[v.rule_type].totalPenalty += v.penalty;
    grouped[v.rule_type].dates.push(v.record_date);
    if (v.reviewed) grouped[v.rule_type].reviewedCount++;
  }

  const groupSummary = Object.entries(grouped)
    .map(([, g]) => `${g.name}：${g.count}次，累计扣${g.totalPenalty}分，复盘${g.reviewedCount}/${g.count}次，触发日期：${g.dates.join(', ')}`)
    .join('\n') || '（无违戒记录）';

  const userPrompt = `请基于宿主全部违戒数据进行分析。

【违戒总览】
违戒总数：${violations.length}

【按规则分类】
${groupSummary}

【违戒明细】
${formatViolationTable(violations)}

请返回严格JSON，字段如下：
{
  "patterns": [
    { "rule": "中文规则名（必须用上方【按规则分类】中的中文名，如『禁色戒』『熬夜超时』『卧床私持手机』『任务未完成』，禁止使用英文）", "trigger": "触发场景/时段规律", "frequency": "频率描述", "suggestion": "针对性建议" }
  ],
  "root_cause": "根本原因分析（系统流风格）",
  "improvement_plan": "改进计划（具体可执行，不超过3步）"
}`;

  const raw = await callLLM(SYSTEM_PROMPT, userPrompt);
  const patterns = asObjArr(raw.patterns).map((p) => ({
    rule: asStr(p.rule),
    trigger: asStr(p.trigger),
    frequency: asStr(p.frequency),
    suggestion: asStr(p.suggestion),
  }));
  return {
    patterns,
    root_cause: asStr(raw.root_cause, '暂无明显根本原因。'),
    improvement_plan: asStr(raw.improvement_plan, '建议持续守戒，逐日精进。'),
  };
}

// ===== 阶段点评：聚合指定阶段数据，AI点评 =====
export async function getStageReview(userId: number, stage: string): Promise<StageReview> {
  const daily = db.prepare(
    'SELECT record_date, task_work, task_study, task_training, task_sleep, task_finance, training_mode, bed_time, phone_in_bed, insight, merit_total, stage FROM daily_records WHERE user_id=? AND stage=? ORDER BY record_date ASC'
  ).all(userId, stage) as DailyRow[];

  // 该阶段违戒（通过 record_date 关联）
  const dates = daily.map((d) => d.record_date);
  let violations: ViolationRow[] = [];
  if (dates.length) {
    const placeholders = dates.map(() => '?').join(',');
    violations = db.prepare(
      `SELECT record_date, rule_type, rule_name, penalty, review_required, reviewed FROM violation_logs WHERE user_id=? AND record_date IN (${placeholders}) ORDER BY record_date ASC`
    ).all(userId, ...dates) as ViolationRow[];
  }

  const meritLogs = db.prepare(
    `SELECT record_date, change, reason, category FROM merit_logs WHERE user_id=? AND record_date IN (SELECT record_date FROM daily_records WHERE user_id=? AND stage=?) ORDER BY record_date ASC`
  ).all(userId, userId, stage) as MeritLogRow[];

  // 聚合指标
  const days = daily.length;
  const totalMerit = daily.reduce((s, r) => s + r.merit_total, 0);
  const avgMerit = days ? Math.round((totalMerit / days) * 10) / 10 : 0;
  const fullDays = daily.filter((r) => r.task_work + r.task_study + r.task_training + r.task_sleep + r.task_finance === 5).length;
  const taskDone = daily.reduce((s, r) => s + r.task_work + r.task_study + r.task_training + r.task_sleep + r.task_finance, 0);
  const violationCount = violations.length;
  const lustCount = violations.filter((v) => v.rule_type === 'lust').length;
  const insights = daily.map((r) => r.insight).filter((x): x is string => !!x);

  const stageLabel = STAGE_LABEL[stage] ?? stage;
  const userPrompt = `请基于宿主在【${stageLabel}】阶段的全部修行数据进行点评。

【阶段聚合指标】
阶段：${stageLabel}
打卡天数：${days}
累计积分：${totalMerit}（日均 ${avgMerit}）
任务完成总数：${taskDone}（满分 ${days * 5}）
圆满天数（五项全完成）：${fullDays}
违戒次数：${violationCount}（其中禁色戒 ${lustCount}）
顿悟记录数：${insights.length}

【每日打卡明细】
${formatDailyTable(daily)}

【违戒明细】
${formatViolationTable(violations)}

【积分流水汇总】
${aggregateMerit(meritLogs)}

【宿主顿悟记录】
${insights.length ? insights.map((t, i) => `${i + 1}. ${t}`).join('\n') : '（无顿悟记录）'}

请返回严格JSON，字段如下：
{
  "stage": "${stageLabel}",
  "review": "阶段总体点评（系统流风格，3-5句）",
  "score": 阶段评分（0-100整数）,
  "strengths": ["优势1", "优势2"],
  "next_stage_advice": "下一阶段修行建议（具体可执行）"
}`;

  const raw = await callLLM(SYSTEM_PROMPT, userPrompt);
  return {
    stage: asStr(raw.stage, stageLabel),
    review: asStr(raw.review, '阶段数据已记录，AI点评暂未生成。'),
    score: asNum(raw.score, 0),
    strengths: asStrArr(raw.strengths),
    next_stage_advice: asStr(raw.next_stage_advice, '继续守戒精进，稳步前行。'),
  };
}
