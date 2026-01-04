# コントリビューションガイド

空き家マップへの貢献ありがとうございます！このドキュメントでは、プロジェクトへの貢献方法を説明します。

## 開発環境のセットアップ

```bash
# リポジトリのクローン
git clone https://github.com/yourusername/akiya_map.git
cd akiya_map

# 依存関係のインストール
pnpm install

# データベースマイグレーション
pnpm db:push

# 開発サーバーの起動
pnpm dev
```

## コード規約

### TypeScript

- 型安全性を重視し、`any` の使用は避けてください
- コンポーネントと関数には JSDoc コメントを付与してください
- ファイル名はキャメルケース（例：`propertyCard.tsx`）

### React

- 関数型コンポーネントを使用してください
- カスタムフックは `use` プレフィックスを付与してください
- コンポーネントは `client/src/components/` または `client/src/pages/` に配置してください

### スタイリング

- Tailwind CSS を使用してください
- 新しいカスタムスタイルは `client/src/index.css` に追加してください
- shadcn/ui コンポーネントを活用してください

### データベース

- スキーマ変更は `drizzle/schema.ts` で行ってください
- 変更後、`pnpm db:push` を実行してください
- データベースヘルパーは `server/db.ts` に追加してください

### API

- tRPC ルーターは `server/routers.ts` で定義してください
- 認証が必要な操作は `protectedProcedure` を使用してください
- 入力は Zod スキーマで検証してください

## テストの作成

新しい機能を追加する場合は、テストも作成してください。

```bash
# テストの実行
pnpm test

# 特定のテストファイルの実行
pnpm test server/properties.test.ts
```

テストファイルの例：

```typescript
import { describe, it, expect } from "vitest";

describe("feature", () => {
  it("should work correctly", () => {
    expect(true).toBe(true);
  });
});
```

## コミットメッセージ

コミットメッセージは以下の形式に従ってください：

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Type

- `feat`: 新機能
- `fix`: バグ修正
- `docs`: ドキュメント更新
- `style`: コード整形（機能変更なし）
- `refactor`: リファクタリング
- `test`: テスト追加・修正
- `chore`: ビルド設定・依存関係更新

### Example

```
feat(properties): add property filtering by category

- Add category filter to properties list
- Update UI to display filter options
- Add tests for filtering functionality

Closes #123
```

## プルリクエストプロセス

1. フォークしてブランチを作成してください（`git checkout -b feature/amazing-feature`）
2. 変更をコミットしてください（`git commit -m 'feat: add amazing feature'`）
3. ブランチにプッシュしてください（`git push origin feature/amazing-feature`）
4. プルリクエストを作成してください

### PR チェックリスト

- [ ] コードが既存のスタイルに従っている
- [ ] テストを追加・更新した
- [ ] `pnpm test` で全テストが成功している
- [ ] TypeScript エラーがない（`pnpm check`）
- [ ] READMEを更新した（必要に応じて）
- [ ] コミットメッセージが明確である

## 報告

### バグ報告

バグを発見した場合は、以下の情報を含めて Issue を作成してください：

- バグの説明
- 再現手順
- 期待される動作
- 実際の動作
- スクリーンショット（該当する場合）
- 環境情報（OS、ブラウザなど）

### 機能リクエスト

新機能の提案は Issue で行ってください。以下を含めてください：

- 機能の説明
- ユースケース
- 期待される動作
- 参考資料（該当する場合）

## ライセンス

このプロジェクトに貢献することで、あなたの貢献が MIT ライセンスの下でライセンスされることに同意します。

## 質問

質問がある場合は、GitHub Discussions で質問してください。

ご協力ありがとうございます！
