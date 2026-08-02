# 模块G：前端 Archive（档案）+ Stats（统计）+ Settings（设置）设计文档

> 模块序号：G
> 设计日期：2026-08-02
> 前置依赖：模块E（前端骨架/主题/Auth/Layout/SystemDialog）、模块F（Dashboard/API 封装模式）、模块D（后端 stats 接口 + auth/password + config/cultivation-start）、模块C（后端 checkin/list + checkin/:date 详情）

---

## 一、功能职责

| 子模块 | 功能点 | 对应方案章节 |
| --- | --- | --- |
| Archive 档案库 | 打卡记录按日期倒序分页列表 + 阶段筛选；每条卡片展示日期/第N天/阶段/任务图标/积分/违戒徽章；点击卡片展开右侧详情抽屉（完整任务状态、淬炼记录、安寝情况、当日感悟、违戒日志、复盘笔记、积分流水） | 方案 5.5 |
| Stats 修行统计 | 顶部概览卡（累计积分/打卡天数/总违戒/任务完成率）；三阶段汇总卡对比；折线图（每日积分趋势，含百日周期与圆满后）；环图（5 项任务完成率）；柱图（违戒类型分布）；淬炼统计 Tab（居家→次数+4项子项完成数；健身房→次数+累计时长） | 方案 5.6 |
| Settings 设置 | 修行开始日期修改（PUT /config/cultivation-start，二次确认：修改后不回溯历史 stage，仅影响后续）；修改密码（POST /auth/password，old + new + confirm 三字段前端校验） | 方案 5.1 设置项、方案 4.4 规则1 |

---

## 二、文件清单

```
frontend/src/
├── api/
│   ├── stats.ts           // 新建：统计接口封装（5 个 GET）
│   ├── user.ts            // 新建：用户设置接口封装（改密 + 修开日）
│   └── checkin.ts         // 扩展：列表分页 listPage 方法（已有 today/progress/submit/detail）
├── components/
│   ├── archive/
│   │   ├── RecordCard.tsx      // 档案列表单条卡片（含阶段徽章/任务5图标/积分/违戒徽章）
│   │   └── DetailDrawer.tsx    // 档案详情右抽屉（完整记录 + 积分流水）
│   └── stats/
│       ├── OverviewCard.tsx    // 顶部四格概览卡
│       ├── StageSummary.tsx    // 三阶段汇总卡组
│       ├── MeritTrendChart.tsx // 折线图（Recharts LineChart）
│       ├── TaskRateChart.tsx   // 环图（Recharts PieChart 5 扇）
│       └── ViolationBarChart.tsx // 柱图（Recharts BarChart）
└── pages/
    ├── Archive.tsx        // 档案库主页面（筛选区 + 列表 + 抽屉）
    ├── Stats.tsx          // 统计主页面（概览→阶段→折线→环图→柱图→淬炼Tab）
    └── Settings.tsx       // 设置主页面（两卡片：修开日 + 改密）
```

---

## 三、API 契约（vs 后端路由前缀 `/api`）

### 3.1 checkin 扩展（档案列表）
- `GET /api/checkin/list/page?page=1&size=20&stage=pain` → `{ list: DailyRecord[], total: number, page, size }`
- `GET /api/checkin/:date` → `DetailResp`（与 Dashboard 已复用 detail 一致：含 record/training/violations/merit_logs/reflections）

### 3.2 stats（统计 5 个）
| 方法 | 路径 | 响应结构 |
| --- | --- | --- |
| GET | /stats/overview | `{ cumulative_merit, checkin_days, violation_count, task_completion_rate, stages: [{stage,label,merit,days,violations}×3] }` |
| GET | /stats/merit-trend | `{ trend: [{record_date, merit_total}] }`（按日期升序） |
| GET | /stats/task-rate | `{ rates: {work,study,training,sleep,finance} }`（每项 0-1 比例） |
| GET | /stats/violation-distribution | `{ distribution: [{rule_type,rule_name,c}] }`（按 c 倒序） |
| GET | /stats/training | `{ home: {count,warmup,dead_bug,pushup,kegel}, gym: {count,total_duration} }` |

