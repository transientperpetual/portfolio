const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({
      viewport: { width: 320, height: 700 },
      reducedMotion: "reduce",
    });
    const errors = [];
    const assets = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("request", (request) => {
      if (/\.(glb|hdr|wasm)$/.test(request.url())) assets.push(request.url());
    });
    await page.goto(process.argv[2] || "http://localhost:3000");
    const stills = page.locator('img[src*="/previews/"]');
    const motion = page.getByRole("button", { name: "Animated 3D previews" });
    const live = page.locator("canvas");
    await stills.nth(3).waitFor();
    await page.locator('button[aria-label="Animated 3D previews"][aria-pressed="false"]').waitFor();
    await page.keyboard.press("Tab");
    assert.equal(await page.locator(":focus").innerText(), "Skip to portfolio");
    await page.keyboard.press("Enter");
    for (const target of ["WORK", "TECH STACK", "ESSAYS", "Animated 3D previews"]) {
      await page.keyboard.press("Tab");
      const focused = page.locator(":focus");
      assert.equal(await focused.evaluate(el => el.ariaLabel || el.innerText), target);
      assert.notEqual(await focused.evaluate(el => getComputedStyle(el).outlineStyle), "none");
    }
    for (const width of [320, 360, 370, 390, 640, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      const box = await motion.boundingBox();
      assert(box.x + box.width <= width - 24);
    }
    assert.deepEqual(assets, []);
    assert.equal(await motion.getAttribute("aria-pressed"), "false");
    await page.keyboard.press("Space");
    await live.nth(3).waitFor();
    await page.keyboard.press("Enter");
    await stills.nth(3).waitFor();
    assert.equal(await live.count(), 0);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await live.nth(3).waitFor();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await stills.nth(3).waitFor();
    assert.deepEqual(errors, []);
    console.log("Keyboard, layout and motion preference checks passed");
  } finally {
    await browser.close();
  }
})();
