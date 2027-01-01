import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const origin = process.env.PREVIEW_ORIGIN;
const secret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
delete process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
assert(/^https:\/\/jangidankit-[a-z0-9]+-iamjangidankit-gmailcoms-projects\.vercel\.app$/.test(origin),
  "Expected the verified preview origin");
assert(secret, "Set VERCEL_AUTOMATION_BYPASS_SECRET in GitHub Actions secrets. See .github/rulesets/README.md.");

const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce",
  });
  // Exchange the secret once, without following redirects. Browser navigation
  // uses the resulting cookie, never the bypass header on third-party requests.
  const auth = await page.request.get(origin, {
    maxRedirects: 0,
    headers: { "x-vercel-protection-bypass": secret, "x-vercel-set-bypass-cookie": "true" },
  });
  assert(auth.status() < 400, "Vercel rejected the automation secret");
  const errors = [];
  page.on("pageerror", error => errors.push(error.name));
  await page.goto(origin, { waitUntil: "domcontentloaded" });
  assert.equal(new URL(page.url()).origin, origin, "Preview requires Vercel authentication");
  const links = page.locator('a[href^="/work/"]');
  await links.first().waitFor();
  assert.equal(await links.count(), 4);
  await page.getByRole("button", { name: "TECH STACK" }).tap();
  await page.getByRole("region", { name: "Tech stack" }).waitFor();
  await page.getByRole("button", { name: "WORK", exact: true }).tap();
  await page.locator('img[src*="/previews/"]').first().evaluate(img => img.decode());
  const paths = await links.evaluateAll(items => items.map(link => link.pathname));
  for (const path of paths) {
    const response = await page.goto(origin + path, { waitUntil: "domcontentloaded" });
    assert.equal(response.status(), 200, path);
    await page.locator("article h1").waitFor();
    const image = page.locator("article img").first();
    await image.scrollIntoViewIfNeeded();
    await image.evaluate(img => img.decode());
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390, path);
    assert(!/X-Amz-Signature=/i.test(await response.text()), "Expiring URL found in article");
    console.log(path, "loaded with media. Vercel cache", response.headers()["x-vercel-cache"]);
  }
  await page.getByRole("link", { name: "Back to work" }).first().tap();
  await links.first().waitFor();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
