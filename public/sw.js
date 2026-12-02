/*
 * 홈 화면에 추가(앱 설치)를 브라우저가 제안할 수 있게 하는 최소 서비스 워커(2026-12-02).
 * 요청을 가로채거나 저장하지 않는다(fetch 처리 없음) — 사이트·견적 문서·관리자는 지금과 똑같이 네트워크로 받는다.
 * 나중에 캐시를 넣을 때는 고객 문서(?t=)·관리자·API 응답을 저장하지 않도록 따로 검토할 것.
 */
self.addEventListener('install', () => {
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(self.clients.claim());
});
