const assert = require("node:assert/strict");
const { readFileSync, existsSync } = require("node:fs");
const { resolve } = require("node:path");
const test = require("node:test");
const { buildWebsite } = require("./build-website.cjs");
const { calculate } = require("../docs/app.js");

test("calculator preserves operator precedence and normalizes full-width input", () => {
  const cases = {
    "= (128 + 64) * 3": "576",
    "= 2^3^2": "512",
    "=-2^2": "-4",
    "2^-2": "0.25",
    "1--2": "3",
    "＝０．５ × ４": "2",
    "010 + 1": "11",
    "5%2": "1",
    "=-0": "0"
  };
  for (const [input, expected] of Object.entries(cases)) assert.equal(calculate(input), expected, input);
});

test("calculator rejects malformed, non-finite and oversized expressions", () => {
  const inputs = [
    "", "123", "=1/0", "=1.2.3", "=1 2", "=1;2", "=1/*2*/",
    "=(1", "=2**3", "=2^1024", "=1%0",
    "=" + "(".repeat(40) + "1" + ")".repeat(40), "=" + "9".repeat(300)
  ];
  for (const input of inputs) assert.equal(calculate(input), null, input);
});

test("the Pages entry point resolves its local assets and anchor links", () => {
  const docs = resolve(__dirname, "../docs");
  const html = readFileSync(resolve(docs, "index.html"), "utf8");
  const idList = [...html.matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id);
  const ids = new Set(idList);
  assert.equal(ids.size, idList.length, "HTML IDs should be unique");

  for (const [, url] of html.matchAll(/\s(?:src|href)="([^"]+)"/g)) {
    if (url === "#") continue;
    if (url.startsWith("#")) assert.ok(ids.has(url.slice(1)), url);
    else if (!/^https?:/.test(url)) assert.ok(existsSync(resolve(docs, url)), url);
  }
});

test("the deployed homepage includes the exact stylesheet and app script", () => {
  const docs = resolve(__dirname, "../docs");
  const html = buildWebsite(docs);
  assert.doesNotMatch(html, /<script[^>]*\bsrc=|<link[^>]*rel="stylesheet"/);
  for (const [tag, file] of [["style", "styles.css"], ["script", "app.js"]]) {
    const source = readFileSync(resolve(docs, file), "utf8").trimEnd();
    assert.ok(html.includes(`<${tag}>\n${source}\n</${tag}>`), file);
  }
});
