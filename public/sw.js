/**
 * V_33: the app opens without a network. This worker keeps on the device: the page ("/", the same for everyone),
 * its script and style files, and the pages for beginners, the glossary and the day pages the reader opened (also the same for
 * everyone; KEPT lists which addresses). It never touches the API, story pages or anything signed in; the last
 * briefings are saved by the page itself (src/lib/offline.ts). With a network, the page always comes from the network.
 * To switch it off for everyone, replace this file with one whose "activate" calls registration.unregister().
 */
const PAGE = "ih-page-1";
const FILES = "ih-files-1";
const MAX_FILES = 120;
const READ = "ih-read-1";
const MAX_READ = 40;
const KEPT = [/^\/(?:start|safe|long|today|week|search|how)$/, /^\/learn(?:\/[a-z0-9-]+)?$/, /^\/day\/(?:world|us|vn|\d{4}-\d\d-\d\d)$/];
/** The long view, the next 24 hours and the search write every choice into their address, but the page is the same one: one copy a language, whatever was picked. */
const keptAs = (href) => {
  const u = new URL(href);
  if (!["/long", "/today", "/search"].includes(u.pathname)) return href;
  const lang = u.searchParams.get("lang");
  return u.origin + u.pathname + (lang ? "?lang=" + encodeURIComponent(lang) : "");
};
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

async function keepRead(url, res) {
  // First all of it, then the exchange: a network that drops halfway must not cost the reader the copy they had (V_41).
  const whole = new Response(await res.arrayBuffer(), { status: res.status, headers: res.headers });
  const c = await caches.open(READ);
  const had = await c.keys();
  if (had.length && had[had.length - 1].url !== url) await c.delete(url); // read again: the newest
  await c.put(url, whole);
  const keys = await c.keys();
  for (const k of keys.slice(0, Math.max(0, keys.length - MAX_READ))) await c.delete(k);
}

/** A page that says the same to everyone: from the network, else as last read. */
async function readPage(req) {
  try {
    const res = await fetch(req);
    if (res.ok && !res.redirected) keepRead(keptAs(req.url), res.clone()).catch(() => {});
    return res;
  } catch (e) {
    const c = await caches.open(READ);
    const url = keptAs(req.url);
    // Opened without a language, its address gets one with the first choice: then that copy.
    const had = (await c.match(url, { ignoreVary: true })) || (url !== req.url && (await c.match(url.split("?")[0], { ignoreVary: true })));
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

// The first visit loaded its files, and perhaps a page to keep, before this worker ran: the page sends their addresses once. A page already kept is not asked for again.
self.addEventListener("message", (e) => {
  if (e.data?.type !== "keep" || !Array.isArray(e.data.urls)) return;
  const urls = e.data.urls.filter((u) => typeof u === "string" && isFile(new URL(u, self.location.origin))).slice(0, MAX_FILES);
  const own = typeof e.data.page === "string" ? new URL(e.data.page, self.location.origin) : null;
  e.waitUntil(
    (async () => {
      await Promise.all(urls.map((u) => keepFile(u).catch(() => {})));
      if (own && own.origin === self.location.origin && KEPT.some((k) => k.test(own.pathname)) && !(await (await caches.open(READ)).match(keptAs(own.href), { ignoreVary: true }))) await fetch(own.href).then((r) => (r.ok && !r.redirected ? keepRead(keptAs(own.href), r) : undefined)).catch(() => {});
      const c = await caches.open(PAGE);
      if (!(await c.match("/"))) await fetch("/").then((r) => (r.ok && !r.redirected ? c.put("/", r) : undefined)).catch(() => {});
    })(),
  );
});
