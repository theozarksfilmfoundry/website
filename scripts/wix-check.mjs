// npm run wix:check
// Shows what this website can read from the Wix site, exactly as a visitor's browser would:
// how many events and news posts there are, and every Wix form with its ID. It also says
// which forms in src/data/forms.ts are still waiting for an ID. It changes nothing.
import { readFileSync } from "node:fs";
import { createClient, OAuthStrategy } from "@wix/sdk";
import { wixEventsV2 } from "@wix/events";
import { posts } from "@wix/blog";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const clientId = read("../src/wix/config.ts").match(/^export const WIX_CLIENT_ID[^=]*=\s*"([0-9a-f-]{36})"/m)?.[1];
if (!clientId) {
  console.error("No WIX_CLIENT_ID found in src/wix/config.ts.");
  process.exit(1);
}

let tokens = { accessToken: { value: "", expiresAt: 0 }, refreshToken: { value: "", role: "none" } };
const wix = createClient({
  modules: { wixEventsV2, posts },
  auth: OAuthStrategy({ clientId, tokenStorage: { getTokens: () => tokens, setTokens: (next) => (tokens = next) } }),
});

const section = (title) => console.log(`\n${title}\n${"-".repeat(title.length)}`);
let failed = false;
async function attempt(title, run) {
  section(title);
  try {
    await run();
  } catch (error) {
    failed = true;
    console.log(`  Could not read this from Wix: ${error?.message || JSON.stringify(error?.details ?? error).slice(0, 300)}`);
  }
}

console.log(`Wix Headless client ID: ${clientId}`);

await attempt("Events", async () => {
  for (const [label, statuses] of [["Upcoming", ["UPCOMING", "STARTED"]], ["Past", ["ENDED"]]]) {
    const res = await wix.wixEventsV2.queryEvents().in("status", statuses).ascending("dateAndTimeSettings.startDate").limit(100).find();
    console.log(`  ${label}: ${res.totalCount ?? res.items.length}`);
    if (label === "Upcoming") for (const e of res.items) console.log(`    - ${e.title}  (${e.dateAndTimeSettings?.formatted?.dateAndTime ?? "date to be announced"})  /events/${e.slug}`);
  }
});

await attempt("News posts (Wix Blog)", async () => {
  const res = await wix.posts.queryPosts().descending("firstPublishedDate").limit(5).find();
  console.log(`  Latest ${res.items.length}:`);
  for (const p of res.items) console.log(`    - ${p.title}  /news/${p.slug}`);
});

let wixForms = [];
await attempt("Forms in Wix", async () => {
  const res = await wix.fetchWithAuth("https://www.wixapis.com/form-schema-service/v4/forms?namespace=wix.form_app.form");
  if (!res.ok) throw new Error(`Wix answered ${res.status}`);
  wixForms = (await res.json()).forms ?? [];
  if (!wixForms.length) console.log("  None yet.");
  for (const f of wixForms) console.log(`  - ${f.name ?? "(unnamed)"}\n      ID: ${f.id}`);
});

section("Forms this website expects (src/data/forms.ts)");
const source = read("../src/data/forms.ts");
for (const [, key, id] of source.matchAll(/^\s{2}(\w+):\s*\{\s*wixFormId:\s*(null|"[^"]*")/gm)) {
  if (id === "null") console.log(`  - ${key}: NOT CONNECTED (visitors see an "email us" notice)`);
  else {
    const match = wixForms.find((f) => f.id === id.slice(1, -1));
    console.log(`  - ${key}: connected to ${match ? `"${match.name}"` : "an ID that is not in the list above. Check it."}`);
  }
}
console.log("\nTo connect a form: create it in the Wix dashboard, run this again, and paste its ID into src/data/forms.ts.\n");
process.exit(failed ? 1 : 0);
