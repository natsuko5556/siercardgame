# CLAUDE.md — 新人なのに、PMを任された（SIer card game）

Reigns 式左右滑卡牌的 SIer 吐槽游戏，日语版。纯 HTML/JS，构建产物是**一个**自包含的 `dist/index.html`。
当前是 demo v0.2.0（58 张卡），目标是做出 v1.0，公开网址发布到 X / TikTok。

开工前先读：`docs/PROGRESS.md`（进度和待定事项）→ 需要时再读 `docs/design.md`（机制和数据结构）、`docs/card-guide.md`（写卡惯例）、`docs/requirements.md`（要件定義）、`docs/balance-baseline.md`（平衡基准）。

## 命令（Node 22，零依赖，不需要 npm install）

```bash
npm run build      # = node tools/build.js       src/* → dist/index.html
npm run validate   # = node tools/validate.js    卡牌数据完整性（error 时 exit 1）
npm run sim        # = node tools/simulate.js    平衡模拟（--n 5000 --seed 1 --strategy careful）
npm run fmt        # = node tools/format-cards.js 把 cards.json 排成「一行一张卡」
npm run check      # validate + fmt --check + build
```

本地试玩：直接用浏览器打开 `dist/index.html`（file:// 就能跑）。手机实机测试用 `npx serve dist` 之类在局域网开。

## 仓库结构

```
src/template.html   画面：HTML + CSS + UI 脚本（含 __CARDS_JSON__ / __ENGINE_JS__ 两个占位符）
src/engine.js       纯游戏逻辑 createEngine(data, rng)，浏览器和 Node 共用，不碰 DOM
src/cards.json      全部内容：meta / stats / endings / characters / cards
tools/              build / validate / simulate / format-cards
dist/index.html     构建产物（提交进仓库；改了 src 就要重新 build）
docs/               进度、设计、要件、写卡指南、平衡基准
```

## 规则

1. **内容只改 `src/cards.json`**。加卡、改台词、调数值都不碰代码。只有新机制才改 `src/engine.js`，而且要保持它是纯函数式逻辑（无 DOM、随机数只用传进来的 `rng`），这样模拟器能直接跑。
2. 改了 `engine.js` 的行为，就同步更新 `docs/design.md`，并重跑 `npm run sim` 把新结果和 `docs/balance-baseline.md` 对比。
3. 运行时零依赖、单文件输出（字体来自 Google Fonts 除外）。不要引入框架、打包器、npm 依赖。build 只做拼接。
4. `cards.json` 保持「一行一张卡」格式（`npm run fmt`），diff 才好审。
5. 游戏里的公司、客户、人物全部虚构（ニホンSI、みらい物産……）。**不要放进作者本职工作里的任何真实客户、案件、系统、公司或同事**，能被认出来的细节也不行。
6. v1.0 范围冻结：只做下面 backlog 里的事。想到别的点子，记到 `docs/PROGRESS.md` 的「以后」里，不要顺手做。
7. 游戏文本是日语；文档和与作者的对话用中文（术语可以保留日语/英语原文）。

## 写卡流程（作者要亲自审梗）

1. 先按 `docs/card-guide.md` 写草稿，放到 `docs/card-drafts/YYYY-MM-DD-<主题>.md`，用表格列出：id／说话人／台词／左选项与数值／右选项与数值／flag／为什么好笑。
2. **等作者逐张标 OK / NG / 改 之后**，才把 OK 的写进 `src/cards.json`。不要未经审核批量合入。
3. 合入后：`npm run fmt && npm run validate && npm run sim && npm run build`，在回复里报告模拟结果相对基准的变化。

## v1.0 backlog（验收条件）

> 这是 12/4 在聊天里提出的方案，作者还没最终确认节奏。动手做 T1 之前先和作者确认一下范围和时间。

- **T1 公开部署**：GitHub Actions 工作流，push 到 main → `node tools/build.js` → 部署 `dist/` 到 GitHub Pages。
  - 作者需要自己做：仓库设为 public（GitHub Free 的 Pages 只能用于公开仓库）；Settings → Pages → Source 选 GitHub Actions。要提醒作者，不要假设已做。
  - 验收：手机浏览器打开公开 URL 能完整玩一局；URL 写进 README。
- **T2 OGP / Twitter Card**：`og:title` `og:description` `og:image`（1200×630 PNG，绝对 URL）`og:url` `twitter:card=summary_large_image`；分享图放 `dist/` 里随部署一起发布（源文件/生成脚本放 `assets/` 或 `tools/`）。
  - 验收：在 X 的发帖框贴 URL 时显示大图卡片。
- **T3 辞令シェア按钮**：辞令画面加「Xでシェア」，打开 `https://x.com/intent/tweet?text=...&url=...`（新标签页；intent 不能在 iframe 里打开）。
  - 文案例：「第3代PM 鈴木、稼働4ヶ月で退任。退任理由：過労ダウン」+ 一句结局文 + 话题标签。検収完了时用成功版文案。
  - 文本 + URL 合计不超过 X 的 280 加权字数（日文每字算 2，URL 固定算 23）。
  - 可选：辞令存成 PNG（canvas 绘制；手机上有 Web Share API 就用它分享图片）。
  - 验收：退任和検収两种结局都能分享；文案里的数字和游戏里一致。
- **T4 补约 20 张卡**：以製造／テスト／リリース 的工程专用事件卡为主（リリース 现在只有 2 张专用卡），加几张日常卡和新的伏笔回收。按上面的写卡流程走。
- **T5 平衡回归**：满足 `docs/balance-baseline.md` 的目标列（最重要：careful 的重复表示率明显下降、同一 PM 看到同一张卡 ≤3 次；一直左/右滑单独検収仍是 0%；8 种结局都还能出现）。
- **T6 小修**：顶部文件栏 `_v0.1.xlsx` 改成读 `meta.version`；版本号升到 1.0.0；README 写游玩链接和玩法一句话；iOS Safari / Android Chrome 实机过一遍（安全区、100dvh、拖动手感）。

## スコープ外（v1.0 不做）

中文版・英文版、DLC 主人公、音效、正式美术、存档、跨局 flag、App Store、账号/排行榜/统计埋点。

## 和作者协作

- 作者是在职的 SE，业余时间做，个人项目时间大约每周 5–7 小时。任务切小，一次会话能结束一个。
- 回复用中文。讨论就是讨论：给判断和理由，但不要用命令口吻收尾、不要给作者派「下一步你该做什么」。
- 说事实之前先核实（读代码、跑脚本、查官方文档），不确定就说不确定。对网上或其他 AI 的说法保持怀疑。
- 作者偏好看到「为什么」：改动后简短说明改了什么、为什么、模拟数字怎么变了。

## 完成一个任务之前

- [ ] `npm run check` 通过（validate 0 error、cards.json 格式正确、build 成功）
- [ ] 改了卡或引擎 → 跑过 `npm run sim`，结果写进回复（必要时更新 `docs/balance-baseline.md`）
- [ ] 改了画面 → 在浏览器里实际打开 `dist/index.html` 玩到一次结局，看过手机竖屏尺寸
- [ ] `docs/PROGRESS.md` 的勾选和时间线更新了
- [ ] commit 信息写清楚做了什么；push 之前问作者
