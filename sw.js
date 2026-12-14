// バージョンを上げると古いキャッシュが削除されます（ファイル構成を変えたときなど）
const CACHE_NAME = 'ap-study-app-v6';

// 必ずキャッシュするファイル（試験を追加したら terms-xxx.js をここにも追記）
const CORE_FILES = [
  './',
  './index.html',
  './terms-ap.js',
  './terms-aws-saa.js',
  './manifest.json'
];

// 無くても動くファイル（存在しなくてもインストールを失敗させない）
const OPTIONAL_FILES = [
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './favicon-32.png',
  './追加用プロンプト_AWS_SAA.txt',   // 「調べる」タブで AI に送るルール
  './追加用プロンプト_応用情報.txt'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache =>
        cache.addAll(CORE_FILES).then(() =>
          Promise.all(OPTIONAL_FILES.map(url => cache.add(url).catch(() => {})))
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames =>
      Promise.all(
        cacheNames.map(cache => {
          if (cache !== CACHE_NAME) {
            return caches.delete(cache);
          }
        })
      )
    ).then(() => self.clients.claim())
  );
});

// ネットワーク優先：オンライン時は常に最新の用語データを取得してキャッシュを更新、
// オフライン時はキャッシュから表示（用語を追加しても CACHE_NAME を上げる必要なし）
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, copy));
        }
        return response;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }))
  );
});

// 時間制モードの通知をタップしたら、アプリの画面に戻る
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const client of list) {
        if ('focus' in client) return client.focus();
      }
      return self.clients.openWindow ? self.clients.openWindow('./index.html') : undefined;
    })
  );
});
