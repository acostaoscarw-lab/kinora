/* Guarda la app para que abra rápido y sin conexión; el catálogo siempre se pide en línea. */
var V = 'kinora-v34';
var SHELL = ['./', 'index.html', 'styles.css', 'app.js', 'nav.js', 'player.js', 'intro.js', 'sync.js', 'espn.js', 'vendor/hls.min.js', 'vendor/peerjs.min.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/mark.svg', 'icons/icon-192.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(V).then(function (c) { return c.addAll(SHELL.map(function (u) { return new Request(u, { cache: 'reload' }); })); })); self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); })); }));
  self.clients.claim();
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/\.(ts|m3u8|mp4)$/.test(u.pathname) || e.request.headers.get('range')) return; // el video no se guarda: ocuparía demasiado
  e.respondWith(fetch(e.request.mode === 'navigate' ? e.request : new Request(e.request, { cache: 'no-cache' })).then(function (r) {
    var copy = r.clone(); caches.open(V).then(function (c) { c.put(e.request, copy); }); return r;
  }).catch(function () { return caches.match(e.request).then(function (r) { return r || caches.match('index.html'); }); }));
});
