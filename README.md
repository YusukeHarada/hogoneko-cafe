# hogineko-cafe

ひとりで猫を預かるところから始めて、保護施設をつくり、保護猫カフェを開くまでのゲーム（仮題：保護猫カフェ）の試作。第1章は30日、第2章と第3章は、施設の一日を繰り返して春・夏・秋を過ごす。結びの後も、四年分の季節を続けられる。仕様は [GAME_DESIGN.md](GAME_DESIGN.md)。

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
- `src/loop`：第2章と第3章「施設の一日」。`engine.ts` が決まり、`data.ts` と `more.ts` が猫と家と言葉、`staff.ts` が手伝う人と任せられる仕事、増やせる建物、`civic.ts` が町への活動と駅前の部屋の言葉、`visit.ts` がトライアル先を訪ねる時の言葉、`parts.ts` と `pool.ts` が秋の後に来る猫と人の部品と組み立て、`LoopApp.tsx` と `LoopWorld.tsx` が画面
- `src/ui`：画面。`view.ts` が「どの場面で、どこに誰がいるか」を決め、`World.tsx` が箱庭を描く。猫は `CatArt.tsx`、人は `Person.tsx`
- `art`：猫、人、家具、家、町の絵を作るプログラム。できた絵は `public/art`。描き直し方は GAME_DESIGN.md の「絵」
- `docs/DRAFTS.md`：仕様書になく、書き足した言葉の一覧
- `docs/REVIEW.md`：試遊で聞くことと、公開前に確認してもらうこと
- `docs/PROPOSALS.md`：仕様に入れていない提案
