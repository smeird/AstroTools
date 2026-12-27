// Only a user-initiated download populates storage. Never cache a navigation,
// an API response, a React server-component payload or a personal query string.
self.addEventListener("install", (event) =>
  event.waitUntil(self.skipWaiting()),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);
async function fallback(path) {
  const record = await caches.match("/offline-snapshot", {
    cacheName: "astrotools-index",
  });
  if (!record) return undefined;
  const snapshot = await record.json();
  if (
    typeof snapshot.name !== "string" ||
    !snapshot.name.startsWith("astrotools-field-")
  )
    return undefined;
  return caches.match(path, { cacheName: snapshot.name, ignoreVary: true });
}
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith("/api/") ||
    request.headers.has("RSC")
  )
    return;
  const navigation = request.mode === "navigate";
  if (
    !navigation &&
    !/^\/(?:_next\/static\/|targets\/|astrotools-|observatory\.|manifest\.|icon\.)/.test(
      url.pathname,
    )
  )
    return;
  event.respondWith(
    (async () => {
      try {
        const result = await fetch(request);
        if (result.status < 500) return result;
        return (await fallback(url.pathname)) ?? result;
      } catch {
        return (await fallback(url.pathname)) ?? Response.error();
      }
    })(),
  );
});
