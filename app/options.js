const { languageCode } = require("./languages");
const { pointerMode } = require("./input-guard");
const { defaults } = require("./providers");

// Settings apply one at a time, as soon as someone changes them. Each has its
// own check, so a window can't store anything else.
const flag = (value) => typeof value === "boolean";
const options = {
  voice: flag,
  autoListen: flag,
  localVoice: flag,
  slow: flag,
  shareControls: flag,
  automaticUpdates: flag,
  fallbackProvider: (value) =>
    value === "" || (typeof value === "string" && Object.hasOwn(defaults, value)),
  fallbackModel: (value) =>
    value === "" ||
    (typeof value === "string" &&
      value.trim().length > 0 &&
      value.trim().length <= 256 &&
      !/[\u0000-\u001f]/.test(value)),
  reviewMode: (value) => ["matters", "all", "never"].includes(value),
  speed: (value) => ["", "priority", "ultrafast"].includes(value),
  pointerMode: (value) => value === pointerMode(value),
  language: (value) =>
    typeof value === "string" && languageCode(value) === value,
  preferences: (value) => typeof value === "string" && value.length <= 3000,
  show: (value) => ["bar", "dock", "both"].includes(value),
  setupStep: (value) =>
    typeof value === "string" && /^[a-z]{1,20}$/.test(value),
};
function setOption(config, name, value) {
  if (!Object.hasOwn(options, name) || !options[name](value))
    throw Error("That setting couldn’t be changed.");
  return { ...config, [name]: value };
}
module.exports = { setOption };
