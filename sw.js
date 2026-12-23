// tools/build.mjs가 버전과 파일 목록을 채운다. 손으로 고치지 않는다.
const ID = 'safety-sim', CACHE = `${ID}-d62ee1be43`, FILES = ["app/art.js","app/audio.js","app/book.js","app/games.css","app/games1.js","app/games2.js","app/lock.js","app/main.js","app/play.js","app/scene.js","app/style.css","app/ui.js","assets/cast/blue-face.png","assets/cast/blue.png","assets/cast/red-face.png","assets/cast/red.png","assets/cast/yellow-face.png","assets/cast/yellow.png","assets/fonts/Galmuri11-Bold.woff2","assets/fonts/OFL.txt","assets/icon/apple-touch-icon.png","assets/icon/icon-192.png","assets/icon/icon-32.png","assets/icon/icon-512.png","assets/icon/maskable-512.png","core/deck.js","core/games.js","core/parts.js","core/rng.js","core/run.js","core/save.js","data/balance.json","data/bank.enc","data/cast.json","data/zones.json","icon.svg","index.html","manifest.json"];
self.addEventListener('install', (e) => e.waitUntil(
  caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()), // 다음에 열 때 새 판이 나오게 한다
));
self.addEventListener('message', (e) => { if (e.data === 'activate') self.skipWaiting(); });
self.addEventListener('activate', (e) => e.waitUntil(
  // 같은 도메인의 다른 게임 캐시는 지우지 않는다.
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(`${ID}-`) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url), scope = new URL(self.registration.scope);
  if (e.request.method !== 'GET' || u.origin !== scope.origin || !u.pathname.startsWith(scope.pathname)) return;
  const path = u.pathname.slice(scope.pathname.length) || 'index.html';
  if (!FILES.includes(path)) return; // 목록에 없는 요청(로그인 응답 등)은 저장하지 않는다
  e.respondWith(caches.open(CACHE).then((c) => c.match(path)).then((r) => r || fetch(e.request)));
});
