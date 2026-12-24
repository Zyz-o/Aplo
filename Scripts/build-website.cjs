const { execSync } = require("node:child_process");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");

function buildWebsite(directory) {
  const repoRoot = resolve(directory, "..");
  const websiteDir = resolve(repoRoot, "website");
  execSync("pnpm run build", { cwd: websiteDir, stdio: "inherit" });
  return readFileSync(resolve(directory, "index.html"), "utf8");
}

if (require.main === module) {
  buildWebsite(resolve(__dirname, "../docs"));
}

module.exports = { buildWebsite };
