const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");

function buildWebsite(directory) {
  const read = (name) => readFileSync(resolve(directory, name), "utf8").trimEnd();
  let html = read("index.html");
  for (const [marker, file, tag] of [
    ['<link rel="stylesheet" href="styles.css" />', "styles.css", "style"],
    ['<script src="app.js"></script>', "app.js", "script"]
  ]) {
    if (html.split(marker).length !== 2) throw new Error(`Expected exactly one reference to ${file}`);
    const asset = read(file);
    if (new RegExp(`</${tag}(?=[\\s/>])`, "i").test(asset)) {
      throw new Error(`Cannot inline ${file}: contains a closing ${tag} tag`);
    }
    html = html.replace(marker, () => `<${tag}>\n${asset}\n</${tag}>`);
  }
  return html + "\n";
}

if (require.main === module) process.stdout.write(buildWebsite(resolve(__dirname, "../docs")));
module.exports = { buildWebsite };
