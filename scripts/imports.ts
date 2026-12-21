/**
 * Test helper: which local modules a source file loads at run time (type-only imports are erased at build
 * time and don't count). Used by the import-cycle and first-load checks. Not a suite.
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

export const SRC = path.join(__dirname, "../src");

export function files(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = path.join(dir, n);
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(n) ? [p] : [];
  });
}

function resolve(from: string, spec: string): string | null {
  const base = spec.startsWith("@/") ? path.join(SRC, spec.slice(2)) : spec.startsWith(".") ? path.resolve(path.dirname(from), spec) : null;
  if (!base) return null; // a package
  for (const c of [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts"), path.join(base, "index.tsx")]) if (existsSync(c) && statSync(c).isFile()) return c;
  return null;
}

/** Local modules a file loads at run time: value imports, re-exports of values and, unless `dynamic` is false, awaited `import()` calls. */
export function runtimeImports(file: string, text: string, dynamic = true): string[] {
  const out = new Set<string>();
  const add = (spec: string) => {
    const r = resolve(file, spec);
    if (r) out.add(r);
  };
  for (const m of text.matchAll(/^\s*(import|export)\s+([^;]*?)\s+from\s+["']([^"']+)["']/gms)) {
    const clause = m[2].trim();
    if (/^type\s/.test(clause)) continue; // import type / export type
    const named = clause.match(/\{([^}]*)\}/);
    const onlyTypes = named && !clause.replace(named[0], "").replace(/,/g, "").trim() && named[1].split(",").map((s) => s.trim()).filter(Boolean).every((s) => s.startsWith("type "));
    if (onlyTypes) continue;
    add(m[3]);
  }
  for (const m of text.matchAll(/^\s*import\s+["']([^"']+)["']/gm)) add(m[1]); // side-effect import
  if (dynamic) for (const m of text.matchAll(/await\s+import\(\s*["']([^"']+)["']\s*\)/g)) add(m[1]);
  return [...out];
}

/** Every local module that comes with `entry` through static imports: what a browser downloads with it. */
export function staticClosure(entry: string): Set<string> {
  const seen = new Set<string>();
  const todo = [entry];
  for (let f = todo.pop(); f; f = todo.pop()) {
    if (seen.has(f)) continue;
    seen.add(f);
    // A server action file ("use server") reaches the browser as a stub, never as code.
    const text = readFileSync(f, "utf8");
    if (!/^\s*["']use server["']/.test(text)) todo.push(...runtimeImports(f, text, false));
  }
  return seen;
}
