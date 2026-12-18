const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("pilot", {
  transcript: (fn) => ipcRenderer.on("mitra:transcript", (_, text) => fn(text)),
  send: (op, data) => ipcRenderer.invoke("mitra:action", op, data),
  watch: (fn) => ipcRenderer.on("mitra:event", (_, data) => fn(data)),
});
