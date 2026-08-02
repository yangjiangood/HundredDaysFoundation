# 模块F：前端 Dashboard 每日修行面板 设计文档

> 范围：每日修行打卡主面板，含任务勾选、躯体淬炼记录、安寝记录、感悟、提交核算、禁色戒忏悔、静心指引、强制复盘、阶段切换提示
> 依据：方案 5.2（打卡流程）、5.2.2（积分核算）、5.3（违戒触发）、5.3.1（强制复盘）、5.4（静心指引）、6.3.2（Dashboard 布局）
> 前置：模块E（前端骨架+主题+登录鉴权）已完成

---

## 一、功能职责

1. **当日状态加载**：进入面板加载当日记录 + 进度 + 待复盘检测
2. **四项任务勾选**：凡尘课业 / 悟道修习 / 躯体淬炼 / 财库积蓄（安寝持戒由系统自动判定，不可手勾，仅展示判定结果）
3. **躯体淬炼表单**：home（居家四项）/ gym（健身房计划+容量+时长）模式切换，默认值随阶段（pain→home，其余→gym），全程可手动切换
4. **安寝记录**：bed_time（HH:MM 上床收纳手机时间）+ phone_in_bed（卧床持手机勾选）+ task_sleep 判定结果实时预览
5. **当日感悟**：多行文本
6. **提交修行**：POST /api/checkin/submit → 弹窗展示积分核算结果（merit_total + 违戒 + 流水明细）
7. **禁色戒忏悔**：独立按钮 + 二次确认 → POST /api/violation/lust → 清零提示 + 触发复盘
8. **静心指引**：浮层按钮 → GET /api/config/meditation → SystemDialog 展示
9. **强制复盘**：进入面板检测 GET /api/violation/pending-review，有未复盘禁色戒则强制弹窗（不可关闭），提交 POST /api/violation/:id/review 后方可继续
10. **阶段切换提示**：第 31/61/101 天首次进入时弹窗（sessionStorage 防当日重复）

---

## 二、文件清单

| 文件 | 作用 |
| --- | --- |
| `frontend/src/pages/Dashboard.tsx` | 主页面：编排状态加载、各区块、弹窗 |
| `frontend/src/components/dashboard/TaskChecklist.tsx` | 四项任务勾选卡片（安寝持戒只读展示） |
| `frontend/src/components/dashboard/TrainingForm.tsx` | 躯体淬炼表单（home/gym 切换） |
| `frontend/src/components/dashboard/SleepSection.tsx` | 安寝记录（bed_time + phone_in_bed + 判定预览） |
| `frontend/src/components/dashboard/MeritBreakdown.tsx` | 提交后积分流水明细展示 |
| `frontend/src/components/dashboard/ReviewModal.tsx` | 强制复盘弹窗（不可关闭） |
| `frontend/src/components/dashboard/StageTransitionDialog.tsx` | 阶段切换提示弹窗 |
| `frontend/src/api/checkin.ts` | checkin 相关 API 封装 |
| `frontend/src/api/violation.ts` | violation 相关 API 封装 |
| `frontend/src/api/config.ts` | config（静心指引/阶段文案）API 封装 |

---

## 三、API 契约对照（与后端已实现接口一致）

| 接口 | 方法 | 用途 | 关键字段 |
| --- | --- | --- | --- |
| `/api/checkin/today` | GET | 当日记录 + 第几天 + 阶段 | `{ record, day_number, stage, today }` |
| `/api/checkin/progress` | GET | 进度（Layout 已用，Dashboard 复用） | `{ day_number, stage, total_days, cumulative_merit, stage_merit }` |
| `/api/checkin/submit` | POST | 提交打卡 | 请求：`{ task_work, task_study, task_training, task_finance, phone_in_bed, bed_time, insight, training_mode, training }`；响应：`{ record, training, violations, merit_logs, day_number, stage }` |
| `/api/violation/lust` | POST | 触发禁色戒忏悔 | 请求：`{ record_date? }`；响应：`{ success, violation }`；防重复触发返回 400 |
| `/api/violation/pending-review` | GET | 待复盘检测 | 响应：`{ pending: ViolationLog \| null }` |
| `/api/violation/:id/review` | POST | 提交复盘 | 请求：`{ content }`；响应：`{ success }` |
| `/api/config/meditation` | GET | 静心指引文案 | 响应：`{ text }` |
| `/api/config/stage-text` | GET | 阶段文案 | 响应：`{ stages: { [stage]: { label, title, desc } } }` |

