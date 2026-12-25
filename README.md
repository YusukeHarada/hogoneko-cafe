# hogineko-cafe

猫を、合う家へ送り出す30日のゲーム（仮題：保護猫カフェ）の試作。仕様は [GAME_DESIGN.md](GAME_DESIGN.md)。

今は**段階B**（仮の見た目で、最初から結びまで遊べる）まで。猫の絵と画面の仕上げは段階Cで行う。

```sh
npm install
npm run dev      # 遊ぶ
npm test         # 規則と通しプレイのテスト
npm run build    # dist/ に静的サイトを作る
npm run drafts   # 下書きの一覧 docs/DRAFTS.md を作り直す
```

- `src/data`：猫、申込者、心配ごと、金額、日程、台詞
- `src/game`：画面から切り離した規則と進行
- `src/ui`：画面
- `docs/DRAFTS.md`：仕様書になく、書き足した言葉の一覧
- `docs/PROPOSALS.md`：仕様に入れていない提案
