# 両声類訓練アプリ

## プロジェクト概要

### 目的
音声初心者でも短期間で理想の声色を習得できるよう、科学的な音声分析とパーソナライズされたトレーニングガイドを提供するWebアプリケーション

### ターゲットユーザー
- 両声類（男女両方の声色を出せるようになりたい方）
- ボイストレーニング初心者
- 自分の声の特性を理解したい方
- 効率的に発声練習をしたい方

### コアバリュー
1. **科学的アプローチ** - ピッチ、フォルマント、スペクトル分析による客観的評価
2. **パーソナライズ** - ユーザーの声帯特性に基づいた実現可能な目標提示
3. **継続性** - 進捗可視化とモチベーション維持機能
4. **アクセシビリティ** - ブラウザだけで動作、専門知識不要

---

## 技術スタック

### フロントエンド
- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS + shadcn/ui
- **PWA**: next-pwa (オフライン対応)

### 音声分析
- **Web Audio API** - ブラウザネイティブの高性能音声処理
- **Meyda.js** - 音声特徴量抽出（MFCC, RMS, Spectral Centroid等）
- **Pitchy** - リアルタイムピッチ検出（McLeod Pitch Method）
- **WebSpeechAnalyzer** - フォルマント分析（F1, F2, F3）

### データ可視化
- **Chart.js** / **Recharts** - グラフ描画
- **Canvas API** - スペクトログラム表示

### バックエンド（Phase 2）
- **Firebase**
  - Authentication（ユーザー認証）
  - Firestore（進捗データ保存）
  - Storage（音声ファイル保存）

### 機械学習（Phase 3）
- **TensorFlow.js** - ブラウザ上での推論
- **Python + FastAPI** - 高度な分析API
- **librosa + scikit-learn** - 音声特徴量抽出・分類

---

## プロジェクト構成

```
/
├── .claude/              # Claude Code設定
│   └── project.md        # このファイル
├── public/              # 静的ファイル
├── src/
│   ├── app/             # Next.js App Router
│   ├── components/      # Reactコンポーネント
│   │   ├── ui/          # shadcn/ui
│   │   ├── analysis/    # 音声分析UI
│   │   └── training/    # トレーニングUI
│   ├── lib/             # ユーティリティ
│   │   ├── audio/       # 音声処理
│   │   ├── analysis/    # 分析ロジック
│   │   └── utils/       # 汎用関数
│   └── types/           # TypeScript型定義
├── docs/                # ドキュメント
│   ├── 開発計画書.md
│   ├── 技術調査報告書.md
│   └── 仕様書.md
├── tests/               # テストコード
├── .gitignore
├── package.json
├── tsconfig.json
└── README.md
```

---

## 開発フェーズ

### Phase 1: MVP（最小実用製品）
- リアルタイムピッチ検出
- 基本的なフォルマント分析
- 声質の可視化
- シンプルな診断結果表示

### Phase 2: データ蓄積・比較
- ユーザー認証
- 録音データ保存
- 進捗トラッキング
- 目標設定機能

### Phase 3: AI強化
- 機械学習モデルによる声質分類
- パーソナライズされたトレーニングプラン自動生成
- 音声合成による目標サンプル提示

---

## 開発原則

### TDD（Test-Driven Development）
- Red-Green-Refactorサイクル遵守
- テストファースト
- コミット前にテスト通過確認

### Git運用
- 小さく頻繁にコミット
- 機能単位でブランチ作成
- コミットメッセージ規約遵守（Conventional Commits）

### コード品質
- TypeScript strict mode
- ESLint + Prettier
- コンポーネント単位でのモジュール化
- デバッグログの戦略的配置

---

## 参考リソース

### 技術ドキュメント
- [Web Audio API - MDN](https://developer.mozilla.org/ja/docs/Web/API/Web_Audio_API)
- [Meyda.js Documentation](https://meyda.js.org/)
- [Pitchy - GitHub](https://github.com/ianprime0509/pitchy)

### 参考アプリ
- **Genderfluent** - ピッチ＋フォルマント可視化の優れたUX
- **Voice Pitch Analyzer** - 進捗管理機能
- **InFormant** - プロレベルのフォルマント分析

### 音声科学
- フォルマント周波数と声質の関係
- ピッチ範囲（男性: 80-200Hz、女性: 150-300Hz）
- 声帯の生理学的限界

---

## 現在の状況

**作成日**: 2025-11-09
**フェーズ**: プロジェクトセットアップ
**次のステップ**: 開発環境構築、MVPの基本設計

---

## 連絡先・メモ

プロジェクト固有のメモや重要な決定事項をここに記録
