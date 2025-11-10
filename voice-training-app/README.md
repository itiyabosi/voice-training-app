# 両声類訓練アプリ

リアルタイム音声分析による両声類トレーニングアプリケーション

## 機能

### Phase 1（現在のバージョン）
- **Safari対応マイク入力**: AudioContext.resume()を使用したiOS/Safari対応
- **リアルタイムピッチ検出**: Pitchfinder (YIN)による高精度ピッチ検出
- **フォルマント分析**: formantanalyzer.jsによるF1/F2/F3フォルマント抽出
- **スペクトログラム可視化**: audioMotion-analyzerによる美麗なリアルタイム可視化
- **声質判定ガイド**: 男性的/女性的な声の目安を表示

## 技術スタック

### フロントエンド
- **Next.js 15**: React 19ベースのフレームワーク
- **TypeScript**: 型安全な開発
- **Tailwind CSS**: ユーティリティファーストCSS

### 音声処理
- **Pitchfinder**: YINアルゴリズムによるピッチ検出（エラー率0.78%）
- **formantanalyzer**: LPCベースのフォルマント分析
- **audiomotion-analyzer**: WebGL対応スペクトログラム可視化
- **Tone.js**: 音声処理ユーティリティ

### パッケージマネージャ
- **pnpm**: 高速で効率的なパッケージ管理

## セットアップ

### 前提条件
- Node.js 20以上
- pnpm（`npm install -g pnpm`でインストール）

### インストール

```bash
# 依存関係のインストール
pnpm install

# 開発サーバーの起動
pnpm dev

# プロダクションビルド
pnpm build

# プロダクションサーバーの起動
pnpm start
```

### 開発サーバー
開発サーバーは http://localhost:3000 で起動します。

## 使用方法

1. **マイク開始ボタンをクリック**
   - ブラウザがマイクへのアクセス許可を求めます
   - Safari/iOSの場合、AudioContextが自動的に再開されます

2. **声を出す**
   - リアルタイムでピッチ（Hz）と音名が表示されます
   - F1/F2フォルマントが分析されます
   - スペクトログラムで周波数成分が可視化されます

3. **声質判定の目安を参考にする**
   - 男性的な声: F1 約500Hz、F2 約1500Hz
   - 女性的な声: F1 約700Hz、F2 約2000Hz以上
   - ピッチ: 女性的な声は一般的に180-250Hz程度

## Safari/iOS対応

このアプリはSafari/iOSでの動作を重視して設計されています：

### 実装済み対応
- **AudioContext.resume()**: ユーザーアクション後に自動再開
- **48kHzサンプルレート**: Safari推奨の設定
- **iOS消音モード警告**: デバイスが消音モードの場合に警告表示
- **マイクアクセス許可**: getUserMedia()による適切な権限要求

### 注意事項
- iOSデバイスが消音モードでないことを確認してください
- 初回アクセス時にマイクのアクセス許可を与えてください
- PWA化する場合は追加の制約があります（Phase 3で対応予定）

## プロジェクト構造

```
voice-training-app/
├── app/                    # Next.js App Router
│   ├── layout.tsx         # ルートレイアウト
│   ├── page.tsx           # ホームページ
│   └── globals.css        # グローバルスタイル
├── components/            # Reactコンポーネント
│   └── VoiceAnalyzer.tsx  # メイン音声分析コンポーネント
├── hooks/                 # カスタムフック
│   ├── useAudioInput.ts   # マイク入力管理
│   ├── usePitchDetection.ts      # ピッチ検出
│   ├── useFormantAnalysis.ts     # フォルマント分析
│   └── useSpectrogram.ts         # スペクトログラム可視化
├── public/                # 静的ファイル
├── package.json
├── tsconfig.json
├── next.config.ts
└── tailwind.config.ts
```

## 技術的な詳細

### ピッチ検出（Pitchfinder YIN）
- **アルゴリズム**: YIN（音声に最適化）
- **エラー率**: 0.78%（学術研究に基づく）
- **検出範囲**: 50Hz〜1000Hz（人間の声の範囲）
- **サンプルレート**: 48kHz（Safari対応）

### フォルマント分析
- **手法**: LPC（線形予測符号化）
- **抽出フォルマント**: F1, F2, F3
- **用途**: 声質（男性的/女性的）の判定

### スペクトログラム
- **ライブラリ**: audiomotion-analyzer
- **レンダリング**: WebGL/Canvas2D
- **周波数範囲**: 50Hz〜8000Hz
- **モード**: 1/6オクターブバンド

### パフォーマンス最適化
- **requestAnimationFrame**: 効率的なアニメーション
- **動的import**: formantanalyzer/audioMotionの遅延ロード
- **AudioWorkletNode**: 低レイテンシ音声処理（将来実装予定）

## ロードマップ

### Phase 1（完了） - 2週間
- ✅ Next.js 15環境セットアップ
- ✅ Safari対応マイク入力実装
- ✅ Pitchfinder (YIN) ピッチ検出
- ✅ formantanalyzer.js フォルマント分析
- ✅ audioMotion.js スペクトログラム可視化
- ✅ UIコンポーネント作成

### Phase 2（完了） ✅ - 3週間
- ✅ 目標設定機能（5つのプリセット目標）
- ✅ 練習モードUI（目標との比較表示、カラーコーディング）
- ✅ MediaRecorder API 録音機能
- ✅ 録音再生とメトリクス表示
- ✅ IndexedDB 進捗トラッキング
- ✅ 進捗データ可視化（過去30日間）

### Phase 3（開発中） - 6週間
- ✅ PWA化（next-pwa、Service Worker、Manifest）
- ✅ オフライン対応（Cache-First戦略）
- ⏳ TensorFlow.js ML声質分類（予定）
- ⏳ パーソナライズトレーニングプラン（予定）
- ⏳ WebAssembly最適化（予定）

## ライセンス

MIT License

## 開発者

開発計画書と技術調査報告書に基づいて実装されています。

## リンク

- [開発計画書](../開発計画書.md)
- [技術調査報告書](../技術調査報告書.md)
- [仕様書](../仕様書.md)
