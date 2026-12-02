# 架构与设计评审 · 茄塾

> 版本：1.0（2026-12-02）  
> 目标：萌新雪茄赏析 · 带教版；离线优先；手机 + 手表 + 指环/手杖。

## 1. 产品边界

茄塾是**个人成长系统**，不是雪茄电商、不是社交社区、不是品牌目录。

核心循环：

```
打开 → 看今日带教 → 完成一课 / 一次实战 / 复习几张卡
     → 获得经验与六维属性 → 升级得技能点 → 解锁技能
     → 明日任务按弱项与到期卡片生成
```

带教版与普通百科的区别：每条知识都要落到**一个动作、一个检查点、一次记录**。

## 2. 分层与依赖方向

```
data.js      内容（唯一内容源）
mentor.js    带教纯逻辑（计划 / 实战状态机 / 问答 / 复盘）
engine.js    成长纯逻辑（等级 / 经验 / SRS / 任务 / 技能 / 成就 / 笔记）
ui.js        HTML 字符串渲染（不做业务判断）
main.js      组装（真实时钟、存储、路由、计时、传感器、导入导出）
```

依赖单向：`main → ui → engine → mentor → data`。  
`mentor.js` 与 `engine.js` 不碰 DOM、localStorage、`Date.now()`、`Math.random()`；时间与随机数由调用方注入，保证 Node 可直接测试。

### 模块契约

- `mentor.buildPlan(profile)`：返回 12 课的计划对象，不改外部状态。
- `mentor.nextLesson(plan)`：返回第一节未完成课，全部完成返回 `null`。
- `mentor.newSession(now)` / `advance(session, now)` / `capture(session, key, value)`：带教实战状态机。
- `mentor.reply(text)`：意图匹配，返回 `{topic, answer, cite, suggestions}`；未命中返回 `fallback`。
- `engine.*`：所有入口返回 `{ok, reason}` 或带 `xp / levelUps / achievements` 的结果；失败不静默。
- `ui.*`：只接收 `app`（含 game/now/ov/视图状态）并返回字符串；所有交互写 `data-*`。

## 3. 状态模型

```js
{
  version,
  profile: { name, xp, skillPoints, streak, bestStreak, lastActiveDay, onboarded, focus },
  attrs: { origin, craft, tasting, care, ritual, pairing },
  srs: { cardId: { ease, interval, due, reps, lapses, lastGrade, lastReviewed } },
  notes: [{ id, ts, day, cigar, brand, vitola, wrapper, origin, rating,
            strength, body, draw, burn, flavors[], pairing, notes, source }],
  stats: { cardsReviewed, newCards, notes, quizAnswered, quizCorrect,
           currentQuizStreak, bestQuizStreak, perfectDrills,
           lessonsDone, guidedSessions, aromaCounts, xpByDay },
  daily: { day, counters, quests[] },
  skills: [nodeId],
  achievements: { id: ts },
  events: [{ ts, day, kind, xp }],
  mentor: {
    profile: { experience, goal, time, strength },
    plan: { startedDay, lessons: [{ id, week, idx, doneDay, note }] },
    session: { id, startedAt, stageIdx, captures, stageLog } | null,
    asked, lastAskDay, history[]
  }
}
```

### 关键决策

1. **日期只用 `YYYY-MM-DD`**：SRS、连续天数、任务都用日键，避免小时级漂移。
2. **任务由计数器 + 模板派生**：不单独维护进度，读 `daily.counters`，避免双写。
3. **技能效果声明式**：`effect.type` 在引擎里注册（经验倍率、线索数、任务槽、称号），UI 只显示描述。
4. **成就条件通用求值**：新增成就只加数据行，不改判定代码。
5. **导入先验证**：`app` 标记、版本、结构；坏档不覆盖现有存档。
6. **可观测失败**：`{ok, reason}` 由 UI 转成 toast，不把失败伪装成成功。

## 4. 带教 Agent 的设计

这里的「agent」是**可解释的规则式带教代理**，不是联网大模型：

```
用户问题
  → 归一化（去标点/空格）
  → 关键词命中打分（长词权重更高）
  → 命中：答案 + 引用 + 追问建议
  → 未命中：明确说「没对上」，给 5 个常见入口
  → 急症词：跳过知识库，直接就医提示
```

### 4.1 课程计划

`buildPlan(profile)` 把 12 课排成 4 周；`goal` 决定「本周重点」标记：

| goal | 重点属性 |
|------|----------|
| taste | tasting / origin |
| care | care / craft |
| pair | pairing / tasting |
| teach | ritual / tasting |

课程顺序不因目标打乱——先建立好印象，再谈复杂度；目标只影响高亮与后续推荐。

### 4.2 实战状态机

```
prep → cut → light → first → mid → final → finish → review
```

每段有 `script`（师傅说）、`task`（你要做）、`hint`（坑）、`minutes`（建议时长）。  
`first / mid / final` 可采集香气与强度；`review` 进入结构化表单。  
`finishGuided` 先保存笔记，再计算复盘；两者都成功才清空 session，避免丢记录。

### 4.3 复盘与推荐

`debrief(session, note)` 输出：

- `summary`：香气 + 四项结构分；
- `findings`：抽吸过紧/过松、燃烧不稳、强度到顶、缺项等，最多 3 条；
- `refs`：按「香气重叠 × 2 + 强度接近 + 酒体接近」排序，取 2 支参考风格；
- `nextStep`：只改一个变量的下一步。

