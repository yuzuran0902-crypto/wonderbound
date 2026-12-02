# WONDERBOUND

**まだ名前のない星座** — 2人で約1年間楽しむ、スマートフォン向けファンタジーRPG風Webゲームです。

フェーズ02（共通デザイン・タイトル画面・基本画面）まで完了しています。ログイン、データ保存、各ゲーム機能、具体的なシナリオはまだ実装していません。

## 使用技術

- React / TypeScript / Vite
- CSS
- Vitest / ESLint
- GitHub Actions / GitHub Pages
- Supabase（将来導入予定。現在は未接続）

## ローカルでの起動

Node.js 22以上を推奨します。

```bash
npm install
npm run dev
```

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

## GitHub Pagesへの公開

`.github/workflows/deploy-pages.yml` は、`main` ブランチへのpush時にテストとビルドを行い、`dist/` をGitHub Pagesへデプロイします。リポジトリ名 `wonderbound` のプロジェクトサイトを想定し、Actions上のビルドではベースパスを `/wonderbound/` に設定します。

リポジトリ作成後、GitHubの **Settings > Pages > Build and deployment > Source** で **GitHub Actions** を選択してください。公開範囲と公開実行は、所有者の確認を得てから行います。

想定URL：`https://<GitHubユーザー名>.github.io/wonderbound/`

## ディレクトリ構成

```text
src/
├── components/  共通UIコンポーネント
├── config/      設定値とそのテスト
├── screens/     画面単位のコンポーネント
├── styles/      共通スタイル
└── types/       共通の型定義
public/          公開可能な静的素材
```

ゲームロジック、データアクセス、型定義、シナリオ再生、素材の分類は、それらを実装するフェーズで `src/game`、`src/data`、`src/types`、`src/scenario`、`src/assets` などへ追加します。未実装機能の空ファイルや早すぎる抽象化は置きません。

## 開発上の注意

- 作業前に `SPEC.md` と `PROGRESS.md` を確認してください。
- 指定フェーズ外の機能は実装しません。
- 秘密鍵、個人情報、未解放シナリオをフロントエンドやGitに含めません。
- `VITE_` で始まる値はブラウザへ公開されるため、秘密情報を設定しません。
- 未解放コンテンツは将来Supabase側でRLS等を使って保護します。
- 詳細な開発ルールは `AGENTS.md` を参照してください。
