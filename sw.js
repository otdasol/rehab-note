// 웹판(병원판)을 PC·폰에 '앱으로 설치'했을 때 인터넷이 끊겨도 화면이 열리게 한다.
// 같은 주소의 화면 파일(GET)만 담는다. 서버(AI·기관) 요청은 다른 주소라 건드리지 않고, 환자 기록은 여기 담기지 않는다(기록은 IndexedDB).
// 늘 새 파일을 먼저 받고, 못 받을 때만 담아 둔 것을 쓴다 — 올린 수정이 바로 보이게.
const C = "rehabnote-v1";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok) { const c = r.clone(); caches.open(C).then((x) => x.put(e.request, c)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || Response.error())));
});
