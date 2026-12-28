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
        "/mealmate-tab.svg?v=12",
        "/mealmate-tab.png?v=12",

        "/logo-white.svg",
        "/apple-touch-icon.png?v=11",
        "/icon192.png?v=14",
        "/icon512.png?v=14",
        "__INSTALL_ICONS__",
        "/manifest.webmanifest",
      ]);
      for (const [, url] of html.matchAll(
        /(?:href|src)="(\/_next\/static\/[^"]+)"/g,
      ))
        urls.add(url.replaceAll("&amp;", "&"));
      await cache.addAll([...urls]);
      // A missing optional starter catalog must not prevent offline planning.
      await Promise.allSettled(
        ["/products.json", "__SCANNER__"]
          .filter((url) => !urls.has(url))
          .map((url) => cache.add(new Request(url, { cache: "reload" }))),
      );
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
  // Always let the installed PWA discover current shell colors and icons.
  if (u.pathname === "/manifest.webmanifest") {
    e.respondWith(
      (async () => {
        const cache = await caches.open(version);
        try {
          const fresh = await fetch(r, { cache: "no-store" });
          if (fresh.ok && (await fresh.clone().json()).icons) {
            await cache.put("/manifest.webmanifest", fresh.clone());
            return fresh;
          }
        } catch {
          /* Offline or an invalid response. */
        }
        return (await cache.match("/manifest.webmanifest")) || Response.error();
      })(),
    );
    return;
  }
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
