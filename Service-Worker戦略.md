# Service Worker キャッシュ戦略設計書

**プロジェクト名**: 両声類訓練アプリ
**作成日**: 2025-11-09
**対象フェーズ**: Phase 1（MVP）のPWA実装
**目的**: オフライン動作、高速ロード、ネットワーク効率化の実現

---

## 目次

1. [概要](#1-概要)
2. [キャッシュ戦略](#2-キャッシュ戦略)
3. [Next.js 15 Service Worker実装](#3-nextjs-15-service-worker実装)
4. [キャッシュ管理](#4-キャッシュ管理)
5. [ライフサイクル管理](#5-ライフサイクル管理)
6. [パフォーマンス最適化](#6-パフォーマンス最適化)
7. [デバッグ・監視](#7-デバッグ監視)
8. [実装例](#8-実装例)

---

## 1. 概要

### 1.1 Service Workerの役割

Service Workerは以下を実現します：

- **オフライン対応**: ネットワーク断でも基本機能が動作
- **高速化**: キャッシュから即座にリソース取得
- **Background Sync**: オフライン時の操作をキュー、復帰時に同期
- **Push通知**: トレーニングリマインダー（Phase 3）

### 1.2 設計原則

- **Cache First for Static Assets**: JS/CSS/画像はキャッシュ優先
- **Network First for Data**: API レスポンスはネットワーク優先
- **Stale-While-Revalidate**: 古いキャッシュ表示後、バックグラウンド更新
- **Precache**: アプリシェル（HTML/CSS/JS）は事前キャッシュ

### 1.3 Next.js 15 PWA対応方法

**2つの選択肢**:

1. **Next.js公式PWAサポート**（推奨、2024年秋以降）
2. **next-pwa パッケージ**（実績豊富）

本ドキュメントでは両方をカバーします。

---

## 2. キャッシュ戦略

### 2.1 キャッシュ戦略一覧

| 戦略 | 説明 | 用途 | 図 |
|------|------|------|-----|
| **Cache First** | キャッシュ優先、なければネットワーク | JS/CSS/画像 | Cache → Network |
| **Network First** | ネットワーク優先、失敗時キャッシュ | APIレスポンス | Network → Cache (fallback) |
| **Stale-While-Revalidate** | キャッシュ即返却、バックグラウンド更新 | フォント、アイコン | Cache + Background Update |
| **Network Only** | 常にネットワークから取得 | リアルタイムデータ | Network only |
| **Cache Only** | 常にキャッシュから取得 | Precacheされた静的ファイル | Cache only |

### 2.2 リソース別キャッシュ戦略

#### アプリケーションシェル（App Shell）

**戦略**: **Precache + Cache First**

- HTML（`/`, `/analyze`, `/result`）
- CSS（`/_next/static/css/*.css`）
- JavaScript（`/_next/static/chunks/*.js`）

```javascript
// service-worker.js
const APP_SHELL = [
  '/',
  '/analyze',
  '/result',
  '/_next/static/css/main.css',
  '/_next/static/chunks/main.js',
  '/manifest.json',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png'
];

// インストール時にプリキャッシュ
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open('app-shell-v1').then((cache) => {
      return cache.addAll(APP_SHELL);
    })
  );
});
```

#### 静的アセット（Images, Fonts）

**戦略**: **Stale-While-Revalidate**

```javascript
self.addEventListener('fetch', (event) => {
  if (event.request.destination === 'image' || event.request.destination === 'font') {
    event.respondWith(
      caches.open('static-assets-v1').then(async (cache) => {
        const cachedResponse = await cache.match(event.request);

        const fetchPromise = fetch(event.request).then((networkResponse) => {
          cache.put(event.request, networkResponse.clone());
          return networkResponse;
        });

        // キャッシュがあれば即返却、バックグラウンドで更新
        return cachedResponse || fetchPromise;
      })
    );
  }
});
```

#### API レスポンス

**戦略**: **Network First**

```javascript
self.addEventListener('fetch', (event) => {
  if (event.request.url.includes('/api/')) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          // 成功時、キャッシュに保存
          const clone = response.clone();
          caches.open('api-cache-v1').then((cache) => {
            cache.put(event.request, clone);
          });
          return response;
        })
        .catch(() => {
          // ネットワーク失敗時、キャッシュからフォールバック
          return caches.match(event.request);
        })
    );
  }
});
```

#### Supabase Storage（音声ファイル）

**戦略**: **Cache First**（一度DLしたら再DLしない）

```javascript
self.addEventListener('fetch', (event) => {
  if (event.request.url.includes('supabase.co/storage')) {
    event.respondWith(
      caches.match(event.request).then((cachedResponse) => {
        if (cachedResponse) {
          return cachedResponse;
        }

        return fetch(event.request).then((networkResponse) => {
          return caches.open('audio-cache-v1').then((cache) => {
            cache.put(event.request, networkResponse.clone());
            return networkResponse;
          });
        });
      })
    );
  }
});
```

---

## 3. Next.js 15 Service Worker実装

### 3.1 オプション1: Next.js公式PWAサポート（推奨）

#### Web App Manifest（`app/manifest.ts`）

```typescript
// app/manifest.ts
import { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: '両声類訓練アプリ',
    short_name: '両声類',
    description: '科学的アプローチで声質を改善するアプリ',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#3B82F6',
    orientation: 'portrait',
    icons: [
      {
        src: '/icons/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable'
      },
      {
        src: '/icons/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any'
      }
    ],
    categories: ['education', 'utilities'],
    lang: 'ja'
  };
}
```

#### Service Worker（`public/sw.js`）

```javascript
// public/sw.js
const CACHE_VERSION = 'v1';
const CACHE_NAME = `voice-training-${CACHE_VERSION}`;

// プリキャッシュするリソース
const PRECACHE_ASSETS = [
  '/',
  '/analyze',
  '/result',
  '/manifest.json',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png'
];

// インストール
self.addEventListener('install', (event) => {
  console.log('[SW] Install');
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[SW] Precaching app shell');
      return cache.addAll(PRECACHE_ASSETS);
    })
  );
  self.skipWaiting(); // 即座にアクティブ化
});

// アクティベーション
self.addEventListener('activate', (event) => {
  console.log('[SW] Activate');
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => {
            console.log('[SW] Deleting old cache:', name);
            return caches.delete(name);
          })
      );
    })
  );
  self.clients.claim(); // 即座に制御開始
});

// Fetch
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Same-origin のみ処理
  if (url.origin !== self.location.origin) {
    return;
  }

  // 戦略選択
  if (request.destination === 'document') {
    // HTML: Network First
    event.respondWith(networkFirst(request));
  } else if (request.destination === 'image' || request.destination === 'font') {
    // 画像・フォント: Stale-While-Revalidate
    event.respondWith(staleWhileRevalidate(request));
  } else {
    // その他: Cache First
    event.respondWith(cacheFirst(request));
  }
});

// Cache First戦略
async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cachedResponse = await cache.match(request);

  if (cachedResponse) {
    return cachedResponse;
  }

  const networkResponse = await fetch(request);
  cache.put(request, networkResponse.clone());
  return networkResponse;
}

// Network First戦略
async function networkFirst(request) {
  try {
    const networkResponse = await fetch(request);
    const cache = await caches.open(CACHE_NAME);
    cache.put(request, networkResponse.clone());
    return networkResponse;
  } catch (error) {
    const cachedResponse = await caches.match(request);
    return cachedResponse || new Response('Offline', { status: 503 });
  }
}

// Stale-While-Revalidate戦略
async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME);
  const cachedResponse = await cache.match(request);

  const fetchPromise = fetch(request).then((networkResponse) => {
    cache.put(request, networkResponse.clone());
    return networkResponse;
  });

  return cachedResponse || fetchPromise;
}

// Background Sync
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-recordings') {
    event.waitUntil(syncRecordings());
  }
});

async function syncRecordings() {
  // IndexedDBから未同期データ取得・同期
  console.log('[SW] Syncing recordings...');
  // 実装は「オフライン同期戦略.md」参照
}
```

#### Service Worker登録（`app/layout.tsx`）

```typescript
// app/layout.tsx
'use client';

import { useEffect } from 'react';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then((registration) => {
          console.log('Service Worker registered:', registration);
        })
        .catch((error) => {
          console.error('Service Worker registration failed:', error);
        });
    }
  }, []);

  return (
    <html lang="ja">
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#3B82F6" />
      </head>
      <body>{children}</body>
    </html>
  );
}
```

---

### 3.2 オプション2: next-pwa パッケージ

#### インストール

```bash
pnpm add next-pwa
pnpm add -D webpack
```

#### next.config.js

```javascript
// next.config.js
const withPWA = require('next-pwa')({
  dest: 'public',
  disable: process.env.NODE_ENV === 'development',
  register: true,
  skipWaiting: true,
  runtimeCaching: [
    {
      urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
      handler: 'CacheFirst',
      options: {
        cacheName: 'google-fonts-cache',
        expiration: {
          maxEntries: 10,
          maxAgeSeconds: 365 * 24 * 60 * 60 // 1年
        },
        cacheableResponse: {
          statuses: [0, 200]
        }
      }
    },
    {
      urlPattern: /^https:\/\/.*\.supabase\.co\/storage\/.*/i,
      handler: 'CacheFirst',
      options: {
        cacheName: 'supabase-storage-cache',
        expiration: {
          maxEntries: 50,
          maxAgeSeconds: 30 * 24 * 60 * 60 // 30日
        }
      }
    },
    {
      urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp)$/i,
      handler: 'StaleWhileRevalidate',
      options: {
        cacheName: 'image-cache',
        expiration: {
          maxEntries: 100,
          maxAgeSeconds: 7 * 24 * 60 * 60 // 7日
        }
      }
    },
    {
      urlPattern: /\/api\/.*/i,
      handler: 'NetworkFirst',
      options: {
        cacheName: 'api-cache',
        networkTimeoutSeconds: 10,
        expiration: {
          maxEntries: 50,
          maxAgeSeconds: 5 * 60 // 5分
        }
      }
    }
  ]
});

module.exports = withPWA({
  // Next.js設定
});
```

---

## 4. キャッシュ管理

### 4.1 キャッシュ命名規則

```
{app-name}-{resource-type}-{version}

例:
- voice-training-app-shell-v1
- voice-training-static-assets-v1
- voice-training-api-cache-v1
- voice-training-audio-cache-v1
```

### 4.2 キャッシュサイズ制限

```javascript
// キャッシュサイズ制限
const MAX_CACHE_SIZE = {
  'app-shell': 50 * 1024 * 1024,      // 50MB
  'static-assets': 100 * 1024 * 1024, // 100MB
  'api-cache': 10 * 1024 * 1024,      // 10MB
  'audio-cache': 200 * 1024 * 1024    // 200MB
};

async function limitCacheSize(cacheName, maxSize) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();

  let totalSize = 0;
  const sizes = await Promise.all(
    keys.map(async (request) => {
      const response = await cache.match(request);
      const blob = await response.blob();
      return { request, size: blob.size };
    })
  );

  sizes.sort((a, b) => b.size - a.size); // サイズ降順

  for (const { request, size } of sizes) {
    totalSize += size;
    if (totalSize > maxSize) {
      await cache.delete(request);
      console.log(`[SW] Deleted ${request.url} to limit cache size`);
    }
  }
}
```

### 4.3 キャッシュ有効期限

```javascript
// キャッシュ有効期限チェック
const CACHE_EXPIRATION = {
  'app-shell': 7 * 24 * 60 * 60 * 1000,      // 7日
  'static-assets': 30 * 24 * 60 * 60 * 1000, // 30日
  'api-cache': 5 * 60 * 1000,                 // 5分
  'audio-cache': 90 * 24 * 60 * 60 * 1000    // 90日
};

async function cleanExpiredCache(cacheName) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  const now = Date.now();

  for (const request of keys) {
    const response = await cache.match(request);
    const cachedTime = new Date(response.headers.get('date')).getTime();
    const age = now - cachedTime;

    if (age > CACHE_EXPIRATION[cacheName]) {
      await cache.delete(request);
      console.log(`[SW] Deleted expired cache: ${request.url}`);
    }
  }
}
```

### 4.4 キャッシュクリア（手動）

```typescript
// hooks/useCacheClear.ts
export function useCacheClear() {
  async function clearAllCaches() {
    const cacheNames = await caches.keys();
    await Promise.all(cacheNames.map((name) => caches.delete(name)));
    console.log('All caches cleared');
  }

  async function clearCacheByName(cacheName: string) {
    await caches.delete(cacheName);
    console.log(`Cache ${cacheName} cleared`);
  }

  return { clearAllCaches, clearCacheByName };
}
```

---

## 5. ライフサイクル管理

### 5.1 Service Workerの更新

```javascript
// service-worker.js
self.addEventListener('install', (event) => {
  console.log('[SW] New version installing...');
  self.skipWaiting(); // 古いSWを即座に置き換え
});

self.addEventListener('activate', (event) => {
  console.log('[SW] New version activated');
  event.waitUntil(
    Promise.all([
      // 古いキャッシュ削除
      cleanupOldCaches(),
      // 全クライアントを即座に制御
      self.clients.claim()
    ])
  );
});

async function cleanupOldCaches() {
  const currentCaches = [CACHE_NAME];
  const cacheNames = await caches.keys();

  return Promise.all(
    cacheNames
      .filter((name) => !currentCaches.includes(name))
      .map((name) => caches.delete(name))
  );
}
```

### 5.2 更新通知

```typescript
// hooks/useServiceWorkerUpdate.ts
import { useEffect, useState } from 'react';

export function useServiceWorkerUpdate() {
  const [updateAvailable, setUpdateAvailable] = useState(false);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready.then((registration) => {
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;

          newWorker?.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              // 新しいバージョンあり
              setUpdateAvailable(true);
            }
          });
        });
      });
    }
  }, []);

  function applyUpdate() {
    window.location.reload();
  }

  return { updateAvailable, applyUpdate };
}
```

```tsx
// components/UpdateNotification.tsx
export function UpdateNotification() {
  const { updateAvailable, applyUpdate } = useServiceWorkerUpdate();

  if (!updateAvailable) return null;

  return (
    <div className="fixed bottom-4 right-4 bg-blue-600 text-white p-4 rounded-lg shadow-lg">
      <p className="mb-2">新しいバージョンが利用可能です</p>
      <button
        onClick={applyUpdate}
        className="bg-white text-blue-600 px-4 py-2 rounded"
      >
        更新する
      </button>
    </div>
  );
}
```

---

## 6. パフォーマンス最適化

### 6.1 プリキャッシュ最小化

```javascript
// 必要最小限のリソースのみプリキャッシュ
const PRECACHE_ASSETS = [
  '/',               // ホーム画面のみ
  '/manifest.json',
  '/icons/icon-192x192.png',
  // 他のページは初回アクセス時にキャッシュ
];
```

### 6.2 条件付きキャッシュ

```javascript
// Wi-Fi時のみキャッシュ（モバイルデータ節約）
self.addEventListener('fetch', (event) => {
  if (navigator.connection && navigator.connection.effectiveType === '4g') {
    // 高速回線時のみキャッシュ
    event.respondWith(cacheFirst(event.request));
  } else {
    // 低速回線時はネットワークのみ
    event.respondWith(fetch(event.request));
  }
});
```

### 6.3 Range Request対応（音声ファイル）

```javascript
// 音声ファイルのストリーミング対応
self.addEventListener('fetch', (event) => {
  if (event.request.headers.has('range')) {
    // Range Requestはキャッシュせず、ネットワークから取得
    event.respondWith(fetch(event.request));
  }
});
```

---

## 7. デバッグ・監視

### 7.1 Chrome DevToolsでのデバッグ

```
1. Chrome DevTools → Application タブ
2. Service Workers セクションで状態確認
3. Cache Storage セクションでキャッシュ内容確認
4. Update on reload チェックで開発中の更新を容易化
```

### 7.2 ログ出力

```javascript
// 開発環境のみログ出力
const DEBUG = process.env.NODE_ENV === 'development';

function log(...args) {
  if (DEBUG) {
    console.log('[SW]', ...args);
  }
}

self.addEventListener('fetch', (event) => {
  log('Fetching:', event.request.url);
});
```

### 7.3 Lighthouseでの検証

```bash
# PWAスコア確認
npx lighthouse https://your-app.com --view --preset=desktop
```

**PWA Checklist**:
- [x] `manifest.json` あり
- [x] Service Worker登録
- [x] HTTPSで配信
- [x] オフライン動作（`/` が200）
- [x] アイコン（192x192, 512x512）

---

## 8. 実装例

### 8.1 完全な Service Worker

```javascript
// public/sw.js（完全版）
const VERSION = 'v1.0.0';
const CACHE_NAME = `voice-training-${VERSION}`;

const PRECACHE_ASSETS = [
  '/',
  '/manifest.json',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png'
];

// インストール
self.addEventListener('install', (event) => {
  console.log(`[SW ${VERSION}] Installing...`);
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS))
  );
  self.skipWaiting();
});

// アクティベーション
self.addEventListener('activate', (event) => {
  console.log(`[SW ${VERSION}] Activating...`);
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(
        names.filter((name) => name !== CACHE_NAME).map((name) => caches.delete(name))
      )
    )
  );
  self.clients.claim();
});

// Fetch
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Same-originのみ
  if (url.origin !== self.location.origin) return;

  // 戦略選択
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(networkFirst(request));
  } else if (request.destination === 'image') {
    event.respondWith(staleWhileRevalidate(request));
  } else {
    event.respondWith(cacheFirst(request));
  }
});

// キャッシュ戦略関数
async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  const cache = await caches.open(CACHE_NAME);
  cache.put(request, response.clone());
  return response;
}

async function networkFirst(request) {
  try {
    const response = await fetch(request);
    const cache = await caches.open(CACHE_NAME);
    cache.put(request, response.clone());
    return response;
  } catch (err) {
    return (await caches.match(request)) || new Response('Offline', { status: 503 });
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);

  const fetchPromise = fetch(request).then((response) => {
    cache.put(request, response.clone());
    return response;
  });

  return cached || fetchPromise;
}

// Background Sync
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-recordings') {
    event.waitUntil(syncRecordings());
  }
});

async function syncRecordings() {
  // 実装は「オフライン同期戦略.md」参照
  console.log('[SW] Background sync triggered');
}
```

---

## 付録

### A. チェックリスト

#### Phase 1実装前

- [ ] `public/manifest.json` 作成
- [ ] アイコン準備（192x192, 512x512）
- [ ] `public/sw.js` 作成
- [ ] Service Worker登録コード追加
- [ ] HTTPS環境確認（Vercel等）

#### 実装完了時

- [ ] オフラインで `/` が表示されるか確認
- [ ] キャッシュが正しく動作するか確認（DevTools）
- [ ] Lighthouse PWAスコア100達成
- [ ] iOS SafariでPWAインストール確認
- [ ] Android ChromeでPWAインストール確認

### B. 参考リソース

- [Service Worker API - MDN](https://developer.mozilla.org/ja/docs/Web/API/Service_Worker_API)
- [next-pwa - GitHub](https://github.com/shadowwalker/next-pwa)
- [Workbox - Google](https://developer.chrome.com/docs/workbox/)
- [Web App Manifest - web.dev](https://web.dev/articles/add-manifest)

---

**文書管理**
- **作成者**: Claude Code
- **承認者**: プロジェクトオーナー
- **バージョン**: 1.0.0
- **次回レビュー**: Phase 1 PWA実装開始時
