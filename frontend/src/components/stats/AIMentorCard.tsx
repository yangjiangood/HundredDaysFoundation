import React, { useCallback, useEffect, useState } from 'react';
import { aiApi, type WeeklyReport, type ViolationAnalysis, type StageReview } from '../../api/ai';

// 上一阶段映射：阶段点评传当前阶段的上一阶段
const PREV_STAGE: Record<string, string | null> = {
  pain: null,
  repair: 'pain',
  transform: 'repair',
  completed: 'transform',
};

type View = 'weekly' | 'violation' | 'stage';

type ResultData = WeeklyReport | ViolationAnalysis | StageReview;

function isErrorResp(d: unknown): d is { error: string; detail?: string } {
  return !!d && typeof d === 'object' && 'error' in d;
}

export default function AIMentorCard({ currentStage }: { currentStage: string }) {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState<View | null>(null);
  const [data, setData] = useState<ResultData | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    aiApi
      .status()
      .then((s) => setEnabled(s.enabled))
      .catch(() => setEnabled(false));
  }, []);

  const run = useCallback(
    async (v: View) => {
      setLoading(true);
      setView(v);
      setErrorMsg(null);
      setData(null);
      try {
        let res: WeeklyReport | ViolationAnalysis | StageReview | { error: string; detail?: string };
        if (v === 'weekly') {
          res = await aiApi.weeklyReport();
        } else if (v === 'violation') {
          res = await aiApi.violationAnalysis();
        } else {
          const prev = PREV_STAGE[currentStage] ?? currentStage;
          res = await aiApi.stageReview(prev);
        }
        if (isErrorResp(res)) {
          setErrorMsg(res.detail || res.error);
        } else {
          setData(res);
        }
      } catch (e) {
        setErrorMsg(e instanceof Error ? e.message : '请求失败');
      } finally {
        setLoading(false);
      }
    },
    [currentStage]
  );

  const prevStage = PREV_STAGE[currentStage] ?? null;

  return (
    <div className="glass-panel p-4">
      <div className="relative z-10 mb-3 flex items-center justify-between">
        <h3 className="font-mono text-sm tracking-widest text-accent-purple text-glow-purple">◈ AI修行导师 ◈</h3>
        <span className="text-[10px] text-text-dim/70">
          {enabled === null ? '检测中…' : enabled ? '在线' : '未开启'}
        </span>
      </div>

      {/* 未启用：灰色提示 */}
      {enabled === false && (
        <div className="relative z-10 rounded border border-border-glow/30 bg-black/30 p-4 text-center text-xs text-text-dim">
          <div className="font-mono text-text-dim/60">未开启</div>
          <div className="mt-1 text-text-dim/70">请配置 AI_API_KEY 以启用 AI 修行导师</div>
        </div>
      )}

      {/* 已启用：三个功能按钮 */}
      {enabled === true && (
        <>
          <div className="relative z-10 flex flex-wrap gap-2">
            <button
              type="button"
              className="neon-btn flex-1 px-3 py-2 text-xs font-mono"
              disabled={loading}
              onClick={() => run('weekly')}
            >
              周报
            </button>
            <button
              type="button"
              className="neon-btn flex-1 px-3 py-2 text-xs font-mono"
              disabled={loading}
              onClick={() => run('violation')}
            >
              违戒分析
            </button>
            <button
              type="button"
              className="neon-btn flex-1 px-3 py-2 text-xs font-mono"
              disabled={loading || !prevStage}
              title={prevStage ? `点评上一阶段：${prevStage}` : '当前处于首阶段，无可点评的上一阶段'}
              onClick={() => run('stage')}
            >
              阶段点评
            </button>
          </div>

          {/* 加载态 */}
          {loading && (
            <div className="relative z-10 mt-4 text-center">
              <div className="animate-pulse-glow font-mono text-sm text-accent-purple text-glow-purple">
                ◈ AI分析中… ◈
              </div>
              <div className="mt-1 text-[10px] text-text-dim">
                <span className="sys-prefix">【系统提示】</span>正在解析宿主修行数据……
              </div>
            </div>
          )}

          {/* 错误态 + 重试 */}
          {!loading && errorMsg && (
            <div className="relative z-10 mt-4 rounded border border-danger/40 bg-danger/10 p-3 text-xs">
              <div className="font-mono text-danger">⚠ 分析失败</div>
              <div className="mt-1 text-text-dim">{errorMsg}</div>
              <button
                type="button"
                className="neon-btn mt-2 px-3 py-1 text-[11px] font-mono"
                onClick={() => view && run(view)}
              >
                重试
              </button>
            </div>
          )}

          {/* 结果展示 */}
          {!loading && !errorMsg && data && view === 'weekly' && (
            <WeeklyReportView data={data as WeeklyReport} />
          )}
          {!loading && !errorMsg && data && view === 'violation' && (
            <ViolationAnalysisView data={data as ViolationAnalysis} />
          )}
          {!loading && !errorMsg && data && view === 'stage' && (
            <StageReviewView data={data as StageReview} />
          )}
        </>
      )}
    </div>
  );
}

