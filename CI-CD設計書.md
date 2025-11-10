# CI/CDパイプライン詳細設計書

**プロジェクト名**: 両声類訓練アプリ
**作成日**: 2025-11-09
**対象フェーズ**: Phase 2以降
**目的**: 継続的インテグレーション・継続的デリバリーの自動化

---

## 目次

1. [概要](#1-概要)
2. [CI/CDアーキテクチャ](#2-cicdアーキテクチャ)
3. [環境構成](#3-環境構成)
4. [GitHub Actionsワークフロー](#4-github-actionsワークフロー)
5. [デプロイメントパイプライン](#5-デプロイメントパイプライン)
6. [品質ゲート](#6-品質ゲート)
7. [監視・通知](#7-監視通知)
8. [セキュリティ](#8-セキュリティ)
9. [トラブルシューティング](#9-トラブルシューティング)

---

## 1. 概要

### 1.1 目的

本CI/CDパイプラインは以下を実現します：

- **自動テスト**: コミット毎に自動実行、品質保証
- **自動デプロイ**: 承認後、本番環境へ自動デプロイ
- **高速フィードバック**: PR作成から数分で結果通知
- **環境一貫性**: Development → Preview → Staging → Production
- **リスク低減**: 段階的デプロイ、ロールバック機能

### 1.2 技術スタック

| 要素 | 技術 | 理由 |
|------|------|------|
| CI/CDプラットフォーム | GitHub Actions | GitHubネイティブ、無料枠充実 |
| フロントエンドホスティング | Vercel | Next.js最適化、自動Preview |
| バックエンド | Supabase | PostgreSQL、Auth、Storage |
| モニタリング | Sentry | エラートラッキング |
| 通知 | Slack（オプション） | チーム通知 |

### 1.3 前提条件

- GitHubリポジトリ（プライベート推奨）
- Vercelアカウント（Hobby Plan可）
- Supabaseプロジェクト（Free Plan可）
- Sentryプロジェクト（Free Plan可）

---

## 2. CI/CDアーキテクチャ

### 2.1 全体フロー

```mermaid
graph TB
    A[開発者がコード変更] --> B[Git Push]
    B --> C{ブランチ種別}

    C -->|feature/*| D[PR作成]
    D --> E[CI Workflow]
    E --> F[Lint + Type Check]
    F --> G[Unit Test]
    G --> H[Build]
    H --> I[Vercel Preview Deploy]
    I --> J[Supabase Preview Branch]
    J --> K[E2E Test on Preview]
    K --> L{テスト結果}

    L -->|失敗| M[PR Block]
    L -->|成功| N[Review可能]
    N --> O[承認 + Merge]

    C -->|main| P[Staging Deploy]
    P --> Q[E2E Test on Staging]
    Q --> R{承認}
    R -->|手動承認| S[Production Deploy]

    S --> T[Sentry Release]
    T --> U[Slack通知]
```

### 2.2 ブランチ戦略

#### Git Flow（簡易版）

```
main (保護ブランチ)
  ├── develop (開発統合ブランチ、Phase 3以降)
  ├── feature/pitch-detection (機能ブランチ)
  ├── feature/formant-analysis (機能ブランチ)
  ├── bugfix/safari-audio-context (バグ修正)
  └── hotfix/production-issue (緊急修正)
```

#### ブランチ命名規則

| 種別 | プレフィックス | 例 |
|------|---------------|-----|
| 新機能 | `feature/` | `feature/pwa-implementation` |
| バグ修正 | `bugfix/` | `bugfix/pitch-detection-latency` |
| 緊急修正 | `hotfix/` | `hotfix/audio-crash` |
| リファクタリング | `refactor/` | `refactor/audio-worklet` |
| ドキュメント | `docs/` | `docs/update-readme` |

---

## 3. 環境構成

### 3.1 環境一覧

| 環境 | 用途 | デプロイタイミング | URL例 |
|------|------|-------------------|-------|
| **Development** | ローカル開発 | `npm run dev` | `http://localhost:3000` |
| **Preview** | PR毎のプレビュー | PR作成時 | `https://pr-123-voice-app.vercel.app` |
| **Staging** | 本番前検証 | `main`マージ時 | `https://staging-voice-app.vercel.app` |
| **Production** | 本番環境 | リリースタグ作成時 | `https://voice-app.com` |

### 3.2 環境変数管理

#### Vercel環境変数

```yaml
# Preview環境
NEXT_PUBLIC_SUPABASE_URL: preview-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY: eyJ... (Preview用)
NEXT_PUBLIC_SENTRY_DSN: https://...
NEXT_PUBLIC_ENV: preview

# Staging環境
NEXT_PUBLIC_SUPABASE_URL: staging-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY: eyJ... (Staging用)
NEXT_PUBLIC_SENTRY_DSN: https://...
NEXT_PUBLIC_ENV: staging

# Production環境
NEXT_PUBLIC_SUPABASE_URL: production-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY: eyJ... (Production用)
NEXT_PUBLIC_SENTRY_DSN: https://...
NEXT_PUBLIC_ENV: production
```

#### GitHub Secrets

```yaml
# Vercel
VERCEL_TOKEN: (Vercel APIトークン)
VERCEL_ORG_ID: (組織ID)
VERCEL_PROJECT_ID: (プロジェクトID)

# Supabase
SUPABASE_ACCESS_TOKEN: (Supabase APIトークン)
SUPABASE_DB_PASSWORD: (データベースパスワード)

# Sentry
SENTRY_AUTH_TOKEN: (Sentry認証トークン)

# Slack (オプション)
SLACK_WEBHOOK_URL: (Webhook URL)
```

---

## 4. GitHub Actionsワークフロー

### 4.1 ワークフロー一覧

| ワークフロー | トリガー | 目的 |
|------------|---------|------|
| `ci.yml` | PR作成、Push | Lint、Test、Build |
| `preview-deploy.yml` | PR作成 | Preview環境デプロイ |
| `staging-deploy.yml` | `main`マージ | Staging環境デプロイ |
| `production-deploy.yml` | タグ作成 | Production環境デプロイ |
| `e2e-test.yml` | デプロイ完了後 | E2Eテスト実行 |

---

### 4.2 CI Workflow（`.github/workflows/ci.yml`）

```yaml
name: CI

on:
  pull_request:
    branches: [main, develop]
  push:
    branches: [main, develop]

jobs:
  lint-and-typecheck:
    name: Lint & Type Check
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup pnpm
        uses: pnpm/action-setup@v2
        with:
          version: 9

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: Run ESLint
        run: pnpm lint

      - name: Run TypeScript type check
        run: pnpm tsc --noEmit

  unit-test:
    name: Unit Test
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup pnpm
        uses: pnpm/action-setup@v2
        with:
          version: 9

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: Run Unit Tests
        run: pnpm test:coverage

      - name: Upload coverage to Codecov
        uses: codecov/codecov-action@v3
        with:
          files: ./coverage/coverage-final.json
          flags: unittests
          name: codecov-umbrella

      - name: Check coverage threshold
        run: |
          # Phase 1: 60%, Phase 2: 70%, Phase 3: 80%
          pnpm test:coverage --threshold=60

  build:
    name: Build
    runs-on: ubuntu-latest
    needs: [lint-and-typecheck, unit-test]
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup pnpm
        uses: pnpm/action-setup@v2
        with:
          version: 9

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: Build
        run: pnpm build
        env:
          NEXT_PUBLIC_SUPABASE_URL: ${{ secrets.NEXT_PUBLIC_SUPABASE_URL_STAGING }}
          NEXT_PUBLIC_SUPABASE_ANON_KEY: ${{ secrets.NEXT_PUBLIC_SUPABASE_ANON_KEY_STAGING }}

      - name: Check bundle size
        uses: andresz1/size-limit-action@v1
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
```

---

### 4.3 Preview Deploy Workflow（`.github/workflows/preview-deploy.yml`）

```yaml
name: Preview Deploy

on:
  pull_request:
    types: [opened, synchronize, reopened]

jobs:
  deploy-preview:
    name: Deploy to Vercel Preview
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup pnpm
        uses: pnpm/action-setup@v2
        with:
          version: 9

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: Deploy to Vercel Preview
        uses: amondnet/vercel-action@v25
        id: vercel-deploy
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          scope: ${{ secrets.VERCEL_ORG_ID }}

      - name: Create Supabase Preview Branch
        run: |
          npx supabase branches create pr-${{ github.event.pull_request.number }}
        env:
          SUPABASE_ACCESS_TOKEN: ${{ secrets.SUPABASE_ACCESS_TOKEN }}

      - name: Comment PR with Preview URL
        uses: actions/github-script@v7
        with:
          github-token: ${{ secrets.GITHUB_TOKEN }}
          script: |
            github.rest.issues.createComment({
              issue_number: context.issue.number,
              owner: context.repo.owner,
              repo: context.repo.repo,
              body: `✅ Preview deployed to: ${{ steps.vercel-deploy.outputs.preview-url }}\n\n🗄️ Supabase Preview Branch: pr-${{ github.event.pull_request.number }}`
            })
```

---

### 4.4 Staging Deploy Workflow（`.github/workflows/staging-deploy.yml`）

```yaml
name: Staging Deploy

on:
  push:
    branches:
      - main

jobs:
  deploy-staging:
    name: Deploy to Staging
    runs-on: ubuntu-latest
    environment: staging
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup pnpm
        uses: pnpm/action-setup@v2
        with:
          version: 9

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: Build
        run: pnpm build
        env:
          NEXT_PUBLIC_SUPABASE_URL: ${{ secrets.NEXT_PUBLIC_SUPABASE_URL_STAGING }}
          NEXT_PUBLIC_SUPABASE_ANON_KEY: ${{ secrets.NEXT_PUBLIC_SUPABASE_ANON_KEY_STAGING }}
          NEXT_PUBLIC_ENV: staging

      - name: Deploy to Vercel Staging
        uses: amondnet/vercel-action@v25
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          vercel-args: '--prod --scope ${{ secrets.VERCEL_ORG_ID }}'
          alias-domains: 'staging-voice-app.vercel.app'

  e2e-test:
    name: E2E Test on Staging
    runs-on: ubuntu-latest
    needs: deploy-staging
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup pnpm
        uses: pnpm/action-setup@v2
        with:
          version: 9

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: Install Playwright browsers
        run: pnpm exec playwright install --with-deps

      - name: Run E2E tests
        run: pnpm test:e2e
        env:
          PLAYWRIGHT_TEST_BASE_URL: https://staging-voice-app.vercel.app

      - name: Upload Playwright report
        uses: actions/upload-artifact@v3
        if: always()
        with:
          name: playwright-report
          path: playwright-report/
          retention-days: 30
```

---

### 4.5 Production Deploy Workflow（`.github/workflows/production-deploy.yml`）

```yaml
name: Production Deploy

on:
  push:
    tags:
      - 'v*.*.*'

jobs:
  deploy-production:
    name: Deploy to Production
    runs-on: ubuntu-latest
    environment: production
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup pnpm
        uses: pnpm/action-setup@v2
        with:
          version: 9

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: Build
        run: pnpm build
        env:
          NEXT_PUBLIC_SUPABASE_URL: ${{ secrets.NEXT_PUBLIC_SUPABASE_URL_PRODUCTION }}
          NEXT_PUBLIC_SUPABASE_ANON_KEY: ${{ secrets.NEXT_PUBLIC_SUPABASE_ANON_KEY_PRODUCTION }}
          NEXT_PUBLIC_ENV: production

      - name: Deploy to Vercel Production
        uses: amondnet/vercel-action@v25
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          vercel-args: '--prod --scope ${{ secrets.VERCEL_ORG_ID }}'

      - name: Create Sentry release
        uses: getsentry/action-release@v1
        env:
          SENTRY_AUTH_TOKEN: ${{ secrets.SENTRY_AUTH_TOKEN }}
          SENTRY_ORG: your-org
          SENTRY_PROJECT: voice-training-app
        with:
          environment: production
          version: ${{ github.ref_name }}

      - name: Notify Slack
        uses: 8398a7/action-slack@v3
        with:
          status: ${{ job.status }}
          text: '🚀 Production deployed: ${{ github.ref_name }}'
          webhook_url: ${{ secrets.SLACK_WEBHOOK_URL }}
        if: always()
```

---

## 5. デプロイメントパイプライン

### 5.1 デプロイフロー

#### PR作成 → Preview

```
1. 開発者がfeatureブランチでPR作成
2. GitHub Actions: CI実行（Lint, Test, Build）
3. Vercel: Preview環境デプロイ（自動）
4. Supabase: Preview Branchデプロイ
5. E2E Test（Preview環境）
6. PRコメントにPreview URL投稿
7. レビュー・承認
```

#### main マージ → Staging

```
1. PR承認・マージ
2. GitHub Actions: Staging Deploy実行
3. Vercel: Staging環境デプロイ
4. E2E Test（Staging環境、全ブラウザ）
5. 手動検証
6. 承認（GitHub Environment Protection）
```

#### タグ作成 → Production

```
1. git tag v1.0.0 作成・プッシュ
2. GitHub Actions: Production Deploy実行
3. Vercel: Production環境デプロイ
4. Sentry: リリース通知
5. Slack: チーム通知
6. 本番監視開始（Sentry, Vercel Analytics）
```

### 5.2 ロールバック手順

#### Vercel即座ロールバック

```bash
# Vercel CLIでロールバック
vercel rollback <deployment-url>

# または、Vercel Dashboardで前バージョンをPromote
```

#### Supabaseロールバック

```bash
# マイグレーションのロールバック
supabase db reset --db-url <production-db-url>

# または、特定のマイグレーションまで戻す
supabase db push --db-url <production-db-url> --migration <timestamp>
```

---

## 6. 品質ゲート

### 6.1 PR マージ条件

- [ ] CI Workflow成功（Lint, Test, Build）
- [ ] テストカバレッジ基準達成（Phase 1: 60%, Phase 2: 70%, Phase 3: 80%）
- [ ] コードレビュー承認（最低1名）
- [ ] E2E Test成功（Preview環境）
- [ ] バンドルサイズチェック通過（size-limit）
- [ ] 競合なし（mainブランチと）

### 6.2 Staging デプロイ条件

- [ ] mainブランチへのマージ完了
- [ ] E2E Test成功（全ブラウザ：Chrome, Firefox, Safari）
- [ ] Lighthouse スコア基準達成
  - Performance: 90以上
  - Accessibility: 90以上
  - Best Practices: 90以上
  - PWA: 100
- [ ] 手動検証完了（QAチェックリスト）

### 6.3 Production デプロイ条件

- [ ] Staging環境で24時間以上安定稼働
- [ ] プロジェクトオーナー承認
- [ ] リリースノート作成
- [ ] ロールバック計画確認
- [ ] 監視アラート設定確認

---

## 7. 監視・通知

### 7.1 Sentry統合

#### エラートラッキング

```javascript
// sentry.client.config.ts
import * as Sentry from '@sentry/nextjs';

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.NEXT_PUBLIC_ENV,
  tracesSampleRate: 1.0,

  // リリース追跡
  release: process.env.NEXT_PUBLIC_SENTRY_RELEASE,

  // エラーフィルタリング
  beforeSend(event, hint) {
    // 開発環境ではSentryに送信しない
    if (process.env.NEXT_PUBLIC_ENV === 'development') {
      return null;
    }
    return event;
  },
});
```

#### アラート設定

- **Critical**: Production環境でエラー率5%超
- **Warning**: Staging環境でエラー10件/分超
- **Info**: 新規リリースデプロイ完了

### 7.2 Vercel Analytics

```javascript
// app/layout.tsx
import { Analytics } from '@vercel/analytics/react';

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
```

### 7.3 通知チャネル

| イベント | 通知先 | 内容 |
|---------|--------|------|
| CI失敗 | GitHub PR | テスト結果、ログ |
| Preview デプロイ完了 | GitHub PR | Preview URL |
| Staging デプロイ完了 | Slack（オプション） | デプロイ完了通知 |
| Production デプロイ完了 | Slack（オプション） | リリースノート、バージョン |
| Sentryエラー（Critical） | Email | エラー詳細、スタックトレース |

---

## 8. セキュリティ

### 8.1 Secrets管理

#### GitHub Secrets（暗号化保存）

- Vercel API トークン
- Supabase APIトークン
- Sentry認証トークン
- データベースパスワード

#### Vercel Environment Variables

- 環境毎に分離（Preview, Staging, Production）
- 機密情報はEncrypted
- Supabase URLとAnon Keyは公開可（RLSで保護）

### 8.2 依存関係セキュリティ

#### Dependabot設定（`.github/dependabot.yml`）

```yaml
version: 2
updates:
  - package-ecosystem: 'npm'
    directory: '/'
    schedule:
      interval: 'weekly'
    open-pull-requests-limit: 10
    reviewers:
      - 'your-username'
    labels:
      - 'dependencies'
```

#### npm audit（CI内）

```yaml
- name: Security audit
  run: pnpm audit --audit-level=moderate
```

### 8.3 Supabase Row Level Security

```sql
-- 録音データは本人のみアクセス可能
CREATE POLICY "Users can only access own recordings"
  ON recordings
  FOR ALL
  USING (auth.uid() = user_id);
```

---

## 9. トラブルシューティング

### 9.1 CI失敗時の対処

#### Lint/Type Check失敗

```bash
# ローカルで確認
pnpm lint
pnpm tsc --noEmit

# 自動修正
pnpm lint --fix
```

#### Unit Test失敗

```bash
# ローカルでテスト実行
pnpm test

# 特定のテストのみ実行
pnpm test pitch.test.ts

# ウォッチモード
pnpm test:watch
```

#### Build失敗

```bash
# 環境変数確認
cat .env.local

# クリーンビルド
rm -rf .next
pnpm build
```

### 9.2 デプロイ失敗時の対処

#### Vercel デプロイ失敗

1. Vercel Dashboardでログ確認
2. 環境変数の設定確認
3. ビルドコマンド確認（`next build`）
4. 必要に応じてVercel CLIで手動デプロイ

```bash
vercel --prod
```

#### Supabase 接続失敗

1. Supabase URL、Anon Keyの確認
2. RLS設定の確認
3. ネットワークポリシー確認

### 9.3 E2E Test失敗時の対処

```bash
# デバッグモードで実行
pnpm exec playwright test --debug

# UIモードで確認
pnpm exec playwright test --ui

# 特定のブラウザのみ
pnpm exec playwright test --project=chromium
```

---

## 付録

### A. チェックリスト

#### 初回セットアップ

- [ ] GitHubリポジトリ作成
- [ ] Vercelプロジェクト作成・連携
- [ ] Supabaseプロジェクト作成
- [ ] Sentryプロジェクト作成
- [ ] GitHub Secrets設定
- [ ] Vercel Environment Variables設定
- [ ] Dependabot有効化
- [ ] Branch Protection Rules設定
- [ ] `.github/workflows/` 作成

#### リリース前チェックリスト

- [ ] 全テスト通過（Unit, Integration, E2E）
- [ ] Lighthouseスコア基準達成
- [ ] Staging環境で検証完了
- [ ] リリースノート作成
- [ ] ロールバック計画確認
- [ ] Sentry監視アラート確認
- [ ] プロジェクトオーナー承認

### B. 参考リソース

- [GitHub Actions Documentation](https://docs.github.com/en/actions)
- [Vercel Deployment Documentation](https://vercel.com/docs/deployments)
- [Supabase CLI Reference](https://supabase.com/docs/reference/cli)
- [Sentry Next.js Integration](https://docs.sentry.io/platforms/javascript/guides/nextjs/)

---

**文書管理**
- **作成者**: Claude Code
- **承認者**: プロジェクトオーナー
- **バージョン**: 1.0.0
- **次回レビュー**: Phase 2開始時
