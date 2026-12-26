/* Make a Brand service worker.
 * - Pages: network first, so owners always get the latest version; the last copy is used only when offline.
 * - Built files under /assets/ have a unique name per build, so they are cached once and reused.
 * - Images, fonts and icons: cached and refreshed in the background.
 * - Anything on another domain (Supabase, payments, WhatsApp) and anything that isn't a GET is never touched.
 */
const VERSION = "mab-v2";
const SHELL = `${VERSION}-shell`;
const ASSETS = `${VERSION}-assets`;
const MEDIA = `${VERSION}-media`;
const PRECACHE = ["/", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png", "/logo.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(SHELL).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}

const isHtml = (res) => (res.headers.get("content-type") || "").includes("text/html");

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === "/sw.js") return;

  // Page loads: always try the network first.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(SHELL).then((c) => c.put("/", copy));
          }
          return res;
        })
        .catch(() => caches.match("/").then((r) => r || new Response("You are offline.", { status: 503 }))),
    );
    return;
  }

  // Hashed build files: cache first. Never store an HTML fallback page under an asset name.
  if (url.pathname.startsWith("/assets/")) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok && !isHtml(res)) {
              const copy = res.clone();
              caches.open(ASSETS).then((c) => c.put(req, copy)).then(() => trim(ASSETS, 120));
            }
            return res;
          }),
      ),
    );
    return;
  }

  // Images, icons and other static files: serve from cache, refresh in the background.
  if (/\.(png|jpe?g|webp|svg|gif|ico|woff2?)$/i.test(url.pathname) || url.pathname === "/manifest.webmanifest") {
    event.respondWith(
      caches.open(MEDIA).then(async (cache) => {
        const hit = await cache.match(req);
        const net = fetch(req)
          .then((res) => {
            if (res.ok && !isHtml(res)) cache.put(req, res.clone()).then(() => trim(MEDIA, 200));
            return res;
          })
          .catch(() => hit);
        return hit || net;
      }),
    );
  }
});
