const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");

const url = process.argv[2] || "http://localhost:3000/";
const widths = [
  320, 360, 368, 390, 480, 600, 639, 640, 720, 768,
  820, 900, 1023, 1024, 1060, 1100, 1152, 1200, 1440,
];

async function check(browser, fallback) {
  // Start wide to load all four models, then exercise resizing the mounted cards.
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  if (fallback) {
    await page.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type === "webgl2" ? null : getContext.call(this, type, ...args);
      };
    });
  }

  await page.goto(url);
  const grid = page.getByRole("list", { name: "Projects" });
  const media = grid.locator(fallback ? "img" : "canvas");
  await media.nth(3).waitFor();
  // The canvas mounts before its first draw. Resizing early can pause a
  // newly offscreen canvas while its still is correctly covering it.
  if (!fallback) await grid.locator("img").first().waitFor({ state: "detached" });
  if (fallback) await media.evaluateAll((images) => Promise.all(images.map((img) => img.decode())));

  for (const width of widths) {
    if (process.env.GITHUB_ACTIONS) console.log(fallback ? "Still" : "WebGL", width);
    await page.setViewportSize({ width, height: 900 });
    // Fiber updates the canvas on the next resize observation.
    await page.waitForFunction(() => {
      const media = document.querySelectorAll('ul[aria-label="Projects"] :is(canvas, img)');
      return media.length === 4 && [...media].every((el) => {
        const { width, height } = el.getBoundingClientRect();
        const cardWidth = el.closest("li").getBoundingClientRect().width;
        return width > 0 && Math.abs(width - cardWidth) < 1 && Math.abs(width * 0.75 - height) < 1;
      });
    }, null, { polling: 100, timeout: process.env.GITHUB_ACTIONS ? 30000 : 3000 });

    const result = await grid.evaluate((list) => {
      const rect = (element) => element.getBoundingClientRect().toJSON();
      return {
        overflow: document.documentElement.scrollWidth - innerWidth,
        cards: [...list.children].map((card) => ({
          frame: rect(card.querySelector("canvas, img")),
          link: rect(card.querySelector("a")),
        })),
      };
    });
    const { cards, overflow } = result;
    const columns = width >= 1024 ? 3 : width >= 640 ? 2 : 1;
    assert.equal(overflow, 0, `Horizontal overflow at ${width}px`);
    assert.equal(cards.filter((card) => card.frame.top === cards[0].frame.top).length, columns);
    for (const [index, { frame, link }] of cards.entries()) {
      assert(frame.left >= 24 && frame.right <= width - 24, `Gutters at ${width}px`);
      assert(frame.width <= 320 && frame.width >= 272);
      assert(link.top >= frame.bottom && link.height >= 44, `Caption at ${width}px`);
      if (index >= columns) assert(frame.top > cards[index - columns].link.bottom);
      if (index % columns) assert(frame.left > cards[index - 1].frame.right);
    }
  }

  assert.deepEqual(errors, []);
  console.log(fallback ? "Previews" : "Live models", widths.length, "widths passed");
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    await check(browser, false);
    await check(browser, true);
  } finally {
    await browser.close();
  }
})();
