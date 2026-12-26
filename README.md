# hogineko-cafe

ひとりで猫を預かるところから始めて、保護施設をつくり、保護猫カフェを開くまでのゲーム（仮題：保護猫カフェ）の試作。仕様は [GAME_DESIGN.md](GAME_DESIGN.md)。

段階A〜C（規則、通しで遊べる流れ、猫の絵と画面の仕上げ）まで完成している。一般公開の前に、試遊と専門家の確認が要る（[docs/REVIEW.md](docs/REVIEW.md)）。

```sh
npm install
npm run dev      # 遊ぶ
npm test         # 規則と通しプレイのテスト
npm run build    # dist/ に静的サイトを作る
npm run drafts   # 下書きの一覧 docs/DRAFTS.md を作り直す
```

- `src/data`：猫、申込者、心配ごと、金額、日程、台詞
- `src/game`：画面から切り離した規則と進行
- `src/ui`：画面。`view.ts` が「どの場面で、どこに誰がいるか」を決め、`World.tsx` が箱庭を描く。猫は `CatArt.tsx`、人は `Person.tsx`
- `art`：猫、人、家具、家、町の絵を作るプログラム。できた絵は `public/art`。描き直し方は GAME_DESIGN.md の「絵」
- `docs/DRAFTS.md`：仕様書になく、書き足した言葉の一覧
- `docs/REVIEW.md`：試遊で聞くことと、公開前に確認してもらうこと
- `docs/PROPOSALS.md`：仕様に入れていない提案

## 試作：保護施設の一日

`npm run dev` の後、`/cafe.html` を開くと、保護施設の一日を繰り返す小さな試作が動きます。相談のあった猫を迎え、慣れるのを待ち、面会・猫カフェ・譲渡会で家族につなぎます。一日にできることは二つです。春・夏・秋の三つの季節で二十匹を迎え、夏はきょうだい、秋は譲渡した家からの一時預かりが加わります。本編とは記録も入口も別です（`src/loop/`）。文章と数はすべて下書きです。