// ===== 周报视图 =====
function WeeklyReportView({ data }: { data: WeeklyReport }) {
  return (
    <div className="relative z-10 mt-4 space-y-3 text-xs">
      <div className="text-[10px] text-text-dim/70 font-mono">{data.period}</div>
      <div className="text-text-main leading-relaxed">{data.summary}</div>
      {data.trend && (
        <div className="inline-block rounded border border-accent-cyan/50 bg-accent-cyan/10 px-2 py-0.5 text-[11px] font-mono text-accent-cyan">
          趋势：{data.trend}
        </div>
      )}
      {data.highlights.length > 0 && (
        <SectionList title="亮点" items={data.highlights} color="#22c55e" icon="✦" />
      )}
      {data.warnings.length > 0 && (
        <SectionList title="警示" items={data.warnings} color="#ef4444" icon="⚠" />
      )}
      {data.suggestions.length > 0 && (
        <SectionList title="建议" items={data.suggestions} color="#a855f7" icon="◈" />
      )}
    </div>
  );
}

// ===== 违戒分析视图 =====
function ViolationAnalysisView({ data }: { data: ViolationAnalysis }) {
  return (
    <div className="relative z-10 mt-4 space-y-3 text-xs">
      {data.patterns.length > 0 ? (
        <div className="space-y-2">
          <div className="text-[11px] font-mono text-accent-purple">违戒模式</div>
          {data.patterns.map((p, i) => (
            <div key={i} className="rounded border border-border-glow/50 bg-black/30 p-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-accent-cyan">{p.rule}</span>
                <span className="text-[10px] text-text-dim">{p.frequency}</span>
              </div>
              <div className="mt-1 text-text-dim">触发：{p.trigger}</div>
              <div className="mt-0.5 text-text-main">建议：{p.suggestion}</div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-text-dim">暂无违戒模式数据</div>
      )}
      <div>
        <div className="text-[11px] font-mono text-accent-purple">根本原因</div>
        <div className="mt-1 text-text-main leading-relaxed">{data.root_cause}</div>
      </div>
      <div>
        <div className="text-[11px] font-mono text-accent-purple">改进计划</div>
        <div className="mt-1 text-text-main leading-relaxed">{data.improvement_plan}</div>
      </div>
    </div>
  );
}

// ===== 阶段点评视图 =====
function StageReviewView({ data }: { data: StageReview }) {
  return (
    <div className="relative z-10 mt-4 space-y-3 text-xs">
      <div className="flex items-center justify-between">
        <span className="stage-badge text-accent-gold" style={{ color: '#fbbf24', borderColor: '#fbbf24', background: '#fbbf241a' }}>
          {data.stage}
        </span>
        <div className="text-right">
          <div className="text-[10px] text-text-dim">阶段评分</div>
          <div className="font-mono text-2xl font-bold text-accent-gold text-glow-gold">{data.score}</div>
        </div>
      </div>
      <div className="text-text-main leading-relaxed">{data.review}</div>
      {data.strengths.length > 0 && (
        <SectionList title="优势" items={data.strengths} color="#22c55e" icon="✦" />
      )}
      <div>
        <div className="text-[11px] font-mono text-accent-purple">下一阶段建议</div>
        <div className="mt-1 text-text-main leading-relaxed">{data.next_stage_advice}</div>
      </div>
    </div>
  );
}

// ===== 通用列表小节 =====
function SectionList({ title, items, color, icon }: { title: string; items: string[]; color: string; icon: string }) {
  return (
    <div>
      <div className="text-[11px] font-mono" style={{ color }}>
        {icon} {title}
      </div>
      <ul className="mt-1 space-y-1">
        {items.map((t, i) => (
          <li key={i} className="flex gap-1.5 text-text-main leading-relaxed">
            <span style={{ color }}>·</span>
            <span>{t}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
