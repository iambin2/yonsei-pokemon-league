// 알림만 맡는다. fetch를 가로채지 않으므로 캐시도, 배포 새로고침(version.json)과의 충돌도 없다.
// 같은 주소의 알림은 tag로 하나만 남는다(같은 공지를 고쳐 다시 알려도 쌓이지 않는다, 2026-11-22).
self.addEventListener("push", event => {
  // 구 GitHub Pages 도메인(iambin2.github.io)에서 남은 서비스 워커는 알림을 띄우지 않고 스스로 해제한다.
  if (self.location.hostname.endsWith(".github.io")) {
    event.waitUntil((async () => {
      const sub = await self.registration.pushManager.getSubscription().catch(() => null);
      if (sub) await sub.unsubscribe().catch(() => {});
      await self.registration.unregister().catch(() => {});
    })());
    return;
  }
  let payload;
  try {
    payload = event.data?.json();
  } catch {
    return;
  }
  const title = typeof payload?.title === "string" ? payload.title : "YPL 공지";
  const body = typeof payload?.body === "string" ? payload.body : "";
  const url = typeof payload?.url === "string" ? payload.url : "";
  event.waitUntil(self.registration.showNotification(title, { body, icon: "icon-192.png", tag: url || undefined, data: { url } }));
});

// 누르면 이미 열린 사이트 창이 있으면 그 창을 그 주소로 옮기고, 없을 때만 새 창을 연다(창이 알림마다 쌓이지 않게, 2026-11-22).
self.addEventListener("notificationclick", event => {
  event.notification.close();
  let target = self.registration.scope;
  try {
    const resolved = new URL(String(event.notification.data?.url || "."), self.registration.scope);
    if (resolved.origin === self.location.origin) target = resolved.href;
  } catch {
    target = self.registration.scope;
  }
  event.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const mine = open.find(client => client.url.startsWith(self.registration.scope));
    if (mine) {
      try { await mine.focus(); await mine.navigate(target); return; } catch { /* a window that cannot be moved: open a new one */ }
    }
    await self.clients.openWindow(target);
  })());
});
