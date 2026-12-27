/// <reference lib="webworker" />
import { clientsClaim } from 'workbox-core';
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: (string | { url: string; revision: string | null })[] };

self.skipWaiting();
clientsClaim();
cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html'), { denylist: [/^\/api\//] }));

/* A picture shared to PassVault from another app. It stays in this browser until the scanner reads it. */
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'POST' || url.pathname !== '/scan') return;
  event.respondWith((async () => {
    const file = (await event.request.formData()).get('image');
    if (file instanceof File) await (await caches.open('shared')).put('/shared-image', new Response(file));
    return Response.redirect('/scan?shared=1', 303);
  })());
});

self.addEventListener('push', (event) => {
  let m: { title?: string; body?: string; url?: string; tag?: string; urgent?: boolean } = {};
  try { m = event.data?.json() ?? {}; } catch { /* shown with the default text */ }
  event.waitUntil(self.registration.showNotification(m.title ?? 'PassVault', { body: m.body, tag: m.tag, data: { url: m.url ?? '/dashboard' }, icon: '/icon-192.png', badge: '/badge-96.png', requireInteraction: Boolean(m.urgent) }));
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url ?? '/dashboard', self.location.origin);
  if (url.origin !== self.location.origin) return;
  event.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const app = open.find((c) => new URL(c.url).pathname.startsWith('/dashboard')) ?? open[0];
    if (!app) return self.clients.openWindow(url.href);
    await app.focus().catch(() => { /* some browsers refuse, and the move below still helps */ });
    // The open app moves there itself, so an unlocked vault stays unlocked.
    app.postMessage({ go: url.pathname + url.search });
  })());
});
