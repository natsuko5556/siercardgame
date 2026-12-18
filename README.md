# 新人なのに、PMを任された

SIer あるあるを左右スワイプで裁く、Reigns 風カードゲーム（日本語）。
4月1日付で、なぜか新人のあなたが PM に任命された。顧客・予算・現場・自分、どれか一つでも 0 か 100 になったら退任。後任者は同じ案件を引き継ぐ。

- 遊び方：カードを左右にスワイプして決断する（スマホ対応、PC は ← → キー / ◀ ▶ ボタンでも操作可）。ローカルなら `dist/index.html` をブラウザで開くだけ
- 遊ぶ：https://natsuko5556.github.io/siercardgame/
- 状態：demo v0.2.0（カード 58 枚、6 工程、結局 9 種）

---

开发者向（中文）：

- 进度和待定事项：[`docs/PROGRESS.md`](docs/PROGRESS.md)
- 机制与数据结构：[`docs/design.md`](docs/design.md)
- 写卡指南：[`docs/card-guide.md`](docs/card-guide.md)
- 要件定義：[`docs/requirements.md`](docs/requirements.md)
- 平衡基准：[`docs/balance-baseline.md`](docs/balance-baseline.md)
- 给 Claude Code 的说明：[`CLAUDE.md`](CLAUDE.md)

```bash
npm run build      # src/ → dist/index.html
npm run validate   # 检查卡牌数据
npm run sim        # 平衡模拟
```

登場する企業・人物はすべて架空です。

### v0.3.0 独立试玩稿

- [试玩版](preview/index.html) 内嵌 16 人各两种表情，打开后左右滑动或同一选项按两次。音效默认关闭。
- [审卡室](preview/review.html) 可按角色、阶段和判定筛选 60 张新增卡与 15 张改写卡。请在浏览器中打开下载的 HTML。判定保存在当前浏览器，换设备或移动文件前请导出 JSON。
- 这两个页面都在 GitHub Pages 的发布目录之外。审卡结果由作者确认后再合入正式牌库。详见[试玩版说明](preview/README.md)。

```bash
npm run preview                     # 校验、生成试玩与审卡页、跑剧情测试
npm run sim -- --preview --seed 1   # 独立试玩稿的平衡模拟
```