### 4.4 安全边界

- 任何「胸痛 / 呼吸困难 / 晕厥 / 抽搐 / 持续心悸」直接返回就医提示，不进入知识库。
- 健康类问题明确回答「不健康」，不美化烟草。
- 应用内多处固定免责声明；未成年人不应使用。

## 5. 视觉设计

主题：**私人雪茄标 / 火漆等级印**。不是 SaaS 仪表盘。

| Token | 值 | 用途 |
|-------|----|------|
| 深咖啡 | `#0f0b08` | 背景 |
| 面板 | `#1c1410` | 卡片 |
| 陈纸 | `#f1e5d1` | 师傅台词、提示卡 |
| 墨 | `#241810` | 纸面文字 |
| 金 | `#c9a45e` | 主操作、分隔、等级 |
| 余烬 | `#c96a35` | 进度、重点、当前段 |
| 橄榄 | `#8a9a72` | 完成、正确 |
| 砖红 | `#c25b48` | 错误、危险 |

字体：标题 `Songti SC / STSong / Georgia`；正文 `PingFang SC`。无外部字体、无图片依赖。

记忆点：首屏的**雪茄标 SVG**（双金线 + 圆形「塾」印 + CIGAR MENTOR）与成长页的**火漆等级印**。  
布局：每屏一个主动作；计划/任务/笔记用「行」组织，不做同质卡片瀑布；只使用一种圆角（10–14px）与细边框。

窄屏：`?watch=1` 进入独立表盘视图，只保留等级环、待复习、下一课、盲品入口；280px 下无横向溢出。

## 6. 扩展点

| 要加什么 | 改哪里 | 主循环是否改 |
|----------|--------|--------------|
| 知识卡 | `data.js CARDS` | 否 |
| 盲品题 | `data.js QUIZZES` | 否 |
| 带教课 | `data.js CURRICULUM` | 否（计划自动延长） |
| 问答 | `data.js MENTOR_KB` | 否（自动参与匹配） |
| 技能/成就 | `data.js SKILL_BRANCHES / ACHIEVEMENTS` | 否（条件类型已通用） |
| 参考茄/推荐 | `data.js REFERENCE_CIGARS` | 否 |
| 新输入设备 | `main.js` 注册监听 → `guideNext()` | 否 |
| 新训练类型 | 新 `kind` + 计数器 + UI 视图 | 引擎主循环不改 |

## 7. 风险与对策

| 风险 | 对策 |
|------|------|
| 规则式问答显得“笨” | 明确标注「离线知识库」，未命中不硬答，给入口 |
| 用户抽太快/晕茄 | 实战每段提示节奏；尼古丁不适单列急救卡；急症词守卫 |
| 内容误导 | 用“典型线索”而非绝对规则；风味描述注明个人差异 |
| localStorage 被清 | JSON 导出 + 复制存档；导入前验证 |
| WebView 下载受限 | 复制到剪贴板兜底 |
| 传感器 null 事件 | 所有分量 `typeof === 'number'` 守卫；桌面模拟不误触 |
| 手表信息过载 | 独立表盘视图，只保留 4 个元素 |

## 8. 测试策略

- **内容层**：卡片/题目/技能/成就/课程/问答的完整性、引用有效性、香气词覆盖。
- **纯逻辑**：等级曲线、SRS、任务领取、技能门槛、成就、导入导出、状态修复。
- **带教逻辑**：计划推进、意图匹配、急症守卫、8 段状态机、采集校验、复盘规则。
- **浏览器实测**：建档 → 课程 → 实战 → 复盘 → 复习 → 盲品 → 笔记 → 技能 → 导入导出 → 清空恢复。
- **多端**：390×844、280×653 无横向溢出；断网刷新可开；APK 资产核对。

```bash
npm test          # 31 个用例
npm run build
cd android && JAVA_HOME=... ./gradlew assembleDebug --offline
```

## 9. 工程约定与已知坑

```bash
npm test                                  # 纯逻辑/内容测试
npm run build                             # 生成 www/
npm run serve                             # http://127.0.0.1:4174
cd android && JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home \
  ANDROID_HOME=/opt/homebrew/share/android-commandlinetools \
  ./gradlew assembleDebug --offline
```

- **Service Worker 缓存**：改 `index.html` 或 `js/*` 后必须提升 `sw.js` 的 `CACHE` 版本，否则浏览器仍拿旧文件。
- **Android 资产**：Gradle 直接打包 `android/app/src/main/assets/public/`；重新 `npm run build` 后要把 `www/` 内容同步过去。
- **JDK**：AGP 8.2.1 需要 JDK 17/21；本机默认 `java` 是 21，构建显式设 `JAVA_HOME`。
- **传感器**：桌面浏览器会发全 `null` 的 `devicemotion` / `deviceorientation`，必须先校验三个分量为 number。
- **导入**：必须先 `validateImport`，坏档不得覆盖现有存档。
- **表单按钮**：香气/评分按钮必须是 `type="button"`，否则会提交表单。
- **文档导出**：`scripts/build-docs.py` 用 Chrome 打印 PDF；docx 的表格改为「账本行」，避免不同 Word 渲染器的列宽差异。

