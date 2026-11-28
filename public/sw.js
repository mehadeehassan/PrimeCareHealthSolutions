// Retire stale browser registrations from older app builds. This app does not
// use a service worker, so avoid installing caches or intercepting requests.
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.registration.unregister());
});
