# 交付说明 · 茄塾

## 一句话

「茄塾」是一个给雪茄萌新的离线带教系统：12 节课、8 段实战、54 张知识卡、18 道盲品题、33 条问答，手机 APK / PWA / 手表都能用。

---

## 1. 交付物

| 类型 | 路径 |
|------|------|
| 源码 | `/Users/skat/Projects/active/living/cigar-mentor/` |
| 网页构建 | `www/`（10 个文件） |
| Android APK | `android/app/build/outputs/apk/debug/app-debug.apk` |
| 文档 | `README.md`、`docs/ARCHITECTURE.md`、`docs/MILESTONES.md`、本文件 |
| 截图 | `docs/screenshots/`（建档、今日、计划、实战、成长、训练、手表、复盘） |

---

## 2. 运行

### 2.1 手机安装（Android）

```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

或把 APK 传到手机点击安装（需允许「安装未知来源应用」）。

- 包名：`com.avahh.cigarmanor`
- 应用名：茄塾
- 版本：1.0（versionCode 1）
- 大小：约 3.9 MB

### 2.2 浏览器 / PWA

```bash
cd /Users/skat/Projects/active/living/cigar-mentor
npm run build
npm run serve
# 打开 http://127.0.0.1:4174
```

- 手机与电脑同一局域网时，把 `127.0.0.1` 换成电脑 IP 即可。
- 支持「添加到主屏幕」；Service Worker 缓存后可离线打开。
- 手表模式：`http://127.0.0.1:4174/?watch=1`。

### 2.3 开发验证

```bash
npm test          # 31/31
npm run build
cd android
JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home \
ANDROID_HOME=/opt/homebrew/share/android-commandlinetools \
./gradlew assembleDebug --offline
```

---

## 3. 第一次使用（3 分钟）

1. **建档**：填称呼，选重点、经验、目标、时间、强度。
   - 系统立即生成 4 周 / 12 节课，并给出本周重点。
2. **今日带教**：点「开始这一课」，按步骤做，最后写一句笔记并完成。
3. **带教实战**：带教 → 实战 → 开始。
   - 8 段：准备 → 剪切/冷抽 → 点燃 → 第一段 → 中段 → 后段 → 收尾 → 复盘。
   - 中途可退出，状态保留；回来继续。
   - 结束后自动保存品鉴笔记，并给出 2 条「下一支可以试」。
4. **问师傅**：带教 → 问师傅。
   - 适合问：第一支怎么选、湿度、霉/虫、剪/点/补火、发苦、配饮。
   - 回答带引用；没命中会直接说「没对上」。
5. **训练**：复习知识卡、做盲品、查图鉴。
6. **成长**：看六维属性、解锁技能、领成就；在「数据与边界」导出/导入存档。

---

## 4. 验收证据

| 项目 | 证据 |
|------|------|
| 自动测试 | `npm test` → 31 pass / 0 fail |
| 构建 | `www/` 10 个文件自检通过 |
| 浏览器闭环 | 建档 → 课程 → 8 段实战 → 复盘 → 复习 → 盲品 → 笔记 → 技能 → 导入导出 |
| 视口 | 390×844、280×653 无横向溢出 |
| 离线 | 断网刷新仍可打开，存档保留 |
| APK | `aapt dump badging`：`com.avahh.cigarmanor`，label 茄塾 |
| APK 资产 | `unzip -l` 含 `assets/public/index.html`、`js/data.js`、`js/main.js` |

详细记录见 `docs/MILESTONES.md`。

---

## 5. 内容与边界

### 已实现

- 54 张知识卡：产地、工艺、品鉴、养护、礼法、配饮
- 18 道盲品题：线索推理，选项随机、答案打乱
- 12 节带教课：每课步骤、练习、检查点
- 8 段带教实战：师傅台词、任务、坑、计时
- 33 条问答：带引用与追问建议
- 18 个技能节点、18 个成就、每日任务、SRS
- 结构化品鉴笔记：强度/酒体/抽吸/燃烧/评分/香气/配饮
- 导入导出、复制存档、清空恢复
- 手表窄屏模式、指环/手杖传感器适配

### 明确未做

- iOS 出包（本机无签名流程；Capacitor iOS 工程未生成）
- 在线大模型问答（当前离线知识库；不装懂）
- 账号、云同步、社交、电商
- 真实指环/手杖硬件验证（只做浏览器传感器与模拟）

### 使用限制

- 数据只存本机 localStorage；换机前请导出 JSON。
- Android WebView 内下载可能受限；提供「复制存档」兜底。
- 雪茄风味与品牌描述是教学用典型线索，不构成官方结论。
- 问答不是医疗建议；出现胸痛、呼吸困难、晕厥请立即就医。

---

## 6. 免责声明

仅限成年人使用。任何烟草制品都有健康风险；本应用用于文化与品鉴教学，不鼓励开始使用，不构成医疗建议。孕妇、有基础疾病者应避免使用烟草。

---

## 7. 维护与扩展

| 想加什么 | 改哪里 |
|----------|--------|
| 知识卡 | `js/data.js` → `CARDS` |
| 盲品题 | `js/data.js` → `QUIZZES` |
| 带教课 | `js/data.js` → `CURRICULUM`（计划自动延长） |
| 问答 | `js/data.js` → `MENTOR_KB` |
| 技能/成就 | `js/data.js` → `SKILL_BRANCHES` / `ACHIEVEMENTS` |
| 参考茄/推荐 | `js/data.js` → `REFERENCE_CIGARS` |
| 新输入设备 | `js/main.js` 注册监听 → `guideNext()` |

每次改内容后运行：

```bash
npm test && npm run build
```

Android 重新打包前把 `www/` 复制到 `android/app/src/main/assets/public/`，再执行 `assembleDebug`。
