// Usage: node scripts/scan-for-ad-networks.mjs
// Needs Node 18+. Run it BEFORE and AFTER you remove the ad scripts.
// It reads your sitemap, fetches every page, and reports:
//   1. ad-network names found in the HTML or in inline scripts
//   2. every third-party script host loaded by each page (review unknown ones yourself)
//   3. the same checks inside your Google Tag Manager container (ads are often injected there)
// Limits: it only sees what the server sends. Scripts that load other scripts at runtime may not show,
// so also test in a private browser window on phone and desktop.

const SITE = "https://emailpro.website";
const GTM_ID = "GTM-WMBQL8TV";
const NAMES = /monetag|adsterra|popunder|pop-under|onclickads|ezoic|propeller|pop_?cash|popads|clickadu|nap5k|bauval|abscloud/i;

async function get(url) {
  const r = await fetch(url, { redirect: "manual", headers: { "user-agent": "Mozilla/5.0 ad-scan" } });
  return { status: r.status, location: r.headers.get("location"), text: await r.text() };
}

const hostOf = (u) => { try { return new URL(u, SITE).host; } catch { return null; } };
const sitemap = await get(`${SITE}/sitemap.xml`);
const urls = [...sitemap.text.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
if (!urls.length) urls.push(`${SITE}/`);

let problems = 0;
for (const url of urls) {
  const page = await get(url);
  if (page.status >= 300 && page.status < 400) { console.log(`REDIRECT ${url} -> ${page.location}`); continue; }
  const hosts = new Set();
  for (const m of page.text.matchAll(/<script[^>]+src=["']([^"']+)["']/gi)) {
    const h = hostOf(m[1]);
    if (h && h !== new URL(SITE).host) hosts.add(h);
  }
  const hits = page.text.match(new RegExp(NAMES, "gi")) || [];
  if (hits.length) problems++;
  console.log(`${hits.length ? "FOUND  " : "ok     "} ${url}`);
  if (hits.length) console.log(`         names: ${[...new Set(hits.map((h) => h.toLowerCase()))].join(", ")}`);
  if (hosts.size) console.log(`         third-party script hosts: ${[...hosts].join(", ")}`);
}

let gtm = { status: "network error", text: "" };
try { gtm = await get(`https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`); } catch (e) { /* handled below */ }
if (gtm.status === 200) {
  const hits = gtm.text.match(new RegExp(NAMES, "gi")) || [];
  const hosts = new Set([...gtm.text.matchAll(/https?:\\?\/\\?\/([a-z0-9.-]+\.[a-z]{2,})/gi)].map((m) => m[1].toLowerCase()));
  console.log(`\nGTM ${GTM_ID}: ${hits.length ? "FOUND " + [...new Set(hits.map((h) => h.toLowerCase()))].join(", ") : "no ad-network names"}`);
  console.log(`hosts referenced in the container: ${[...hosts].join(", ")}`);
  if (hits.length) problems++;
} else {
  console.log(`\nCould not read GTM container (HTTP ${gtm.status}). Open tagmanager.google.com and check every tag and trigger by hand.`);
}

console.log(problems ? `\n${problems} place(s) still reference an ad network. Remove them, redeploy, run again.` : "\nNo ad-network names found. Now test in a private window on phone and desktop for redirects.");
