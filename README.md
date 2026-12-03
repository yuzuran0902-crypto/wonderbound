# WONDERBOUND

**まだ名前のない星座** — 2人で約1年間楽しむ、スマートフォン向けファンタジーRPG風Webゲームです。

フェーズ03（ログイン・2人のデータ共有）の実装は完了し、2人目の端末からの参加確認を残しています。クエストなどの各ゲーム機能と具体的なシナリオはまだ実装していません。

## 使用技術

- React / TypeScript / Vite
- CSS
- Vitest / ESLint
- GitHub Actions / GitHub Pages
- Supabase Auth / Postgres / Realtime / RLS

## ローカルでの起動

Node.js 22以上を推奨します。

```bash
npm install
cp .env.example .env.local
npm run dev
```

`.env.local` にSupabaseのProject URLとPublishable keyを設定します。Publishable keyはブラウザ公開用ですが、`service_role` keyやデータベースパスワードは絶対に設定しないでください。

ターミナルに表示されるローカルURLをブラウザで開いてください。

## 品質確認とビルド

```bash
npm run lint
npm test
npm run typecheck
npm run build
npm run preview
```

本番用ファイルは `dist/` に生成されます。

## Supabase

- 認証：メールのマジックリンク
- 共有：6文字の招待コードで2人用ルームへ参加
- 認可：ルームメンバーだけが共有データを読めるRLS
- スキーマ：`supabase/migrations/` に保存

GitHub Actionsには `VITE_SUPABASE_URL` と `VITE_SUPABASE_PUBLISHABLE_KEY` をRepository secretsとして設定します。サービスロールキーやデータベースパスワードはGitHubへ登録しません。

## GitHub Pagesへの公開

`.github/workflows/deploy-pages.yml` は、`main` ブランチへのpush時にテストとビルドを行い、`dist/` をGitHub Pagesへデプロイします。リポジトリ名 `wonderbound` のプロジェクトサイトを想定し、Actions上のビルドではベースパスを `/wonderbound/` に設定します。

リポジトリ作成後、GitHubの **Settings > Pages > Build and deployment > Source** で **GitHub Actions** を選択してください。公開範囲と公開実行は、所有者の確認を得てから行います。

想定URL：`https://<GitHubユーザー名>.github.io/wonderbound/`

## ディレクトリ構成

```text
src/
├── components/  共通UIコンポーネント
├── config/      設定値とそのテスト
├── auth/        認証状態と共有ルーム接続
├── data/        Supabaseクライアントとデータアクセス
├── screens/     画面単位のコンポーネント
├── styles/      共通スタイル
└── types/       共通の型定義
public/          公開可能な静的素材
```

ゲームロジック、シナリオ再生、素材の分類は、それらを実装するフェーズで `src/game`、`src/scenario`、`src/assets` などへ追加します。未実装機能の空ファイルや早すぎる抽象化は置きません。

## 開発上の注意

- 作業前に `SPEC.md` と `PROGRESS.md` を確認してください。
- 指定フェーズ外の機能は実装しません。
- 秘密鍵、個人情報、未解放シナリオをフロントエンドやGitに含めません。
- `VITE_` で始まる値はブラウザへ公開されるため、秘密情報を設定しません。
- 未解放コンテンツは将来Supabase側でRLS等を使って保護します。
- 詳細な開発ルールは `AGENTS.md` を参照してください。
