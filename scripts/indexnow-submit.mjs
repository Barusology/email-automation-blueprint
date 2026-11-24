// Usage (after deploying): node scripts/indexnow-submit.mjs
// Needs Node 18+. Reads the live sitemap and tells Bing and other IndexNow engines about every URL.
const HOST = "emailpro.website";
const KEY = "47ed82d51f24434b855e1fcf5979a0f1";
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const SITEMAP = `https://${HOST}/sitemap.xml`;

const keyRes = await fetch(KEY_LOCATION);
const keyBody = (await keyRes.text()).trim();
if (keyRes.status !== 200 || keyBody !== KEY) {
  console.error(`Key file check failed: HTTP ${keyRes.status}, content "${keyBody.slice(0, 60)}". Deploy it first.`);
  process.exit(1);
}

const sitemapRes = await fetch(SITEMAP);
if (!sitemapRes.ok) {
  console.error(`Sitemap check failed: HTTP ${sitemapRes.status}. Deploy it first.`);
  process.exit(1);
}
const xml = await sitemapRes.text();
const urlList = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((match) => match[1]);
if (urlList.length === 0) {
  console.error("No URLs found in sitemap.");
  process.exit(1);
}

const res = await fetch("https://api.indexnow.org/IndexNow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: KEY_LOCATION, urlList }),
});
console.log(`Submitted ${urlList.length} URLs. IndexNow responded HTTP ${res.status} (200 or 202 = accepted).`);