const fs = require("node:fs");
const path = require("node:path");

let filePath = null;
function resolveLogFile() {
  if (filePath !== null) return filePath;
  if (!process.versions.electron) {
    filePath = "";
    return "";
  }
  try {
    const { app } = require("electron");
    if (app && typeof app.getPath === "function") {
      filePath = path.join(app.getPath("userData"), "mitra-live.log");
      return filePath;
    }
  } catch {}
  filePath = "";
  return "";
}

function log(tag, message, extra) {
  const ts = new Date().toISOString().slice(11, 23);
  const tail =
    extra === undefined
      ? ""
      : " " + (typeof extra === "string" ? extra : JSON.stringify(extra));
  const line = `[${ts}] [${tag}] ${message}${tail}`;
  try {
    console.log(line);
  } catch {}
  const target = resolveLogFile();
  if (target) {
    try {
      fs.appendFileSync(target, line + "\n");
    } catch {}
  }
}

module.exports = { log };