### 3.3 user 设置（2 个）
| 方法 | 路径 | 请求 | 响应 |
| --- | --- | --- | --- |
| PUT | /config/cultivation-start | `{ cultivation_start_date: "YYYY-MM-DD" }` | `{ success: true, cultivation_start_date }` |
| POST | /auth/password | `{ oldPassword, newPassword }` | `{ success: true }` |

> 改密前端校验：新密码长度 ≥6、newPassword === confirmPassword（confirm 仅前端用，后端不接收）
> 修开日成功后：① dispatch `hdf:progress-refresh` 通知 Layout 刷新进度；② re-fetch `/auth/me` 同步 AuthContext.user.cultivation_start_date

---

## 四、各页面/组件设计要点

### 4.1 Archive 档案库

**布局**
```
┌─────────────────────────────────────────┐
│ 筛选栏：[全部阶段 ▾]  [清除筛选]  共 N 条│
├─────────────────────────────────────────┤
│ [卡片1] 日期 / 第1天 / pain / 🟪🟪🟪⬜🟪  积分70  违戒🔴 │
│ [卡片2] 日期 / 第2天 / pain / 🟪🟪🟪🟪🟪  积分70         │
│   ...                                     │
│ < < 1 > >   上一页/下一页 页码导航       │
└─────────────────────────────────────────┘
```

**卡片 RecordCard 要点**
- 5 个任务图标：work/study/training/sleep/finance，完成则紫辉光色块 + 对号，未完成则灰边框空块
- 违戒徽章：若 violations>0（或 detail.violations.length>0）则显示红色"⚠ N条违戒"
- 阶段徽章：pain/repair/transform/completed 四色徽章
- 积分：右侧 font-mono 大号数字，0 显示红色、≥50 青金色

**详情抽屉 DetailDrawer 要点**
- 右侧滑出（Framer Motion animateX），背景 dim mask + 可点蒙层关闭
- 分区：基础信息 / 任务勾选状态 + 安寝判定 / 淬炼记录 home 或 gym / 当日感悟 / 违戒日志列表（含禁色戒复盘笔记，如果有）/ 积分流水
- 如果是禁色戒清零日：积分 0 红色大字 + 显示复盘笔记关联的 reflection_notes 内容

**列表数据获取策略**
- `list/page` 返回精简字段不含 violations/training，卡片级无法直接判断"是否有违戒"。**简化策略**：卡片上不展示"违戒 N 条"徽章（改为仅用积分颜色暗示——低积分可能违戒；点开详情才看到完整违戒列表）。这样后端不用改接口，精简高效。

### 4.2 Stats 修行统计

**页面顺序（顶部到底）**
1. **OverviewCard**：四格小卡横向，每格 图标+标题+数值；任务完成率百分比显示
2. **StageSummary**：三卡并排（断瘾阵痛期/身心修复期/蜕变圆满期），每卡显示阶段积分小计 / 打卡天数 / 违戒次数；**无打卡的阶段显示灰色 0 值**
3. **MeritTrendChart**：Recharts LineChart，X 轴 record_date，Y 轴 merit_total，曲线 stroke="#7df9ff" 青金，data point 紫点，面积渐变填充
4. **TaskRateChart**：Recharts PieChart 环形，5 扇分别对应凡尘课业/悟道修习/躯体淬炼/安寝持戒/财库积蓄，配色紫/青/金/粉/蓝；中心显示"平均完成率"
5. **ViolationBarChart**：Recharts BarChart，X 轴 rule_name，Y 轴 count，柱色按 rule_type 映射：lust→红、phone_in_bed→橙、late_sleep→紫、task_miss→灰
6. **淬炼统计 Tab**：居家 Tab → 4 子项条形（热身/死虫/俯卧撑/凯格尔，底色紫青渐变）+ 总训练次数；健身房 Tab → 训练次数 + 累计时长（分钟→小时换算）

### 4.3 Settings 设置

