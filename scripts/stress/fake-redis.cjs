/**
 * V_41: a stand-in for Upstash that counts commands. It reads the values of a local file store (STORE_DIR of another server) and keeps writes in memory.
 *   node scripts/stress/fake-redis.cjs 9100 /path/to/store
 *   UPSTASH_REDIS_REST_URL=http://127.0.0.1:9100 UPSTASH_REDIS_REST_TOKEN=x npx next start -p 3114
 * GET /count answers the commands since the last time it was asked, by kind and key.
 */
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const [port, dir] = [Number(process.argv[2] ?? 9100), process.argv[3]];
const mem = new Map();
let seen = [];
const file = (k) => path.join(dir, k.replace(/[^a-z0-9_-]/gi, "_") + ".json");
const get = (k) => {
  if (mem.has(k)) return mem.get(k);
  try {
    return JSON.stringify(JSON.parse(fs.readFileSync(file(k), "utf8")));
  } catch {
    return null;
  }
};
function run([name, ...a]) {
  const op = String(name).toLowerCase();
  seen.push(`${op} ${op === "mget" ? `(${a.length})` : a[0]}`);
  if (op === "get") return get(a[0]);
  if (op === "mget") return a.map(get);
  if (op === "set") {
    const nx = a.slice(2).some((x) => String(x).toLowerCase() === "nx");
    if (nx && get(a[0]) !== null) return null;
    mem.set(a[0], typeof a[1] === "string" ? a[1] : JSON.stringify(a[1]));
    return "OK";
  }
  if (op === "incr" || op === "incrby") {
    const n = Number(get(a[0]) ?? 0) + Number(a[1] ?? 1);
    mem.set(a[0], String(n));
    return n;
  }
  if (op === "del") return a.filter((k) => mem.set(k, null)).length;
  return op === "expire" ? 1 : null;
}
// Upstash encodes strings (all but "OK") only when the request asks for it.
const base64 = (v) => (typeof v === "string" && v !== "OK" ? Buffer.from(v).toString("base64") : Array.isArray(v) ? v.map(base64) : v);
http
  .createServer((req, res) => {
    let body = "";
    req.on("data", (d) => (body += d));
    req.on("end", () => {
      res.setHeader("content-type", "application/json");
      const out = req.headers["upstash-encoding"] === "base64" ? base64 : (v) => v;
      if (req.url === "/count") {
        res.end(JSON.stringify(seen));
        seen = [];
        return;
      }
      const cmd = JSON.parse(body || "[]");
      const many = Array.isArray(cmd[0]);
      res.end(JSON.stringify(many ? cmd.map((c) => ({ result: out(run(c)) })) : { result: out(run(cmd)) }));
    });
  })
  .listen(port, "127.0.0.1", () => console.log("ready"));
