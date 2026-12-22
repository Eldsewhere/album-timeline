// Service worker: makes the page installable and lets it open offline.
// The page, its scripts and its icons are fetched network first, so changes show at once; the last
// copy is used when offline. Covers come from the cache when seen before, and are refreshed behind.
const PREFIX = "album-timeline-";
const CACHE = PREFIX + "v13";
const SHELL = [
  "./", "index.html", "style.css", "albums.js", "genres.js", "vocals.js", "vocalists.js", "releases.js", "app.js", "manifest.webmanifest",
  "icon.svg", "icon-192.png", "icon-512.png", "apple-touch-icon.png",
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});

// Only this app's old caches: the other apps on eldsewhere.github.io share the same storage.
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function fetchAndKeep(cache, req, options) {
  const res = await fetch(req, options);
  if (res.status === 200) await cache.put(req, res.clone());
  return res;
}

async function cover(event) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(event.request);
  const fresh = fetchAndKeep(cache, event.request);
  if (!hit) return fresh;
  event.waitUntil(fresh.catch(() => {}));
  return hit;
}

async function page(req) {
  const cache = await caches.open(CACHE);
  try {
    return await fetchAndKeep(cache, req, { cache: "no-cache" });
  } catch (e) {
    return await cache.match(req, { ignoreSearch: true })
      || (req.mode === "navigate" && await cache.match("index.html"))
      || Response.error();
  }
}

self.addEventListener("fetch", event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  event.respondWith(url.pathname.includes("/covers/") ? cover(event) : page(req));
});
