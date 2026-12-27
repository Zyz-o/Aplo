const assert = require("node:assert/strict");
const { readFileSync, existsSync } = require("node:fs");
const { resolve } = require("node:path");
const test = require("node:test");
const { pathToFileURL } = require("node:url");

const root = resolve(__dirname, "..");

test("calculator preserves operator precedence and normalizes full-width input", async () => {
  const { calculate } = await import(pathToFileURL(resolve(root, "website/src/lib/calculator.ts")).href);
  const cases = {
    "= (128 + 64) * 3": "576",
    "= 2^3^2": "512",
    "=-2^2": "-4",
    "2^-2": "0.25",
    "1--2": "3",
    "＝０．５ × ４": "2",
    "010 + 1": "11",
    "5%2": "1",
    "=-0": "0",
  };
  for (const [input, expected] of Object.entries(cases)) {
    assert.equal(calculate(input), expected, input);
  }
});

test("calculator rejects malformed, non-finite and oversized expressions", async () => {
  const { calculate } = await import(pathToFileURL(resolve(root, "website/src/lib/calculator.ts")).href);
  const inputs = [
    "",
    "123",
    "=1/0",
    "=1.2.3",
    "=1 2",
    "=1;2",
    "=1/*2*/",
    "=(1",
    "=2**3",
    "=2^1024",
    "=1%0",
    "=" + "(".repeat(40) + "1" + ")".repeat(40),
    "=" + "9".repeat(300),
  ];
  for (const input of inputs) {
    assert.equal(calculate(input), null, input);
  }
});

test("design token system enforces 4px spatial scale, concentric radius math and drag ripple decay", async () => {
  const { SPACE_SCALE, RADIUS_SCALE, computeConcentricRadius, computeDragRipplePx } = await import(
    pathToFileURL(resolve(root, "website/src/tokens/index.ts")).href
  );

  for (const [key, px] of Object.entries(SPACE_SCALE)) {
    assert.equal(px % 4, 0, `SPACE_SCALE[${key}] (${px}px) must be a multiple of 4px`);
  }
  for (const [key, px] of Object.entries(RADIUS_SCALE)) {
    assert.equal(px % 4, 0, `RADIUS_SCALE[${key}] (${px}px) must be a multiple of 4px`);
  }

  assert.equal(computeConcentricRadius(28, 12), 16);
  assert.equal(computeConcentricRadius(24, 16), 8);
  assert.equal(computeConcentricRadius(12, 12), 4);
  assert.equal(computeConcentricRadius(8, 12), 4);

  assert.equal(computeDragRipplePx(0), 0);
  assert.equal(computeDragRipplePx(1), 10);
  assert.equal(computeDragRipplePx(2), 7);
  assert.ok(computeDragRipplePx(3) < computeDragRipplePx(2));
});

test("i18n dictionaries maintain complete structural key parity between zh and en", async () => {
  const { TRANSLATIONS } = await import(
    pathToFileURL(resolve(root, "website/src/i18n/translations.ts")).href
  );

  function collectKeys(obj, prefix = "") {
    if (Array.isArray(obj)) {
      return [`${prefix}:len=${obj.length}`, ...obj.flatMap((item, i) => collectKeys(item, `${prefix}[${i}]`))];
    }
    if (obj && typeof obj === "object") {
      return Object.keys(obj)
        .sort()
        .flatMap((k) => collectKeys(obj[k], prefix ? `${prefix}.${k}` : k));
    }
    return [prefix];
  }

  assert.deepEqual(collectKeys(TRANSLATIONS.zh), collectKeys(TRANSLATIONS.en));
});

test("built Pages entry point resolves all local assets and bundles cleanly", () => {
  const docs = resolve(root, "docs");
  const html = readFileSync(resolve(docs, "index.html"), "utf8");
  assert.match(html, /dist-assets\/aplo-site\.js/);
  assert.match(html, /dist-assets\/aplo-site\.css/);

  for (const [, url] of html.matchAll(/\s(?:src|href)="([^"]+)"/g)) {
    if (url === "#" || url.startsWith("#") || /^https?:/.test(url)) continue;
    const clean = url.replace(/^\.\//, "");
    assert.ok(existsSync(resolve(docs, clean)), `Missing asset referenced by docs/index.html: ${url}`);
  }
});

test("app screenshots referenced by the page ship in docs/assets", () => {
  const docs = resolve(root, "docs");
  const bundle = readFileSync(resolve(docs, "dist-assets/aplo-site.js"), "utf8");
  assert.match(bundle, /assets\/screen-/, "screenshots are missing from the built page");

  for (const id of ["fullscreen", "compact", "sphere"]) {
    for (const width of [900, 1800]) {
      const file = `assets/screen-${id}-${width}.webp`;
      assert.ok(existsSync(resolve(docs, file)), `Missing screenshot: docs/${file}`);
    }
  }
});
