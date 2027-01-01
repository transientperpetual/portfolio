// Browser-only lab samples. No analytics endpoint, cookies or session data required.
const { chromium } = require("playwright-core");
const { readFileSync } = require("node:fs");
const { join, dirname } = require("node:path");
const assert = require("node:assert/strict");

const base = process.argv[2] || "http://localhost:3000";
const articlePath = process.argv[3] || "/work/engineering-a-safer-crash-guard";
const vitals = readFileSync(join(dirname(require.resolve("web-vitals")), "web-vitals.iife.js"), "utf8");

async function measure(browser, mobile, article) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 3 : 1,
  });
  try {
    await page.addInitScript({ content: `${vitals}
      window.metrics = {};
      for (const name of ["CLS", "LCP", "INP", "TTFB", "FCP"]) {
        webVitals["on" + name](metric => {
          window.metrics[name] = Number(metric.value.toFixed(3));
        }, {reportAllChanges: true});
      }` });
    await page.goto(new URL(article ? articlePath : "/", base).href,
      { waitUntil: "domcontentloaded" });
    await page.locator(article ? "article h1" : 'ul[aria-label="Projects"]').waitFor();
    await page.waitForFunction(() => window.metrics.LCP !== undefined);
    if (article) {
      await page.locator("article h1").click();
    } else {
      await page.locator("canvas").first().waitFor();
      await page.getByRole("button", { name: "TECH STACK" }).click();
      await page.getByRole("region", { name: "Tech stack" }).waitFor();
      await page.getByRole("button", { name: "WORK", exact: true }).click();
    }
    await page.waitForTimeout(1000);
    const metrics = await page.evaluate(() => window.metrics);
    for (const key of ["LCP", "CLS", "INP"]) assert(Number.isFinite(metrics[key]), key);
    console.log(JSON.stringify({ device: mobile ? "phone" : "desktop", page: article ? "article" : "home", ...metrics }));
    if (process.env.GITHUB_ACTIONS) {
      assert(metrics.CLS <= 0.1, `Unexpected layout shift: ${metrics.CLS}`);
    }
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const mobile of [false, true]) {
      for (const article of [false, true]) await measure(browser, mobile, article);
    }
  } finally {
    await browser.close();
  }
})();