**卡片1：修行开始日期**
- 当前值显示（只读展示，来自 AuthContext.user.cultivation_start_date）
- date picker 输入框 + 【修改】按钮
- 点击修改 → SystemDialog 二次确认：
  > 修改修行开始日期将仅影响此后的进度判定（第N天/阶段），历史记录的 stage/积分不回溯重算。确定继续？
- 成功：【系统提示】修行开始日期已更新，Layout 进度条自动刷新 + AuthContext 更新 user

**卡片2：修改密码**
- 三个输入：旧密码（type=password）、新密码（≥6）、确认新密码
- 前端校验：确认新密码必须等于新密码；新密码长度≥6
- 【保存修改】按钮 → 成功后 SystemDialog：
  > 【系统提示】密码已更新。下次登录请使用新密码。
- 失败（旧密码错误等）显示后端错误消息

---

## 五、交叉验证自检

| 检查项 | 结果 |
| --- | --- |
| Archive 列表接口 /checkin/list/page 是否存在 | ✔ checkin.routes.ts#L137 |
| Archive 详情接口 /checkin/:date 是否含 violations/merit_logs/reflections/training | ✔ checkin.routes.ts#L156 |
| Stats 5 个接口是否覆盖方案 5.6 全部功能 | ✔ overview 含 stages 三阶段；trend/taskRate/violationDist/training 齐全 |
| Settings 修改修开日是否符合方案 4.4 规则1（仅改 DB，不回溯历史 stage） | ✔ config.routes.ts#L24 只 UPDATE users，不重写 daily_records.stage |
| Settings 改密是否 6 位限制 + bcrypt + 旧密码校验 | ✔ auth.routes.ts#L46-L63 |
| 修开日更新后 Layout 进度与 AuthContext 同步 | 设计已包含：progress-refresh 事件 + refreshUser() |
| 图表颜色与暗黑科幻主题一致 | 紫 #a855f7 / 青 #7df9ff / 金 #d4af37 / 红 #ef4444 |
| 所有页面使用 glass-panel + 系统流文案（【系统提示】前缀） | ✔ 复用模块E 主题样式 |

---

## 六、验证清单（开发完成后 Puppeteer 核对）

- [x] Archive：默认加载第 1 页，列表显示已有打卡记录（第 1 天积分 0 + pain 阶段徽章，5/5 任务✓）
- [x] Archive：点击记录卡片打开右侧详情抽屉，显示任务状态/感悟/积分流水/禁色戒复盘（居家4淬炼+完美安寝判定+复盘笔记完整）
- [x] Archive：阶段筛选下拉选择 pain，下拉含 5 选项（全部/pain/repair/transform/completed）
- [x] Stats：概览四卡显示累计积分 0、打卡 1 天、违戒 1 条、任务完成率 100%
- [x] Stats：三阶段卡片仅 pain 有数据，repair/transform 显示 0（半透明灰色）
- [x] Stats：折线图 1 数据点、环图 5 扇任务完成率、柱图显示禁色戒 1 条（三节标题全部渲染）
- [x] Stats：淬炼 Tab 切换居家/健身房，居家4进度条；健身房显示次数+累计时长+小时换算
- [x] Settings：修改修行开始日期（2026-08-02→2026-08-01），二次确认"不回溯历史stage"成功，进度条第1天变第2天；还原后为第1天
- [x] Settings：修改密码，旧密码错→【修改失败】"旧密码错误"；host123456→newpass6→【修改成功】"密码已更新"；已还原

### 交叉验证修正（开发中发现）

1. **STAGE_LABEL shared/types 未导出**：设计中假定 shared/types 导出 STAGE_LABEL const，实际类型检查报 TS2305。已在 RecordCard、DetailDrawer、Archive 三处本地定义 `STAGE_LABEL: Record<string,string>` 常量作为替代；同步更新 Dashboard 未用到此所以无影响。
2. **DetailDrawer TASK_META key 推断问题**：原 `key: keyof DetailResp['record']` 因 record 含 `null` 推断为 never，报 TS2322。已改为 `keyof DailyRecord`（NonNullable）。
