# 空き家マップ（Akiya Map）

大島てるのような地図ベースの空き家投稿・共有システムです。ユーザーが空き家情報を地図上に投稿し、他のユーザーと共有できるWebアプリケーションです。

## 機能

- **インタラクティブな地図表示**: Google Mapsを使用した日本全国の地図表示
- **空き家投稿機能**: ユーザーが空き家情報を住所・説明・カテゴリー・画像付きで投稿
- **画像アップロード**: S3ストレージへの画像保存
- **住所検索**: Geocoding APIを使用した住所から地図への移動
- **マーカー表示**: 物件位置をカテゴリー別に色分けされたマーカーで表示
- **物件詳細表示**: マーカークリックで物件情報をポップアップ表示
- **新着物件リスト**: サイドバーに最新投稿物件を表示
- **ユーザー認証**: Manus OAuth統合によるログイン・ログアウト
- **レスポンシブデザイン**: PC・スマートフォン両対応

## 技術スタック

- **フロントエンド**: React 19 + TypeScript + Tailwind CSS 4
- **バックエンド**: Express.js + tRPC 11
- **データベース**: MySQL（Drizzle ORM）
- **地図**: Google Maps JavaScript API
- **ストレージ**: Amazon S3
- **認証**: Manus OAuth
- **テスト**: Vitest

## セットアップ

### 前提条件

- Node.js 22.13.0以上
- pnpm 10.4.1以上

### インストール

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

開発サーバーは `http://localhost:3000` で起動します。

## 環境変数

以下の環境変数が自動的に注入されます（Manus環境）：

- `DATABASE_URL`: MySQL接続文字列
- `JWT_SECRET`: セッションクッキー署名用シークレット
- `VITE_APP_ID`: Manus OAuth アプリケーションID
- `OAUTH_SERVER_URL`: Manus OAuth バックエンド URL
- `VITE_OAUTH_PORTAL_URL`: Manus ログインポータル URL
- `BUILT_IN_FORGE_API_URL`: Manus 組み込みAPI URL
- `BUILT_IN_FORGE_API_KEY`: Manus 組み込みAPI キー
- `VITE_FRONTEND_FORGE_API_KEY`: フロントエンド用 Forge API キー
- `VITE_FRONTEND_FORGE_API_URL`: フロントエンド用 Forge API URL

## プロジェクト構造

```
akiya_map/
├── client/                    # フロントエンド
│   ├── src/
│   │   ├── pages/            # ページコンポーネント
│   │   ├── components/       # 再利用可能なコンポーネント
│   │   ├── lib/              # ユーティリティ関数
│   │   ├── App.tsx           # メインアプリケーション
│   │   └── index.css         # グローバルスタイル
│   └── public/               # 静的アセット
├── server/                    # バックエンド
│   ├── routers.ts            # tRPC ルーター定義
│   ├── db.ts                 # データベースクエリ
│   └── _core/                # 内部フレームワーク
├── drizzle/                  # データベーススキーマ
│   └── schema.ts             # テーブル定義
├── shared/                   # 共有コード
└── package.json              # プロジェクト設定
```

## 使用方法

### 1. ログイン

ヘッダーの「ログイン」ボタンをクリックしてManus OAuthでログインします。

### 2. 空き家を投稿

1. ヘッダーの「投稿」ボタンをクリック
2. 住所、説明、カテゴリーを入力
3. 画像をアップロード（複数可）
4. 「投稿」ボタンをクリック

### 3. 物件を検索・表示

1. 検索バーに住所を入力して「検索」をクリック
2. 地図が該当地域に移動します
3. マーカーをクリックして物件詳細を表示
4. サイドバーの新着物件リストから物件を選択

## API エンドポイント

すべてのAPIは tRPC を通じて提供されます（`/api/trpc`）。

### 物件関連

- `properties.list`: 全物件を取得
- `properties.getById`: 物件詳細を取得
- `properties.create`: 物件を投稿（認証必須）
- `properties.update`: 物件を更新（投稿者のみ）
- `properties.delete`: 物件を削除（投稿者のみ）

### Geocoding

- `geocoding.geocodeAddress`: 住所から座標を取得

### 認証

- `auth.me`: 現在のユーザー情報を取得
- `auth.logout`: ログアウト

## テスト

```bash
# 全テストを実行
pnpm test

# 特定のテストファイルを実行
pnpm test server/properties.test.ts
```

## ビルド

```bash
# 本番ビルド
pnpm build

# 本番サーバーの起動
pnpm start
```

## デプロイ

このプロジェクトはManus プラットフォームでホストされています。デプロイは Management UI の「Publish」ボタンから行えます。

## 物件カテゴリー

- **空き家（vacant）**: 黄色マーカー - 一般的な空き家
- **廃墟（abandoned）**: 赤色マーカー - 著しく老朽化した建物
- **老朽化（deteriorated）**: オレンジ色マーカー - 老朽化が進んでいる建物
- **その他（other）**: 青色マーカー - その他の物件

## ライセンス

MIT

## 貢献

プルリクエストを歓迎します。大きな変更の場合は、まずissueを開いて変更内容を説明してください。

## サポート

問題が発生した場合は、GitHubの Issues セクションで報告してください。

## 関連リンク

- [大島てる](https://www.oshimaland.co.jp/) - インスピレーション元
- [Google Maps API](https://developers.google.com/maps)
- [Manus Platform](https://manus.im)
