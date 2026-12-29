/**
 * V_41: follows every link a search engine would, from the front page and the sitemap, and (V_55) every picture and icon a page or a
 * shared link shows, on a local build:
 *   node scripts/stress/crawl.cjs http://localhost:3114 [http://127.0.0.1:9100]
 * With the second address (fake-redis.cjs) it also counts database commands. It fails on a dead link, on a link to a place where
 * code or a preview lives instead of the site, and on a set of addresses that never ends.
 */
const base = process.argv[2] ?? "http://localhost:3112";
const redis = process.argv[3];
if (!/^http:\/\/(localhost|127\.0\.0\.1):/.test(base)) throw new Error("local builds only");
const MOST = 6000;
(async () => {
  const robots = await (await fetch(`${base}/robots.txt`)).text();
  const closed = [...robots.matchAll(/^Disallow:\s*(\S+)/gim)].map((m) => m[1]);
  const map = await (await fetch(`${base}/sitemap.xml`)).text();
  // A local build names the public address in its own links.
  const site = map.match(/<loc>(https?:\/\/[^/<]+)/)?.[1];
  const seen = new Set(["/"]);
  const from = new Map();
  const left = ["/"];
  const dead = [];
  const outside = new Map();
  const CODE = /(^|\.)(github\.(com|io|dev)|vercel\.(app|com)|localhost|127\.0\.0\.1)$/;
  const CREDIT = /^https:\/\/github\.com\/datasets\//;
  const add = (href, where) => {
    let u;
    try {
      u = new URL(href.replace(/&amp;/g, "&"), base + where);
    } catch {
      return;
    }
    if (u.origin !== base && u.origin !== site) {
      if (!outside.has(u.origin)) outside.set(u.origin, where);
      if (CODE.test(u.hostname) && !CREDIT.test(u.href)) dead.push(`WRONG PLACE ${u.href} (from ${where})`);
      return;
    }
    const p = u.pathname + u.search;
    if (seen.has(p) || closed.some((c) => p.startsWith(c)) || seen.size >= MOST) return;
    seen.add(p);
    from.set(p, where);
    left.push(p);
  };
  for (const m of map.matchAll(/<loc>([^<]+)<\/loc>|hreflang="[^"]+" href="([^"]+)"/g)) add(m[1] ?? m[2], "/sitemap.xml");
  const listed = seen.size;
  if (redis) await fetch(`${redis}/count`);
  const kinds = {};
  let bytes = 0;
  const t = Date.now();
  await Promise.all(
    Array.from({ length: 8 }, async () => {
      for (;;) {
        const p = left.shift();
        if (!p) {
          await new Promise((r) => setTimeout(r, 400));
          if (!left.length) return;
          continue;
        }
        const res = await fetch(base + p, { redirect: "manual", headers: { "x-real-ip": `10.9.${seen.size & 255}.${left.length & 255}` } }).catch((e) => ({ status: e.message, headers: new Headers(), text: async () => "" }));
        const body = await res.text();
        bytes += body.length;
        const kind = p.split(/[?]/)[0].split("/").slice(0, 2).join("/") || "/";
        kinds[kind] = (kinds[kind] ?? 0) + 1;
        if (res.status >= 400 || typeof res.status === "string") dead.push(`${res.status} ${p} (from ${from.get(p)})`);
        if (res.headers.get("location")) add(res.headers.get("location"), p);
        if (/html/.test(res.headers.get("content-type") ?? "") && !/<meta name="robots" content="[^"]*nofollow/.test(body)) for (const m of body.matchAll(/<a\b([^>]*)>/g)) if (!/rel="[^"]*nofollow/.test(m[1])) add(m[1].match(/href="([^"#]+)/)?.[1] ?? "#", p);
        if (/html/.test(res.headers.get("content-type") ?? "")) {
          for (const m of body.matchAll(/<meta (?:property|name)="(?:og:image|og:url|twitter:image)" content="([^"]+)"/g)) add(m[1], p);
          for (const m of body.matchAll(/<link rel="(?:canonical|manifest|icon|apple-touch-icon)" href="([^"]+)"/g)) add(m[1], p);
          for (const m of body.matchAll(/<img\b[^>]*\bsrc="(?!data:)([^"]+)"/g)) add(m[1], p);
        }
        for (const m of body.matchAll(/<link rel="alternate" hrefLang="[^"]+" href="([^"]+)"/gi)) add(m[1], p);
      }
    }),
  );
  console.log(`${seen.size} addresses (${listed} listed), ${(bytes / 1e6).toFixed(1)} MB, ${Math.round((Date.now() - t) / 1000)} s`, kinds);
  if (redis) {
    const cmds = await (await fetch(`${redis}/count`)).json();
    const by = {};
    for (const c of cmds) by[c.split(":")[0]] = (by[c.split(":")[0]] ?? 0) + 1;
    console.log(`${cmds.length} database commands`, by);
  }
  console.log(`${outside.size} other sites linked`, process.env.OUTSIDE ? [...outside].map(([o, w]) => `${o} (${w})`).join("\n") : "");
  for (const d of dead.slice(0, 30)) console.log("  DEAD", d);
  if (seen.size >= MOST) console.log("  ENDLESS: more than", MOST);
  process.exit(dead.length || seen.size >= MOST ? 1 : 0);
})();
