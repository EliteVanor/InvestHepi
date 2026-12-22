/**
 * V_33: the app opens without a network. This worker keeps on the device: the page ("/", the same for everyone),
 * its script and style files, and the glossary and day pages the reader opened (V_34, also the same for everyone; KEPT lists
 * which addresses). It never touches the API, story pages or anything signed in; the last
 * briefings are saved by the page itself (src/lib/offline.ts). With a network, the page always comes from the network.
 * To switch it off for everyone, replace this file with one whose "activate" calls registration.unregister().
 */
const PAGE = "ih-page-1";
const FILES = "ih-files-1";
const MAX_FILES = 120;
const READ = "ih-read-1";
const MAX_READ = 40;
const KEPT = [/^\/learn(?:\/[a-z0-9-]+)?$/, /^\/day\/(?:world|us|vn)$/];
const isFile = (u) => u.origin === self.location.origin && u.pathname.startsWith("/_next/static/");

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      // Only this worker's older caches: "ih-briefings-*" belongs to the page.
      for (const k of await caches.keys()) if (/^ih-(page|files|read)-/.test(k) && ![PAGE, FILES, READ].includes(k)) await caches.delete(k);
      await self.clients.claim();
    })(),
  ),
);

async function keepFile(url) {
  const c = await caches.open(FILES);
  const had = await c.match(url);
  if (had) return had;
  const res = await fetch(url);
  if (res.ok) {
    await c.put(url, res.clone());
    // The file names change with every release: the oldest go first.
    const keys = await c.keys();
    for (const k of keys.slice(0, Math.max(0, keys.length - MAX_FILES))) await c.delete(k);
  }
  return res;
}

async function page(req) {
  try {
    const res = await fetch(req);
    if (res.ok && !res.redirected) {
      const copy = res.clone();
      caches.open(PAGE).then((c) => c.put("/", copy)).catch(() => {});
    }
    return res;
  } catch (e) {
    const had = await (await caches.open(PAGE)).match("/", { ignoreVary: true });
    if (had) return had;
    throw e;
  }
}

/** A page that says the same to everyone: from the network, else as last read. */
async function readPage(req) {
  try {
    const res = await fetch(req);
    if (res.ok && !res.redirected) {
      const copy = res.clone();
      caches
        .open(READ)
        .then(async (c) => {
          await c.delete(req.url); // read again: the newest
          await c.put(req.url, copy);
          const keys = await c.keys();
          for (const k of keys.slice(0, Math.max(0, keys.length - MAX_READ))) await c.delete(k);
        })
        .catch(() => {});
    }
    return res;
  } catch (e) {
    const had = await (await caches.open(READ)).match(req.url, { ignoreVary: true });
    if (had) return had;
    throw e;
  }
}

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const u = new URL(e.request.url);
  if (e.request.mode === "navigate" && u.origin === self.location.origin && u.pathname === "/") e.respondWith(page(e.request));
  else if (e.request.mode === "navigate" && u.origin === self.location.origin && KEPT.some((k) => k.test(u.pathname))) e.respondWith(readPage(e.request));
  else if (isFile(u)) e.respondWith(keepFile(e.request.url).catch(() => fetch(e.request)));
});

// The first visit loaded its files before this worker ran: the page sends their addresses once.
self.addEventListener("message", (e) => {
  if (e.data?.type !== "keep" || !Array.isArray(e.data.urls)) return;
  const urls = e.data.urls.filter((u) => typeof u === "string" && isFile(new URL(u, self.location.origin))).slice(0, MAX_FILES);
  e.waitUntil(
    (async () => {
      await Promise.all(urls.map((u) => keepFile(u).catch(() => {})));
      const c = await caches.open(PAGE);
      if (!(await c.match("/"))) await fetch("/").then((r) => (r.ok && !r.redirected ? c.put("/", r) : undefined)).catch(() => {});
    })(),
  );
});
