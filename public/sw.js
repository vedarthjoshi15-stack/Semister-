// Only public shells and immutable assets. Account data always uses the network.
const prefix = "semester-public-";
const version = prefix + "6";
const pages = ["/", "/nmiet"];
const assets = [
  "/mark.svg",
  "/fonts/PlaywriteNZGuides-Regular.ttf",
  "/semester-192.png",
  "/semester-512.png",
  "/manifest.webmanifest",
];
async function warm() {
  const cache = await caches.open(version);
  for (const page of pages) {
    const response = await fetch(page, {
      credentials: "omit",
      cache: "reload",
    });
    if (
      !response.ok ||
      response.redirected ||
      !response.headers.get("content-type")?.includes("text/html")
    )
      throw Error("Shell unavailable");
    const html = await response.clone().text();
    const paths = new Set(
      [
        ...html.matchAll(
          /(?:src|href)="(\/_next\/static\/[^"]+\.(?:js|css)(?:\?[^"]*)?)"/g,
        ),
      ].map((m) => m[1].replaceAll("&amp;", "&")),
    );
    await cache.addAll(
      [...paths].map((p) => new Request(p, { credentials: "omit" })),
    );
    await cache.put(page, response);
  }
  await cache.addAll(assets);
}
self.addEventListener("install", (e) => e.waitUntil(warm()));
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith(prefix) && k !== version) await caches.delete(k);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  const r = e.request,
    u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== self.location.origin) return;
  if (r.mode === "navigate" && pages.includes(u.pathname)) {
    e.respondWith(
      fetch(r).catch(
        async () => (await caches.match(u.pathname)) || Response.error(),
      ),
    );
  } else if (
    u.pathname.startsWith("/_next/static/") ||
    assets.includes(u.pathname)
  ) {
    e.respondWith(caches.match(r).then((hit) => hit || fetch(r)));
  }
});
