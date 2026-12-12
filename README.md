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
