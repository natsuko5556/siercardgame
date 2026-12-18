# 设计说明（demo v0.2.0）

游戏名：「新人なのに、PMを任された」。Reigns 式左右滑卡牌，日语版。
本文件是 claude.ai 项目里 `demo/README.md` 的延续版；以本文件为准。

## 核心循环

- 主人公「新人なのに、なぜかPMを任された」。
- 四数值 顧客／予算／現場／自分，初始 50，任一到 0 或 100 即退任 → 8 种「退任」结局 + 1 种成功结局「検収完了」。
- 每张卡 = 1 周（`meta.daysPerCard`），分数 = 稼働月数。日期从 `meta.startDate`（2026-04-01）开始走。
- 退任 → 辞令 → 後任者接手**同一个案件**：继承阶段进度、flag、已发生的事件（`seen`）；数值重置为 50。
- 検収完了 → 同一个 PM 接下一个案件（成功的奖励就是下一个案件），阶段和事件重置。
- 「歴代PM」sheet：代／氏名／着任日／稼働／検収件数／退任理由。只在当前会话内保留（没有存档，OUT-002）。

## 正式版画面（src/template.html、src/game.css、src/app.js、src/input.js）

另有[独立试玩稿](../preview/README.md)，包含社内报版式、角色表情和待审剧情。

整个画面是一张 Excel 方眼紙：
- 顶部绿色文件栏（`新人なのにPMを任された_v{meta.version}.xlsx`）
- PM 行：认印（姓）、第N代PM・案件N、日期、稼働月数
- 工程条：調整／要件／設計／製造／テスト／本番
- 四个数值格子（水位 = 数值；进红区时边框变红闪烁）+ 下方预告点（拖动时显示，只给幅度不给方向；s <10, l 10–24, xl ≥25）
- 公式栏 = 台词（`fx` 后面是说话人的话）
- 名刺风卡片：所属、标记字（1 个汉字，角色色块）、肩书、姓名；门卡盖绿色阶段名章，红区卡盖红色「至急」章
- 操作：拖动卡片（阈值约卡宽 32%）／ ← → 键按两次／ ◀ ▶ 按钮按两次（第一次预览，第二次决定）
- 结局：辞令（〇〇殿、日付、退任理由的红章、专属台词 note、结局文、稼働月数、歴代最長）
- 无障碍：aria-live 播报、prefers-reduced-motion
- `window.claude.hot` 那段是 claude.ai artifact 的热更新接口；在普通浏览器里不存在，自动走 `start({})`，无影响。

## 案件阶段

| 阶段 key | 名称 | 张数 | 门卡（阶段第一张） | 倍率 |
|---|---|---|---|---|
| seiji | 社内調整 | 3 | —（exclusive：只抽政治卡） | ×1 |
| youken | 要件定義 | 7 | juchu：江口「受注しました！納期は3月末で確定です。要件はこれから」 | ×1 |
| sekkei | 設計 | 8 | sk_gate：大林「要件定義書、承認いただきました！中身はまだ読んでないそうです」 | ×1.1 |
| seizou | 製造 | 9 | sz_gate：堀「設計書と画面がもう合ってないんですけど」 | ×1.25 |
| test | テスト | 8 | evidence：品証「エビデンスは全画面スクショをExcelに」 | ×1.4 |
| release | リリース | 6 | rl_gate：部長「残バグ23件。Goでいいよね？」 | ×1.5 |

- 倍率：该阶段所有卡的数值变化 ×倍率（四舍五入到 5 的倍数）；红区卡不放大。越往后一个判断越重。
- 开局（任命之后）3 张办公室政治，从 6 张里抽：佐伯課長の牽制、同期・真壁「課長が『まだ早い』って」、別PJの神田が堀を狙う、営業部の会議室押さえ、専務の隣の飲み会、前のPMは"飛ばされた"の噂。

## 卡牌数据结构（src/cards.json）

