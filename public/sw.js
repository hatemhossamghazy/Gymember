const CACHE_NAME = "gymverse-shell-v3";
const CORE_ROUTES = [
  "/",
  "/workout/",
  "/workout/session/",
  "/plans/",
  "/plans/detail/",
  "/exercises/",
  "/exercises/detail/",
  "/progress/",
  "/offline.html",
  "/manifest.webmanifest",
  "/data/exercises.json",
  "/data/workout-plans.json",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png",
  "/apple-touch-icon.png",
  "/exercises/bench-press/",
  "/exercises/incline-press/",
  "/exercises/cable-fly/",
  "/exercises/lat-pulldown/",
  "/exercises/seated-row/",
  "/exercises/lateral-raise/",
  "/exercises/back-squat/",
  "/exercises/romanian-deadlift/",
  "/exercises/leg-press/",
  "/exercises/calf-raise/",
  "/plans/upper-lower-demo/",
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const assets = new Set(CORE_ROUTES);
    for (const route of CORE_ROUTES.filter((item) => item.endsWith("/"))) {
      for (const payload of ["index.txt", "__next._full.txt", "__next._tree.txt"]) {
        assets.add(`${route}${payload}`);
      }
      try {
        const response = await fetch(route);
        if (!response.ok) continue;
        await cache.put(route, response.clone());
        const html = await response.text();
        for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
          const asset = match[1];
          if (asset.startsWith("/_next/static/") || asset.startsWith("/data/")) assets.add(asset);
        }
      } catch {
        // A route that cannot be fetched is skipped; offline startup still falls back gracefully.
      }
    }
    try {
      const response = await fetch("/data/exercises.json");
      if (response.ok) {
        const catalogResponse = response.clone();
        const exercises = await response.json();
        await cache.put("/data/exercises.json", catalogResponse);
        for (const exercise of exercises) {
          if (typeof exercise?.id === "string") {
            assets.add(`/exercises/${encodeURIComponent(exercise.id)}/`);
          }
        }
      }
    } catch {
      // The exercise routes are optional if the catalog cannot be fetched during installation.
    }
    await Promise.all([...assets].map(async (asset) => {
      try {
        const response = await fetch(asset);
        if (response.ok) await cache.put(asset, response);
      } catch {
        // Optional assets are fetched again on the next successful visit.
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith("gymverse-") && key !== CACHE_NAME).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const path = url.pathname.endsWith("/") || /\.[a-z0-9]+$/i.test(url.pathname)
        ? url.pathname
        : `${url.pathname}/`;
      const key = `${path}${url.search ? url.search : ""}`;
      try {
        const response = await fetch(request);
        if (response.ok) {
          await cache.put(path, response.clone());
          return response;
        }
      } catch {
        const cached = await cache.match(key) || await cache.match(path) || await cache.match(url.pathname);
        if (cached) return cached;
        return (await cache.match("/offline.html")) || Response.error();
      }
      return (await cache.match(path)) || (await cache.match(url.pathname)) || (await cache.match("/offline.html")) || Response.error();
    })());
    return;
  }

  const isRscRequest = request.headers.get("RSC") === "1";
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/data/") ||
    url.pathname.endsWith(".txt") ||
    isRscRequest
  ) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const routePath = url.pathname.endsWith("/index.txt")
        ? url.pathname.slice(0, -"index.txt".length)
        : url.pathname.replace(/\.txt$/, "").replace(/\/?$/, "/");
      const cached = await cache.match(request) ||
        (isRscRequest ? await cache.match(`${routePath}index.txt`) : null) ||
        (isRscRequest ? await cache.match(`${routePath}__next._full.txt`) : null);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok && request.method === "GET") await cache.put(request, response.clone());
        return response;
      } catch {
        return (await cache.match(`${routePath}index.txt`)) ||
          (await cache.match(`${routePath}__next._full.txt`)) ||
          Response.error();
      }
    })());
  }
});