**校验契约**（后端 checkin.routes.ts L56-58）：
- 勾选 task_training 时必须传 training_mode 与 training 对象，否则 400 `{ error: '勾选躯体淬炼需填写训练模式与训练记录' }`

---

## 四、交互流程

### 4.1 进入面板时序
```
1. 并行请求：GET /checkin/today  +  GET /violation/pending-review
2. 若 pending-review 返回非空 → 渲染 ReviewModal（dismissible=false）→ 提交复盘后重新加载
3. 渲染当日表单（record 存在则回填，否则空表单）
4. 若 day_number ∈ {31, 61, 101} 且 sessionStorage 未记录当日已提示 → 弹 StageTransitionDialog
```

### 4.2 安寝判定实时预览（前端镜像后端 calcTaskSleep 逻辑，仅用于预览，最终以后端 submit 结果为准）
```
T = normalizeBedTime(bed_time)
- bed_time 空/异常 → task_sleep=0（未完成）
- phone_in_bed=1 → task_sleep=0 + 卧床私持手机 -15
- T > 1440(00:00) → task_sleep=0 + 熬夜 -10
- 1410 ≤ T ≤ 1440(23:30~00:00) → task_sleep=1（正常）
- T < 1410(早于23:30) → task_sleep=1（完美）
```
> 前端预览仅展示判定结果与预期扣分，不替代后端核算；submit 响应的 `record.task_sleep` 与 `violations` 为最终值。

### 4.3 躯体淬炼模式默认值
- 阶段 `pain`（1-30 天）默认 home；阶段 `repair`/`transform`/`completed` 默认 gym
- 已有当日记录则用 record.training_mode 回填，否则用阶段默认值
- 全程可手动切换（不硬性限制）

### 4.4 提交流程
```
1. 前端校验：勾选 task_training 时 training_mode 与 training 必填（与后端一致）
2. POST /checkin/submit
3. 成功 → SystemDialog 展示【系统提示】修行已记录 + merit_total + MeritBreakdown 流水
4. 失败 → SystemDialog variant=warn 展示 extractError(err)
5. 成功后刷新 Layout 进度（通过 window 触发或自定义事件，简化实现：调用 location.reload 或提升 progress 到 context）
   → 采用：提交成功后 dispatchEvent(new Event('hdf:progress-refresh'))，Layout 监听刷新
```

### 4.5 禁色戒忏悔
```
1. 点击【忏悔·触犯禁色戒】→ SystemDialog 二次确认（variant=warn，dismissible=true）
2. 确认 → POST /violation/lust
3. 成功 → 【系统警示】禁色戒已触发，当日积分清零，强制复盘已开启
4. 防重复触发（后端 400）→ 提示"当日已触发禁色戒忏悔"
5. 触发后立即拉取 pending-review → 弹 ReviewModal
```

---

## 五、UI 布局（与方案 6.3.2 一致）

```
┌─────────────────────────────────────────────┐
│  顶部：Layout 进度条（第 N/100 天）+ 阶段徽章  │  ← Layout 组件
├─────────────────────────────────────────────┤
│  今日修行积分大数字 + 今日违戒标记             │
├─────────────────────────────────────────────┤
│  四项任务勾选卡片（2×2 网格）                  │
│  ┌凡尘课业┐ ┌悟道修习┐                        │
│  └────────┘ └────────┘                        │
│  ┌躯体淬炼┐ ┌财库积蓄┐                        │
│  └────────┘ └────────┘                        │
│  安寝持戒（只读，系统判定）                     │
├─────────────────────────────────────────────┤
│  躯体淬炼表单（勾选 task_training 时展开）     │
│  模式切换 [居家] [健身房]                      │
├─────────────────────────────────────────────┤
│  安寝记录：bed_time 输入 + phone_in_bed 勾选   │
│  + 实时判定预览                               │
├─────────────────────────────────────────────┤
│  当日感悟（textarea）                         │
├─────────────────────────────────────────────┤
│  [提交修行]  [静心指引]  [忏悔·触犯禁色戒]      │
└─────────────────────────────────────────────┘
```

---

## 六、组件设计要点

### 6.1 TaskChecklist
- 4 个勾选卡片，每个含图标 + 名称 + 复选框
- task_training 勾选时展开 TrainingForm
- 第 5 项安寝持戒：只读展示，根据 SleepSection 数据实时显示"圆满/正常/未完成"+ 预期扣分

### 6.2 TrainingForm
- props: `mode`, `onModeChange`, `training`, `onChange`
- home 模式：4 个复选（热身激活/静态死虫/跪姿俯卧撑/凯格尔）+ 备注
- gym 模式：训练计划（文本）+ 训练容量（文本）+ 时长（数字 min）+ 备注

