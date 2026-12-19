const fs = require("node:fs");
const { spawnSync } = require("node:child_process");
const path = require("node:path");

const root = path.join(__dirname, "..");
const has = (rel) => fs.existsSync(path.join(root, rel));

// Skip upstream fixture tests whose optional archive directories are absent,
// and skip Linux GNOME portal subprocess tests when running off Linux.
const exclude = new Set([
  ...(has("docs/benchmarks") ? [] : ["benchmarks.test.js"]),
  ...(has("docs/costs.md") ? [] : ["costs.test.js"]),
  ...(has("demo/report.cjs") ? [] : ["demo.test.js"]),
  ...(has("design/tokens.json") ? [] : ["design.test.js"]),
  ...(has("demo/desktop/run.json") ? [] : ["desktop-demo.test.js"]),
  ...(has("docs/languages") ? [] : ["languages.test.js"]),
  ...(process.platform === "linux" ? [] : ["gnome.test.js"]),
]);

const files = fs
  .readdirSync(path.join(root, "test"))
  .filter((name) => name.endsWith(".test.js") && !exclude.has(name))
  .sort()
  .map((name) => path.join("test", name));

console.log(`Running ${files.length} test files (${exclude.size} skipped)...`);
const result = spawnSync(process.execPath, ["--test", ...files], {
  cwd: root,
  stdio: "inherit",
});
if (result.error) throw result.error;
process.exit(result.status ?? 1);
