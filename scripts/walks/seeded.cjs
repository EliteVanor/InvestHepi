/**
 * Stops a browser check on old made-up stories (V_55). A briefing over a day old is not "today's list": the page shows headlines and hides
 * "next story", so a walk fails where the app is right, and a scan passes without having seen a story card.
 */
exports.seeded = async (base) => {
  const { digest } = await (await fetch(`${base}/api/digest?section=world`)).json();
  const hours = (Date.now() - Date.parse(digest?.generatedAt)) / 3600_000;
  if (digest?.stories?.length && hours < 20) return;
  console.error(`The made-up stories of ${base} are ${digest?.stories?.length ? `${Math.round(hours)} hours old` : "missing"}: run scripts/walks/seed.mjs on its STORE_DIR, then start the server again.`);
  process.exit(1);
};