```
meta = { title, version, startDate, daysPerCard, cooldown, danger: {low, high}, phases[] }
meta.phases[] = { key, label, short, cards（阶段长度）, gate?（门卡id）, scale?（倍率）, exclusive?（只抽本阶段卡） }
stats[]       = { key, label }            // customer / budget / team / me
endings       = { "<stat>_low" | "<stat>_high" | "complete": { title, text, success? } }
characters    = { id: { name, title, org, mark（1字）, color } }
card = {
  id, speaker(角色id), text（{prev} = 前任者名，只在 start:"next" 用）,
  start?: "first" | "next" | "project"   // 新游戏 / 後任者接手 / 同一PM的下一个案件
  phases?: [阶段key]           // 只在这些阶段出现；不写 = 日常卡（除 exclusive 阶段外都能出）
  requires?: [flag], excludes?: [flag], weight?: 数字（默认1）, cooldown?: 数字（默认 meta.cooldown）,
  danger?: "customer_low" 等   // 只在该数值进红区时可抽（阈值 meta.danger：≤15 / ≥85）
  once?: true                 // 事件卡：一个案件只出一次（後任者也不会再看到）
  chain?: true                // 不进随机池，只能被门卡或选项的 next 指定
  left/right: {
    label, effects?: {stat: ±5的倍数}, set?: [flag], clear?: [flag],
    next?: [card id, ...]     // 下一张必定从这里面选（满足条件的）
    result?: "…"              // 选完后显示在下一张卡下方的余韵
    note?: "…"                // 这个选项导致结局时，辞令上的专属台词
    gamble?: { chance, win: {effects}, lose: {effects}, winNote, loseNote }
  }
}
```

抽卡（src/engine.js `draw`）：排除 start/chain → 条件过滤（requires/excludes/danger/once/phase）→ 最近 N 张冷却 → 按 weight 加权随机。池子空了会逐步放宽冷却、再放宽阶段。所以**某阶段可抽的卡太少时，就会重复**——这是当前最大的已知问题。

## 跨阶段伏笔（flag）

| flag | 在哪里种下 | 在哪里回收 |
|---|---|---|
| kacho_enemy | 社内調整：对佐伯課長说「部長に直接報告」／打听前PM的事 | 設計・テスト：saeki_review（课长让品証「しっかり」审你） |
| hori_target | 社内調整：对神田说「状況次第」 | 製造・テスト：hori_taken（堀被正式调走） |
| genba_angry | 要件定義：按情シス方针定需求 | テスト・リリース：uat_genba「こんな画面、誰が使うんだ」 |
| test_cut | 要件定義：见积时砍测试工时 | テスト：ts_cut（用例只跑了一半） |
| unread_spec | 設計：心想「有章就行」 | テスト：uat_unread「うちの部長が『聞いてない』って」 |
| debt | 前任代码不修／製造按「做出来的为准」／テスト剩下的上线后再说／判定会议 Go | リリース：incident（本番障害）；komatsu_fixed |
| keibi | 按钮改色当「軽微」处理 | keibi_again（又一个「軽微」） |
| fake_blue | 进度报告报「青」 | sudden_red（突然「真っ赤」） |
| new_member → komatsu / komatsu_prod / komatsu_quit / komatsu_left | 「人を増やそう」 | 小松线 9 张（入场、DELETE 事故、よしなに、会议室 3 选 1、退職代行…） |

## 红区「至急」卡

每个数值的高/低各 1 张（共 8 张），只在该数值 ≤15 或 ≥85 时可抽，weight 8，cooldown 10。通常一边是确定的大幅拉回（代价是别的数值），一边是 50% 的博打。

## 平衡

见 `docs/balance-baseline.md`。用 `node tools/simulate.js` 重跑。

## 已知问题

1. **重复**：后期阶段（特别是リリース：6 张长度只有 6 张无条件可抽，其中工程专用只有 2 张）红区卡和日常卡会反复出现。模拟：认真玩的 bot 在同一案件里约 20% 的抽卡是重复的，单个 PM 最多见到同一张卡 6 次。
2. 跨案件不保留任何东西（第二个案件的政治卡可能和第一个一样）。
3. ~~文件栏的版本号写死~~（2026-12-12 改为读 `meta.version`）
4. 没有公开网址、没有 OGP、没有分享按钮（v1.0 要做）。

## 修正记录

- v0.1.1：rescue 台词歧义修正；小松每局只入场一次 + 小松线 5 张
- v0.1.2：红区「至急」卡 8 张、博打、结局专属台词、特大预告点
- v0.1.3：事件卡一次性；next / chain / result；会议室剧情 3 选 1
- v0.2.0：案件阶段 + 阶段倍率 + 门卡；开局 3 张办公室政治；跨阶段伏笔 8 条；検収完了结局；後任者继承案件；新角色 佐伯課長・同期真壁・別PJの神田
- 2026-12-12：从 claude.ai artifact 迁到 GitHub。单文件拆成 template / engine / cards，重建 build・validate・simulate 脚本（游戏内容与 v0.2.0 完全相同）
- 2026-12-12（迁移后）：文件栏读 `meta.version`；新增 `.github/workflows/pages.yml`（push main → check → 部署 dist/）
