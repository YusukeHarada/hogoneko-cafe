# 公開の手順

題名は「保護猫カフェ」。このリポジトリを公開し、ゲームは GitHub Pages（https://yusukeharada.github.io/hogoneko-cafe/）に置く。

## はじめの一度だけ

1. 公開の準備を `main` にマージする
2. Settings → General → Danger Zone で、リポジトリを Public にする
3. Settings → Pages → Build and deployment の Source で「GitHub Actions」を選ぶ
4. Actions の「GitHub Pages に置く」を開き、Run workflow で動かす

その後は、`main` に入るたびに、テストを通ってから新しくなる（`.github/workflows/pages.yml`）。非公開の間は動かない。

## 公開すると見えるもの

- コード、絵、文書、すべてのブランチとプルリクエスト
- コミットの記録にある、書いた人の名前とメールアドレス

## 使ってよい範囲

`LICENSE` は置いていない。ほかの人が絵やコードを使う許可は出ていない。

## 公開した後に確かめること

- スマホの実機で開き、最初の面談まで遊ぶ
- リンクを共有した時に、絵（`public/og.jpg`）が出る
- [REVIEW.md](REVIEW.md) の試遊と、獣医師、保護活動をしている人の確認。済むまで、README と「このゲームについて」の断り書きを残す

## 場所を変える時

`index.html` の `og:url` と `og:image`、`README.md` の「ブラウザで遊ぶ」を書き直す。
