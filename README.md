# NyaFeed 🐾

猫の写真だけが流れる匿名掲示板です。登録・フォロー・DMなしで、猫を眺めてリアクションしたり、自分の猫を匿名で投稿したりできます。ただ猫を眺めるための癒し空間です。

- 本番サイト: https://nyafeed.app
- バージョン: v1.0.1

## 主な機能

- **匿名投稿** — 登録不要で、猫の写真とコメント（任意）を投稿できます
- **AI猫判定** — 投稿時にAIが猫の写真かどうかを判定し、猫以外の画像は投稿できません
- **リアクション** — 「かわいい！」「吸いたい」「癒される〜」などのリアクションで楽しめます
- **ランキング / 今日の猫** — リアクション数順のランキングと、日替わりの「今日の猫」タブがあります
- **個別投稿ページとXシェア** — 投稿ごとに `/p/:id` のページがあり、猫写真のOGPカード付きでXにシェアできます（`#NyaFeed` 自動付与）
- **Xアカウント任意表示** — 投稿時にXアカウントを任意で表示できます（匿名のままの投稿も可能です）
- **PWA対応** — ホーム画面に追加してアプリのように使えます

## 技術構成

このリポジトリはフロントエンドです。

| 役割 | 技術 |
| --- | --- |
| フロントエンド | Expo / React Native Web |
| ホスティング | Cloudflare Pages（Pages Functionsで個別投稿ページ・sitemap・メタ注入） |
| API | 別リポジトリ（Hono / Cloudflare Workers） |
| データベース | Cloudflare D1 |
| 画像ストレージ | Cloudflare R2 |
| 猫判定 | Google Vision API |
| メール送信 | Resend |

構成図・デプロイ手順・DBマイグレーション手順などの詳細は [docs/architecture.html](docs/architecture.html) にまとめています（ブラウザで開いて読めます）。

## ローカル開発

前提: Node.js がインストールされていること。

```bash
npm install
npm run web
```

その他のスクリプト:

```bash
npm start          # Expo開発サーバー起動
npm run android    # Android向けに起動
npm run ios        # iOS向けに起動
npm run build:web  # Web向けにエクスポート（dist/ に出力）
```

### 環境変数

`.env.example` を参考に `.env` を作成してください。

| 変数 | 説明 |
| --- | --- |
| `EXPO_PUBLIC_API_BASE_URL` | APIのベースURL。ローカル開発ではAPIサーバーのURLを指定します |

`EXPO_PUBLIC_` で始まる変数はビルド時に埋め込まれるため、変更した場合は再ビルド（本番では再デプロイ）が必要です。

## ブランチ運用とデプロイ

- 開発は `dev` ブランチを軸に行い、作業ブランチ → PR → `dev` へマージします
- リリース時は `dev` → `master` のリリースPRを作成してマージします
- `master` へのマージで Cloudflare Pages の本番（https://nyafeed.app）にデプロイされ、`dev` はプレビュー環境に反映されます

## リリース履歴

[GitHub Releases](https://github.com/tinaRepo/nyafeed/releases) を参照してください。
