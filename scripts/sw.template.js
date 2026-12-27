const version = "macroprato-__BUILD__";
self.addEventListener("install", (e) =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(version);
      const page = await fetch("/", { cache: "reload" });
      if (!page.ok) throw Error("Página indisponível");
      const html = await page.clone().text();
      const urls = new Set([
        "__MEALS__",
        "/icon.svg?heart=2",
        "/launch.svg",
        "/logo-white.svg",
        "/apple-touch-icon.png?v=3",
        "/icon192.png?v=3",
        "/icon512.png?v=3",
        "/mealmate-maskable.png",
        "/mealmate-192.png",
        "/mealmate-512.png",
        "/manifest.webmanifest",
      ]);
      for (const [, url] of html.matchAll(
        /(?:href|src)="(\/_next\/static\/[^"]+)"/g,
      ))
        urls.add(url.replaceAll("&amp;", "&"));
      await cache.addAll([...urls]);
      await cache.put("/", page);
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("macroprato-") && key !== version)
          await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  const r = e.request,
    u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;
  if (r.mode === "navigate" && u.pathname === "/") {
    e.respondWith(fetch(r).catch(() => caches.match("/")));
    return;
  }
  if (!u.searchParams.has("_rsc"))
    e.respondWith(
      (async () => {
        const c = await caches.open(version);
        const hit = await c.match(r);
        if (hit) return hit;
        const res = await fetch(r);
        if (res.ok && u.pathname.startsWith("/_next/static/"))
          await c.put(r, res.clone());
        return res;
      })(),
    );
});
