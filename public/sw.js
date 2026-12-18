/* 지원금365 웹 푸시 전용 서비스워커.
 *
 * - fetch 가로채기·캐시 없음: 화면 이동과 RSC 요청은 브라우저가 그대로 처리한다.
 *   (옛 캐시가 App Router 이동을 막는 사고를 원천 차단)
 * - push: 새 지원금 오픈·마감 임박 알림을 띄운다.
 * - notificationclick: 이미 열린 탭이 있으면 포커스하고 알림의 주소로 이동한다.
 */
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING" || (event.data && event.data.type === "SKIP_WAITING")) {
    self.skipWaiting();
  }
});

self.addEventListener("push", (event) => {
  let payload = null;
  try {
    payload = event.data ? event.data.json() : null;
  } catch {
    payload = event.data ? { body: event.data.text() } : null;
  }
  const title = (payload && payload.title) || "지원금365";
  const options = {
    body: (payload && payload.body) || "새 지원금이 올라왔어요. 확인해 보세요.",
    icon: (payload && payload.icon) || "/icon-192.png",
    badge: (payload && payload.badge) || "/icon-192.png",
    tag: (payload && payload.tag) || "funding365",
    renotify: true,
    data: { url: (payload && payload.url) || "/" },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const url = data.url || "/";
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of windows) {
        if (client.url.indexOf(self.location.origin) === 0) {
          await client.focus();
          if (typeof client.navigate === "function") await client.navigate(url);
          return;
        }
      }
      await self.clients.openWindow(url);
    })(),
  );
});
