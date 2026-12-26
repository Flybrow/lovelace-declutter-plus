"use strict";
// Pilote un navigateur sans fenêtre (Edge, Chrome ou Chromium) par son protocole DevTools.
// Profil neuf, effacé à la fin ; toute adresse autre que cet ordinateur est bloquée.
const { spawn, execFileSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { wait } = require("../simulated/tools");

const PLACES = {
  win32: ["Microsoft/Edge/Application/msedge.exe", "Google/Chrome/Application/chrome.exe"].flatMap((x) => [process.env["ProgramFiles(x86)"], process.env.ProgramFiles, process.env.LOCALAPPDATA].filter(Boolean).map((dir) => path.join(dir, x))),
  darwin: ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"],
  linux: ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/microsoft-edge"]
};

// BROWSER : chemin du navigateur, s'il n'est pas trouvé
function findBrowser() {
  const found = [process.env.BROWSER].concat(PLACES[process.platform] || []).find((x) => x && fs.existsSync(x));
  if (!found) throw new Error("aucun navigateur trouvé : indiquer son chemin dans la variable BROWSER");
  return found;
}

// Profil jetable. Le navigateur met parfois quelques secondes à rendre ses fichiers : ce qui n'a
// pas pu être effacé (ou vient d'un essai interrompu) l'est au lancement suivant.
const PROFILES = path.join(os.tmpdir(), "declutter-plus-tests");
const erase = (dir) => fs.promises.rm(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 }).catch(() => {});
let swept = null;
async function sweep() {
  fs.mkdirSync(PROFILES, { recursive: true });
  const old = fs.readdirSync(PROFILES).map((x) => path.join(PROFILES, x)).filter((dir) => Date.now() - fs.statSync(dir).mtimeMs > 600000);
  await Promise.all(old.map(erase));
}

async function browser() {
  await (swept = swept || sweep());
  const dir = fs.mkdtempSync(path.join(PROFILES, "profil-"));
  const child = spawn(findBrowser(), [
    "--headless=new", "--remote-debugging-port=0", "--user-data-dir=" + dir, "--no-first-run", "--no-default-browser-check", "--disable-background-networking",
    "--disable-component-update", "--disable-sync", "--disable-extensions", "--disable-default-apps", "--disable-features=msEdgeSidebarV2,Translate", "--mute-audio",
    "--lang=fr", "--window-size=1500,1100", "--force-device-scale-factor=1", "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1", "about:blank"
  ].concat(process.env.CI && process.platform === "linux" ? ["--no-sandbox"] : []), { stdio: "ignore" });
  const ended = new Promise((ok) => child.once("exit", ok));
  const stop = async () => {
    try {
      if (process.platform === "win32") execFileSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" });
      else child.kill("SIGKILL");
    } catch (e) {
      // déjà arrêté
    }
    await Promise.race([ended, wait(5000)]);
    await erase(dir);
  };
  const portFile = path.join(dir, "DevToolsActivePort");
  for (let i = 0; i < 300 && !(fs.existsSync(portFile) && fs.readFileSync(portFile, "utf8").includes("\n")); i++) await wait(100);
  if (!fs.existsSync(portFile)) {
    await stop();
    throw new Error("le navigateur ne démarre pas");
  }
  const port = fs.readFileSync(portFile, "utf8").split("\n")[0];
  const open = async () => {
    const target = await (await fetch("http://127.0.0.1:" + port + "/json/new?about:blank", { method: "PUT" })).json();
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((ok, ko) => {
      ws.onopen = ok;
      ws.onerror = ko;
    });
    return page(ws);
  };
  return { open, stop };
}

// Fonctions disponibles dans la page : recherche à travers les shadow roots, texte affiché
function helpers() {
  const w = window;
  w.__q = (selector, root) => {
    const out = [];
    const visit = (node) => {
      if (node.nodeType !== 1) return;
      if (node.matches(selector)) out.push(node);
      if (node.shadowRoot) [...node.shadowRoot.children].forEach(visit);
      [...node.children].forEach(visit);
    };
    visit(root || document.documentElement);
    return out;
  };
  w.__one = (selector, root) => w.__q(selector, root)[0] || null;
  w.__visible = (el) => {
    const box = el.getBoundingClientRect(); // non vide aussi dans un bloc replié : checkVisibility le voit
    return box.width > 0 && box.height > 0 && el.checkVisibility({ visibilityProperty: true });
  };
  const dialog = (tag) => {
    const ha = document.querySelector("home-assistant");
    return ha && ha.shadowRoot && ha.shadowRoot.querySelector(tag);
  };
  w.__dlg = () => dialog("hui-dialog-edit-card");
  w.__picker = () => dialog("hui-dialog-create-card");
  w.__text = (el) => {
    let text = "";
    const visit = (node) => {
      if (node.nodeType === 3) text += node.data;
      if (node.nodeType !== 1 || /^(style|script)$/i.test(node.localName)) return;
      const slotted = node.localName === "slot" ? node.assignedNodes() : [];
      (slotted.length ? slotted : [...(node.shadowRoot || node).childNodes]).forEach(visit);
    };
    visit(el);
    return text.replace(/\s+/g, " ").trim();
  };
  w.__toasts = [];
  w.addEventListener("hass-notification", (ev) => w.__toasts.push(ev.detail && ev.detail.message), true);
  if (!localStorage.hassTokens) {
    localStorage.hassTokens = JSON.stringify({ hassUrl: location.origin, clientId: location.origin + "/", access_token: "x", refresh_token: "y", expires: Date.now() + 1e10, expires_in: 1800, token_type: "Bearer" });
  }
  localStorage.selectedLanguage = JSON.stringify("fr");
}

