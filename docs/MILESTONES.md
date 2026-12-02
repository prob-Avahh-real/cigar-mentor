# 里程碑与验收记录 · 茄塾

> 规则：每个里程碑的 Done 必须可机器或清单判定；未过验收不开下一阶段。  
> 日期：2026-12-02

## M0 · 设计与内容定稿（完成）

- [x] 产品边界：个人带教系统，不是电商/社区/百科
- [x] 数据表：54 卡、18 题、18 技能节点、18 成就、12 课、8 段实战、33 条问答、8 支参考
- [x] 状态模型与迁移策略（`normalizeState`）
- [x] 纯逻辑契约：`mentor.js` / `engine.js` 注入 `now`，无 DOM/存储/Date.now
- [x] 视觉 tokens 与记忆点（雪茄标 + 火漆等级印）
- [x] 免责声明与安全边界（急症守卫、健康问答）

## M1 · 手机端闭环（完成）

验收标准与结果：

- [x] `npm test` 全绿 → **31 / 31**
- [x] `npm run build` 产出 `www/` → **10 个文件**，入口自检通过
- [x] 浏览器完成：建档 → 课程 → 实战 → 复盘 → 复习 → 盲品 → 笔记 → 技能 → 导入导出
- [x] 刷新后存档保留 → localStorage 读写实测
- [x] 三视口无横向溢出 → 390×844、280×653 实测 `scrollWidth == innerWidth`
- [x] 失败路径可观测 → 未完成不可领任务、重复完成课程返回 `already_done`、导入坏档不覆盖

## M2 · 手表 / PWA（完成）

- [x] `?watch=1` 独立表盘：等级环、待复习、连续天数、下一课、盲品入口
- [x] 指环/手杖适配：`deviceorientation` 右倾 → 下一段；`devicemotion` 三峰 → 下一段
- [x] 传感器全 `null` 守卫：非 number 直接 return，不误触
- [x] PWA manifest + 192/512 图标
- [x] Service Worker 缓存全部静态资源；**断网刷新仍可打开且存档在**
- [x] iOS 传感器权限请求已调用（真机未验证，如实标注）

## M3 · Android 与交付（完成）

- [x] `capacitor.config.json`：webDir=www，appId=`com.avahh.cigarmanor`
- [x] `./gradlew assembleDebug --offline` 成功
- [x] APK：`android/app/build/outputs/apk/debug/app-debug.apk`，3.9 MB
- [x] APK 资产核对：`assets/public/index.html`、`js/data.js`、`js/main.js` 均在包内
- [x] `aapt dump badging`：package=`com.avahh.cigarmanor`，label=`茄塾`
- [x] README / ARCHITECTURE / DELIVERY 三份文档（md + docx + pdf）
- [x] 工程 git 仓库干净；父仓库 `.gitignore` 与 topic-map 登记

## 实测记录

| 时间 | 项目 | 命令/操作 | 结果 |
|------|------|-----------|------|
| 11:52 | 单元/内容测试 | `npm test` | 31 pass / 0 fail |
| 11:53 | 构建 | `npm run build` | 10 files ready |
| 11:55 | 浏览器建档 | 输入姓名 + 选目标 → 开学 | 12 课计划生成，Lv1，20 XP |
| 11:55 | 完成课程 | 第 1 课 → 完成 | +12 XP，计划 1/12 |
| 11:56 | 带教实战 | 8 段推进 + 表单 | 笔记 1 篇，guidedSessions=1，+66 XP |
| 11:57 | 问师傅 | 「湿度多少」/「胸痛呼吸困难」 | 命中温湿度；急症直接就医提示 |
| 11:57 | 复习/盲品 | 一轮复习 + 4 题 | SRS due 次日；盲品 1/4，解释正常 |
| 11:58 | 任务领取 | 复习 8 张 → 领取 | +15 XP，状态「已领」 |
| 11:58 | 技能树 | 解锁 tasting-1 | 技能点 -1，技能写入存档 |
| 11:59 | 导入/导出/清空 | 坏 JSON / 有效 JSON / reset | 坏档拒绝；有效导入；清空回到建档 |
| 12:00 | 离线 | SW 激活后断网刷新 | 页面与存档正常 |
| 12:01 | APK | `assembleDebug --offline` | BUILD SUCCESSFUL，3.9 MB |

## 未完成 / 明确不做

- iOS 未出包（本机无签名环境；Capacitor iOS 工程未生成）。
- 真实指环/手杖硬件未验证，只做浏览器传感器与模拟。
- 不带在线 LLM；问答是离线知识库，不追求开放域对话。
- 不做账号、云同步、社交、电商。
