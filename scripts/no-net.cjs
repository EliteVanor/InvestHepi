/**
 * Loaded before every suite and v19 part (pool.ts): no test reaches a real service. A request that no mock took fails, and so does
 * the run, with the addresses. V_55: one part put the real `fetch` back while the code under test was still asking, so every
 * run, CI's too, sent requests to Yahoo and Eastmoney, and waited for them.
 */
const real = globalThis.fetch;
const asked = new Set();
globalThis.fetch = (input, init) => {
  const u = new URL(String(input instanceof Request ? input.url : input));
  if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(u.hostname)) return real(input, init);
  asked.add(u.origin + u.pathname);
  return Promise.reject(new Error(`tests have no network: ${u.hostname}`));
};
process.on("exit", () => {
  if (!asked.size) return;
  process.exitCode = 1;
  console.error(`NETWORK: a test asked a real service (mock fetch, and keep it mocked until the work ends):\n  ${[...asked].join("\n  ")}`);
});