function page(ws) {
  let last = 0;
  const waiting = new Map();
  // errors : exceptions non rattrapées ; dialogs : questions posées ; answer : réponse à donner
  const p = { errors: [], dialogs: [], answer: () => true };
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id) {
      const { ok, ko, method } = waiting.get(m.id);
      waiting.delete(m.id);
      if (m.error) ko(new Error(method + " : " + m.error.message));
      else ok(m.result);
      return;
    }
    if (m.method === "Runtime.exceptionThrown") {
      const { exception, text } = m.params.exceptionDetails;
      p.errors.push((exception && exception.description) || text);
    }
    if (m.method === "Page.javascriptDialogOpening") {
      const accept = p.answer(m.params.message);
      if (m.params.type === "confirm") p.dialogs.push(m.params.message);
      p.send("Page.handleJavaScriptDialog", { accept }).catch(() => {});
    }
  };
  p.send = (method, params) => new Promise((ok, ko) => {
    waiting.set(++last, { ok, ko, method });
    ws.send(JSON.stringify({ id: last, method, params: params || {} }));
  });
  // valeur d'une expression, ou d'instructions qui se terminent par return
  p.js = async (code) => {
    const body = /\breturn\b/.test(code) ? code : "return (" + code + ")";
    const r = await p.send("Runtime.evaluate", { expression: "(async () => { " + body + " })()", awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error("page : " + ((r.exceptionDetails.exception || {}).description || r.exceptionDetails.text) + "\n  dans : " + code.slice(0, 200));
    return r.result.value;
  };
  p.until = async (code, ms) => {
    const end = Date.now() + (ms || 8000);
    let value;
    while (Date.now() < end) {
      value = await p.js(code).catch(() => null);
      if (value) return value;
      await wait(60);
    }
    return value;
  };
  p.go = async (url) => {
    await p.send("Page.enable");
    await p.send("Runtime.enable");
    await p.send("Page.addScriptToEvaluateOnNewDocument", { source: "(" + helpers + ")();" });
    await p.send("Page.navigate", { url });
  };
  // vrai clic de souris au centre de l'élément (ou à fx, fy de sa taille), une fois qu'il ne bouge
  // plus. Refait s'il ne l'a pas atteint : une boîte peut grandir au même moment.
  p.click = async (element, opts) => {
    for (let i = 0; i < 6; i++) {
      const at = await aim(element, opts);
      await p.mouse("mouseMoved", at, 0);
      // ce qui n'apparaît qu'au survol (calque d'une carte en mode édition) n'est cliquable qu'une fois affiché
      await p.js("await new Promise((next) => requestAnimationFrame(() => requestAnimationFrame(next))); return true");
      // déplacé depuis (liste qui se charge) : le clic tomberait sur son voisin
      if (i < 5 && !(await p.js(`return window.__still()`))) continue;
      await p.mouse("mousePressed", at, 1);
      await p.mouse("mouseReleased", at, 0);
      if (await p.until("window.__hit === true", 1500)) return at;
    }
    throw new Error("le clic n'atteint pas l'élément : " + element);
  };
  const aim = async (element, opts) => {
    const { ms, fx, fy } = Object.assign({ ms: 6000, fx: 0.5, fy: 0.5 }, opts);
    const at = await p.until(`const el = ${element};
      if (!el || !__visible(el)) return null;
      const place = () => { el.scrollIntoView({ block: "center" }); return el.getBoundingClientRect(); };
      let r = place();
      for (let same = 0, i = 0; same < 3 && i < 40; i++) {
        await new Promise((next) => setTimeout(next, 50));
        const n = el.getBoundingClientRect();
        same = Math.abs(n.x - r.x) < 1 && Math.abs(n.y - r.y) < 1 && n.height === r.height ? same + 1 : 0;
        r = same ? n : place();
      }
      window.__hit = false;
      window.__still = () => {
        const n = el.getBoundingClientRect();
        return el.isConnected && Math.abs(n.x - r.x) < 1 && Math.abs(n.y - r.y) < 1;
      };
      el.addEventListener("click", () => { window.__hit = true; }, { capture: true, once: true });
      return { x: r.x + r.width * ${fx}, y: r.y + r.height * ${fy} };`, ms);
    if (!at) throw new Error("élément introuvable ou invisible : " + element);
    return at;
  };
  p.mouse = (type, { x, y }, buttons) => p.send("Input.dispatchMouseEvent", { type, x, y, buttons, button: type === "mouseMoved" && !buttons ? "none" : "left", clickCount: 1 });
  p.key = async (key, code, number, extra) => {
    const e = Object.assign({ key, code, windowsVirtualKeyCode: number }, extra);
    await p.send("Input.dispatchKeyEvent", Object.assign({ type: "keyDown" }, e));
    await p.send("Input.dispatchKeyEvent", Object.assign({ type: "keyUp" }, e, { commands: undefined }));
  };
  p.type = (text) => p.send("Input.insertText", { text });
  p.shot = async (file) => {
    const { data } = await p.send("Page.captureScreenshot", { format: "png" });
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, Buffer.from(data, "base64"));
    return file;
  };
  return p;
}

module.exports = { browser };