### 6.3 SleepSection
- bed_time：`<input type="time">` 限制 22:00-05:00（其余时段提示异常）
- phone_in_bed：勾选框 + 警示文案
- 判定预览区：调用前端镜像函数 `previewSleep(phone_in_bed, bed_time)` 返回 `{ taskSleep, violations, hint }`

### 6.4 ReviewModal
- 基于 SystemDialog，`dismissible={false}`，无关闭按钮
- textarea 复盘内容，提交 POST /api/violation/:id/review
- 提交成功后 onClose 并重新加载 pending-review

### 6.5 StageTransitionDialog
- 第 31/61/101 天首次进入弹窗
- 文案从 GET /api/config/stage-text 获取对应 stage 的 title/desc
- sessionStorage key: `hdf_stage_notified_${today}` 防当日重复

---

## 七、交叉验证要点（开发前自检）

1. **task_sleep 不可手勾**：TaskChecklist 只渲染 4 项可勾选任务，第 5 项安寝持戒为只读展示 ✓
2. **躯体淬炼必填校验**：前端 TrainingForm 在 task_training=1 且未填 mode/training 时禁用提交按钮 + 后端 400 兜底 ✓
3. **禁色戒触发后 submit 行为**：后端 submit L61 查当日 lust，calcMerit hasLustViolation=true → 清零；前端禁色戒触发后需刷新 today 状态 ✓
4. **强制复盘时序**：pending-review 检测在前，ReviewModal 不可关闭，提交后重新检测 ✓
5. **bed_time 跨午夜归一化**：前端预览函数与后端 normalizeBedTime 逻辑一致（HH∈[22,23] 当晚，HH∈[0,5] +1440）✓
6. **阶段切换提示防重复**：sessionStorage 记录当日已提示，避免刷新重复弹窗 ✓
7. **进度刷新**：提交成功后需刷新 Layout 进度条，采用 CustomEvent 通知 ✓
8. **圆满后延续**：day_number > 100 时 stage=completed，仍允许打卡，面板正常显示 ✓

---

## 八、验证清单
- [x] 进入面板加载当日记录与进度（GET /checkin/today + /violation/pending-review 并行）
- [x] 四项任务可勾选，安寝持戒只读展示判定结果（"待判定/已完成/未完成"徽章 + 提示）
- [x] 勾选躯体淬炼展开表单，模式可切换，默认值随阶段（pain→home，其余→gym）
- [x] bed_time 输入与 phone_in_bed 勾选触发实时判定预览（【系统判定】完美安寝/正常/未完成）
- [x] 提交修行成功弹窗显示积分与流水明细（5×10+20=70 圆满，流水"任务奖励+50/圆满奖励+20"）
- [x] 躯体淬炼勾选未填记录时前端校验提示（trainingValid 禁用 + 【校验】提示）+ 后端 400 兜底
- [x] 禁色戒忏悔二次确认，触发后清零并弹出强制复盘（积分70→0，强制复盘弹窗不可关闭）
- [x] 强制复盘弹窗不可关闭，提交后消失（后端 review success，pending→null，刷新后弹窗消失）
- [x] 静心指引弹窗展示文案（呼吸指引 + 归源守一按钮）
- [x] 第 31/61/101 天进入弹阶段切换提示，当日不重复（sessionStorage 防重复逻辑已实现）
- [x] 已提交记录刷新后积分明细持续展示（修复：loadData 调用 /checkin/:date 获取完整 violations/merit_logs）
- [x] 顶部进度条提交后自动刷新（hdf:progress-refresh 事件，禁色戒触发后亦刷新）

### 附加修复（联调中发现）
1. **Dashboard.loadData 未获取完整明细**：原仅用 /checkin/today 的 record（不含 training/violations/merit_logs），导致刷新后积分明细区显示"无流水记录"、训练记录不回填。已改为存在记录时额外调用 `GET /api/checkin/:date` 获取完整数据。[checkin.ts](file:///d:/dev_code/HundredDaysFoundation/frontend/src/api/checkin.ts#L60-L73) 新增 `detail` 方法，[Dashboard.tsx](file:///d:/dev_code/HundredDaysFoundation/frontend/src/pages/Dashboard.tsx#L88-L118) loadData 调用。
2. **禁色戒触发后顶部进度条未刷新**：onLustConfirm 未 dispatch `hdf:progress-refresh`，导致累积功德显示滞后。已补充事件派发。
