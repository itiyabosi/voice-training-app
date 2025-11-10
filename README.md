# 両声類訓練アプリ

> 科学的アプローチで両声類を習得するWebアプリケーション

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-15-black)](https://nextjs.org/)

---

## 概要

**両声類訓練アプリ**は、音声初心者でも短期間で理想の声色を習得できるよう、リアルタイム音声分析とパーソナライズされたトレーニングガイドを提供するWebアプリケーションです。

### 主な機能

- **リアルタイム音声分析**: ピッチ、フォルマント、スペクトルの可視化
- **声質診断**: 現在の声質を客観的に評価（男性的/女性的/中性的）
- **進捗管理**: 録音データの蓄積と時系列比較
- **トレーニングガイド**: パーソナライズされた練習メニュー提案

---

## デモ

（Phase 1完了後にデモ動画・スクリーンショットを追加）

---

## 技術スタック

### フロントエンド
- **Framework**: [Next.js 15](https://nextjs.org/) (App Router)
- **Language**: [TypeScript 5.x](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS 3.x](https://tailwindcss.com/) + [shadcn/ui](https://ui.shadcn.com/)
- **PWA**: [next-pwa](https://github.com/shadowwalker/next-pwa)

### 音声処理
- **[Web Audio API](https://developer.mozilla.org/ja/docs/Web/API/Web_Audio_API)**: ブラウザネイティブの高性能音声処理
- **[Pitchy](https://github.com/ianprime0509/pitchy)**: リアルタイムピッチ検出（McLeod Pitch Method）
- **[Meyda.js](https://meyda.js.org/)**: 音声特徴量抽出（MFCC, RMS, Spectral Centroid等）
- **WebSpeechAnalyzer**: フォルマント分析（F1, F2, F3）

### バックエンド（Phase 2以降）
- **[Firebase](https://firebase.google.com/)**
  - Authentication（ユーザー認証）
  - Firestore（進捗データ保存）
  - Storage（音声ファイル保存）

### 機械学習（Phase 3以降）
- **[TensorFlow.js](https://www.tensorflow.org/js)**: ブラウザ上での推論
- **Python + [FastAPI](https://fastapi.tiangolo.com/)**: 高度な分析API
- **[librosa](https://librosa.org/)** + **scikit-learn**: 音声特徴量抽出・分類

---

## セットアップ

### 前提条件

- **Node.js**: 20.x以上
- **pnpm**: 9.x以上（推奨）
- **マイク**: 音声入力デバイス必須

### インストール手順

1. **リポジトリをクローン**
```bash
git clone https://github.com/YOUR_USERNAME/voice-training-app.git
cd voice-training-app
```

2. **依存関係をインストール**
```bash
pnpm install
```

3. **環境変数を設定**（Phase 2以降）
```bash
cp .env.example .env.local
# .env.localを編集してFirebaseの設定を追加
```

4. **開発サーバーを起動**
```bash
pnpm dev
```

5. **ブラウザでアクセス**
```
https://localhost:3000
```

> **注意**: マイク機能を使うためにHTTPS必須。`localhost`はHTTPでもgetUserMedia可能。

---

## 使い方

### 基本的な流れ

1. **マイク許可**: ブラウザのマイク許可ダイアログで「許可」をクリック
2. **発声**: 普段の声で「あー」と5秒間発声
3. **診断結果確認**: ピッチ、フォルマント、声質タイプが表示される
4. **トレーニング**: おすすめの練習方法を確認して実践

### リアルタイム分析画面

- **ピッチメーター**: 現在のピッチ（Hz）をリアルタイム表示
- **F1-F2プロット**: IPA母音チャート風の可視化
- **波形・スペクトル**: 音声の視覚的フィードバック

### 診断結果画面

- **声質タイプ**: 男性的/女性的/中性的の分類
- **平均値**: ピッチ、F1, F2の平均
- **おすすめトレーニング**: 3つの具体的な練習方法

---

## 開発

### ディレクトリ構成

```
/
├── .claude/              # Claude Code設定
├── public/              # 静的ファイル
├── src/
│   ├── app/             # Next.js App Router
│   │   ├── page.tsx     # ホーム画面
│   │   ├── analyze/     # リアルタイム分析画面
│   │   └── result/      # 診断結果画面
│   ├── components/      # Reactコンポーネント
│   │   ├── ui/          # shadcn/ui
│   │   ├── analysis/    # 音声分析UI
│   │   └── training/    # トレーニングUI
│   ├── lib/             # ユーティリティ
│   │   ├── audio/       # 音声処理
│   │   │   ├── microphone.ts
│   │   │   ├── pitch.ts
│   │   │   └── formant.ts
│   │   ├── analysis/    # 分析ロジック
│   │   └── utils/       # 汎用関数
│   └── types/           # TypeScript型定義
├── tests/               # テストコード
├── docs/                # ドキュメント
│   ├── 開発計画書.md
│   ├── 技術調査報告書.md
│   └── 仕様書.md
├── .gitignore
├── package.json
├── tsconfig.json
└── README.md
```

### スクリプト

```bash
# 開発サーバー起動
pnpm dev

# 本番ビルド
pnpm build

# 本番サーバー起動
pnpm start

# テスト実行
pnpm test

# テスト（ウォッチモード）
pnpm test:watch

# E2Eテスト
pnpm test:e2e

# リント
pnpm lint

# フォーマット
pnpm format
```

### TDD開発フロー

本プロジェクトはTDD（Test-Driven Development）を採用しています。

```
1. 要求: 仕様を明確化
2. Red: テスト作成（実装コードは書かない）
3. 仕様確認: テストの意図を日本語で説明
4. テスト実行: 失敗確認→コミット
5. Green: 実装（テストは変更しない）
6. Refactor: リファクタリング（テスト維持）
```

詳細は[開発計画書](./開発計画書.md)を参照。

### コミット規約

Conventional Commitsに準拠：

```bash
# 新機能
git commit -m "feat: リアルタイムピッチ検出機能を追加"

# バグ修正
git commit -m "fix: フォルマント計算のバグを修正"

# テスト追加
git commit -m "test: ピッチ検出のユニットテストを追加"

# ドキュメント
git commit -m "docs: READMEにセットアップ手順を追加"

# リファクタリング
git commit -m "refactor: 音声処理ロジックをモジュール化"
```

---

## テスト

### テストカバレッジ目標

- **Phase 1**: 60%以上
- **Phase 2**: 70%以上
- **Phase 3**: 80%以上

### テスト実行

```bash
# すべてのテスト
pnpm test

# 特定のファイル
pnpm test pitch.test.ts

# カバレッジ確認
pnpm test:coverage
```

---

## デプロイ

### Phase 1（静的サイト）

Vercel推奨：

```bash
# Vercel CLIでデプロイ
pnpm vercel
```

### Phase 2以降（Firebase統合）

```bash
# Firebaseプロジェクト初期化
firebase init

# デプロイ
firebase deploy
```

---

## ロードマップ

### Phase 1: MVP（最小実用製品） - 1-2週間
- [x] プロジェクトセットアップ
- [ ] マイク入力実装
- [ ] リアルタイムピッチ検出
- [ ] フォルマント分析
- [ ] 波形・スペクトル可視化
- [ ] 簡易診断機能

### Phase 2: データ蓄積・比較 - 2-3週間
- [ ] Firebase統合
- [ ] ユーザー認証
- [ ] 録音機能
- [ ] 進捗トラッキング
- [ ] データ比較機能

### Phase 3: AI強化 - 4-6週間
- [ ] 機械学習モデル統合
- [ ] 声質自動分類
- [ ] パーソナライズ診断
- [ ] トレーニングプラン自動生成

詳細は[開発計画書](./開発計画書.md)を参照。

---

## トラブルシューティング

### マイクが認識されない

**原因**: ブラウザの許可設定、マイク未接続、他のアプリが使用中

**対処**:
1. ブラウザのマイク許可を確認（設定 > プライバシーとセキュリティ）
2. マイクが物理的に接続されているか確認
3. 他のアプリ（Zoom、Skype等）を終了

### ピッチが検出されない

**原因**: 音量が小さい、ノイズが多い

**対処**:
1. マイクに近づいて大きな声で発声
2. 静かな環境で測定
3. 入力レベルメーターが反応しているか確認

### ビルドエラー

```bash
# node_modulesを削除して再インストール
rm -rf node_modules pnpm-lock.yaml
pnpm install
```

---

## コントリビューション

現在、本プロジェクトは個人開発中です。Phase 1完了後、コントリビューションガイドラインを整備予定。

---

## ライセンス

MIT License

Copyright (c) 2025 [YOUR_NAME]

---

## 参考資料

### ドキュメント
- [技術調査報告書](./技術調査報告書.md)
- [開発計画書](./開発計画書.md)
- [仕様書](./仕様書.md)
- [.claude/project.md](./.claude/project.md)

### 技術リソース
- [Web Audio API - MDN](https://developer.mozilla.org/ja/docs/Web/API/Web_Audio_API)
- [Pitchy - GitHub](https://github.com/ianprime0509/pitchy)
- [Meyda.js Documentation](https://meyda.js.org/)

### 参考アプリ
- [Genderfluent](https://www.genderfluentapp.com/)
- [InFormant](https://in-formant.app/)
- [Voice Pitch Analyzer](https://apps.apple.com/us/app/voice-pitch-analyzer/id1302785788)

---

## 連絡先

質問・フィードバックは[Issues](https://github.com/YOUR_USERNAME/voice-training-app/issues)へ

---

**Last Updated**: 2025-11-09
