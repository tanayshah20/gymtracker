// GymTracker service worker — app shell works offline, updates arrive in the background.
// Bump VERSION whenever you deploy changes: the app then shows "GymTracker was updated · Reload".
// If you add, rename or remove a file under css/, js/ or assets/, update SHELL too.
const VERSION = 'gt-v2.1.0';
const SHELL = [
  './', './index.html', './manifest.json',
  './assets/icon.svg', './assets/icon-192.png', './assets/icon-512.png',
  './css/base.css', './css/components.css', './css/layout.css',
  './css/pages/today.css', './css/pages/workout.css', './css/pages/history.css', './css/pages/progress.css',
  './css/pages/library.css', './css/pages/routine.css', './css/pages/settings.css',
  './js/ui/icons.js', './js/data/exercise_db.js',
  './js/core/db.js', './js/core/defaults.js', './js/core/preferences.js', './js/core/utils.js', './js/core/store.js', './js/core/backup.js',
  './js/ui/feedback.js', './js/ui/sheets.js', './js/ui/navigation.js', './js/ui/tools.js',
  './js/workout/state.js', './js/workout/render.js', './js/workout/actions.js', './js/workout/events.js', './js/workout/timer.js', './js/workout/finish.js',
  './js/pages/today.js', './js/pages/history.js', './js/pages/progress.js', './js/pages/library.js', './js/pages/routine.js', './js/pages/settings.js',
  './js/main.js',
];
const CDN = ['https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(async c => {
    // cache: 'reload' skips the browser's HTTP cache so a new version gets fresh files
    await c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })));
    await Promise.all(CDN.map(u => c.add(new Request(u, { mode: 'no-cors' })).catch(() => {})));
  }).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Stale-while-revalidate: answer from cache instantly, refresh the cache from the network
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const cacheable = url.origin === location.origin || /(^|\.)(jsdelivr\.net|googleapis\.com|gstatic\.com)$/.test(url.hostname);
  if (!cacheable) return;
  e.respondWith(caches.open(VERSION).then(async cache => {
    const hit = await cache.match(req, { ignoreSearch: url.origin === location.origin });
    const net = fetch(req).then(res => {
      if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
      return res;
    }).catch(() => hit || (req.mode === 'navigate' ? cache.match('./index.html') : undefined));
    return hit || net;
  }));
});
