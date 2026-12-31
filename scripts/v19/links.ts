/**
 * V_55: where the app's links lead. Links to the site itself are built from the page's own address or from `appUrl()` (the live
 * site), never written out, so none can point at a code page, a preview or a local server; and every path in the code is a page.
 */
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { appUrl } from "../../src/lib/app-url";
import { linkToSend } from "../../src/lib/page-lang";
import { PAST_EVENTS } from "../../src/lib/stories/past";
import { pastView } from "../../src/lib/stories/past-view";
import { appStoryPath, storyPath, storyUrl } from "../../src/lib/stories/link";
import { tellImage, tellPath } from "../../src/lib/tell/path";

const root = path.join(__dirname, "../..");
const files = (dir: string): string[] => readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));
const src = [...files("src"), ...files("public")].filter((f) => /\.(tsx?|css|js|json|svg|html|webmanifest)$/.test(f));

/* ---- no address of our own, or of a place where code lives, is written out. The two data sets of /long are credited where they are kept. */
const CREDIT = ["https://github.com/datasets/s-and-p-500", "https://github.com/datasets/gold-prices"];
const wrong: string[] = [];
for (const f of src) {
  const text = readFileSync(path.join(root, f), "utf8");
  for (const [u] of text.matchAll(/(?:https?:)?\/\/[\w.-]*(?:github\.(?:com|io|dev)|vercel\.(?:app|com)|netlify\.app|localhost|127\.0\.0\.1)[^\s"'`)<]*/g)) if (!CREDIT.includes(u)) wrong.push(`${f}: ${u}`);
}
assert.deepEqual(wrong, [], "links to the site itself come from appUrl() or the page's own address");

/* ---- the site's address: the owner's own setting, else Vercel's production address, never a preview's while there is one */
const KEYS = ["APP_URL", "VERCEL_PROJECT_PRODUCTION_URL", "VERCEL_URL"] as const;
const had = KEYS.map((k) => process.env[k]);
const withEnv = (...v: (string | undefined)[]) => {
  KEYS.forEach((k, i) => (v[i] ? (process.env[k] = v[i]) : delete process.env[k]));
  return appUrl();
};
assert.equal(withEnv(undefined, "live.example", "live-git-branch.example"), "https://live.example");
assert.equal(withEnv("https://own.example/", "live.example", "live-git-branch.example"), "https://own.example");
assert.equal(withEnv(), null, "unknown: no link is guessed");
withEnv(...had);

/* ---- every path in the code is a page, an address or a file */
const routes = files("src/app")
  .filter((f) => /\/(page|route)\.tsx?$|\/(manifest|robots|sitemap|opengraph-image|apple-icon)\.tsx?$/.test(f))
  .map((f) => f.replace(/^src\/app/, "").replace(/\/(page|route)\.tsx?$/, "").replace(/\/manifest\.ts$/, "/manifest.webmanifest").replace(/\/robots\.ts$/, "/robots.txt").replace(/\/sitemap\.ts$/, "/sitemap.xml").replace(/\.tsx$/, "") || "/")
  .map((r) => new RegExp(`^${r.replace(/[.]/g, "\\.").replace(/\[\.\.\.\w+\]/g, ".+").replace(/\[\w+\]/g, "[^/]+")}$`));
const leads = (p: string) => routes.some((r) => r.test(p)) || existsSync(path.join(root, "public", p)) || existsSync(path.join(root, "src/app", p));
const dead: string[] = [];
let n = 0;
for (const f of src.filter((x) => /\.tsx?$/.test(x))) {
  const text = readFileSync(path.join(root, f), "utf8");
  // href="/x", href={`/x/${y}`}, api("/api/x"), fetch("/api/x"), push("/x")
  for (const m of text.matchAll(/(?:href=\{?|href: ?|\b(?:api|fetch|push|replace|open|langHref|linkToSend)(?:<[^>(]*>)?\()\s*(["'`])(\/(?!\/)[^"'`\s]*)\1/g)) {
    const p = m[2].replace(/\$\{[^}]*\}/g, "x").replace(/[?#].*$/, "").replace(/(.)\/$/, "$1");
    n++;
    if (!leads(p)) dead.push(`${f}: ${m[2]}`);
  }
}
assert.ok(n > 80, `the search found the links (${n})`);
assert.deepEqual(dead, []);

/* ---- the source of a past event is a page a person can read, or its name. A tap must not open a feed of numbers or start a download. */
let named = 0;
for (const e of PAST_EVENTS) {
  const v = pastView({ id: e.id, different: "" });
  assert.ok(v.kind === "event" && !!v.source !== !!v.data, `${e.id}: a link or a name`);
  if (v.data) named++;
  else assert.doesNotMatch(v.source, /\/api\/|[?&_]format=|\.(csv|json|xml|ashx)\b/, e.id);
}
assert.ok(named > 0);

/* ---- what "Share" sends stands on the reader's own address, opens a page, and carries the text's language */
const at = "https://live.example";
for (const u of [storyUrl(at, "vn", "a~b", { pages: true, lang: "vi" }), storyUrl(at, "vn", "a~b", { pages: false }), storyUrl(at, "interests", "a", { pages: true }), at + linkToSend("/today", "vi"), at + storyPath("us", "x"), at + appStoryPath("us", "x"), at + tellPath("us", "x", "class"), at + tellImage("us", "x", "vi")]) {
  assert.equal(new URL(u).origin, at, u);
  assert.ok(leads(new URL(u).pathname), u);
}
console.log(`LINKS OK (${n} paths, ${routes.length} pages and addresses)`);
