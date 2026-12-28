// Keeps a copy of the game on the device so it opens with no connection.
// The page itself comes from the network when there is one, so updates show up on the next visit. Everything else comes
// from the copy. If you change a font, an icon or the manifest, raise VERSION so devices fetch the new files.
const VERSION = "waveover-1";
const FILES = ["./", "manifest.json", "icon.svg", "icon-180.png", "icon-512.png", "fonts/inter.woff2", "fonts/space-grotesk.woff2"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("waveover-") && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  if (req.mode === "navigate") e.respondWith(page(e));
  else e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
// the newest page, or the saved one when the network fails or takes over 3 seconds
async function page(e) {
  const cache = await caches.open(VERSION);
  const fresh = fetch(e.request).then(async res => {
    if (!res.ok) throw new Error("bad response");
    await cache.put("./", res.clone());
    return res;
  });
  e.waitUntil(fresh.catch(() => {}));
  const saved = await cache.match("./");
  if (!saved) return fresh;
  const slow = new Promise((_, no) => setTimeout(no, 3000));
  return Promise.race([fresh, slow]).catch(() => saved);
}
