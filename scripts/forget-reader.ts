/**
 * Delete a reader's account and everything stored for it, as the privacy page promises after an email from that address:
 *   npx tsx scripts/forget-reader.ts reader@example.com          says what would be deleted
 *   npx tsx scripts/forget-reader.ts reader@example.com --yes    deletes it
 * It needs the live site's settings in the environment: KV_REST_API_URL and KV_REST_API_TOKEN (Vercel > Storage > the database), OWNER_EMAIL
 * and the three AUTH_ settings. Without them it looks at the local files. A reader who opens the site again while still signed in gets a new,
 * empty account.
 */
import { forgetReader } from "../src/lib/forget";
import { multiUser } from "../src/lib/mode";
import { storeKind } from "../src/lib/store";

const email = process.argv.slice(2).find((a) => !a.startsWith("--")) ?? "";
const really = process.argv.includes("--yes");

void (async () => {
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("Usage: npx tsx scripts/forget-reader.ts <email> [--yes]");
  if (storeKind === "redis" && (!multiUser() || !process.env.OWNER_EMAIL)) throw new Error("Set OWNER_EMAIL, AUTH_SECRET, AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET as on the live site: without them this cannot tell the owner's account from a reader's.");
  const r = await forgetReader(email, really);
  console.log(`${storeKind === "redis" ? "The database" : "Local files (no database is set)"}: ${r.known ? "this account exists" : "no account with this address"}.`);
  for (const k of r.keys) console.log(`  ${really ? "deleted" : "would delete"}  ${k}`);
  for (const k of r.lists) console.log(`  ${really ? "taken out of" : "would be taken out of"}  ${k}`);
  if (r.known && r.sharedSet) console.log("  Somebody else follows the same list (or it is the default one), so its briefings stay.");
  if (!really && (r.keys.length || r.lists.length)) console.log("Nothing was deleted. Add --yes to delete.");
})().catch((e) => {
  console.error((e as Error).message);
  process.exit(1);
});
