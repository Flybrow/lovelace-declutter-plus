"use strict";
// Une page de Home Assistant (un onglet), ouverte sur un dashboard, avec le plugin chargé.
// Plusieurs client(server) = plusieurs onglets ou administrateurs.
const { JSDOM, VirtualConsole } = require("jsdom");
const { changeAt, clone, deepFreeze, until } = require("./tools");
const { pluginScript } = require("./plugin");
const { directConnection, realConnection } = require("./connection");
const { defineCards, defineViews } = require("./cards");
const { appendAt, defineDialogs, manageDialogs } = require("./dialogs");
const current = require("./current");

const DEFAULTS = {
  urlPath: "lovelace",
  admin: true,
  userId: "u1",
  lang: "fr",
  profile: "2026.12", // comportement de Home Assistant : "2026.6", "2026.10" ou "2026.12"
  real: false, // vraie bibliothèque WebSocket (coupures de connexion)
  hurry: false, // messages affichés par le plugin après une à cinq secondes : tout de suite
  plugin: null // autre version du plugin (chemin du fichier)
};

const SAVED = "Enregistré"; // ui.common.successfully_saved
const FINE = [SAVED, "Enregistrement en cours…"];

function createPage(o) {
  const virtualConsole = new VirtualConsole();
  const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>", {
    runScripts: "outside-only", pretendToBeVisual: true, url: "http://ha.local:8123/" + (o.urlPath || "lovelace") + "/0", virtualConsole
  });
  const w = dom.window;
  // logs : messages de la console ; errors : exceptions non rattrapées ; confirms : questions
  // posées ; answers : réponses à donner (oui par défaut) ; said : messages affichés par Home Assistant ;
  // toasts : les mêmes, sans ceux qui disent que tout va bien ; alerts : ceux qu'il faut fermer
  const c = { dom, w, doc: w.document, logs: [], errors: [], confirms: [], answers: [], said: [], toasts: [], alerts: [], opened: [] };
  c.say = (message) => {
    c.said.push(message);
    if (!FINE.includes(message)) c.toasts.push(message);
  };
  ["warn", "error"].forEach((kind) => virtualConsole.on(kind, (...args) => c.logs.push([kind, args.map((x) => (x && x.message) || String(x)).join(" ")])));
  virtualConsole.on("jsdomError", (e) => {
    c.logs.push(["jsdomError", e.message]);
    if (e.type === "unhandled-exception" || /^Uncaught/.test(e.message)) c.errors.push(String((e.cause && e.cause.stack) || e.message));
  });
  w.confirm = (message) => {
    c.confirms.push(message);
    if (c.onConfirm) c.onConfirm(message);
    return c.answers.length ? c.answers.shift() : true;
  };
  w.alert = (message) => { c.alerts.push(message); };
  // un clic de l'utilisateur n'atteint pas un élément inerte
  w.addEventListener("click", (ev) => {
    if (!ev.composedPath().some((x) => x.hasAttribute && x.hasAttribute("inert"))) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
  }, true);
  c.fire = (node, type, detail, init) => {
    const ev = new w.Event(type, Object.assign({ bubbles: true, composed: true }, init));
    ev.detail = detail;
    node.dispatchEvent(ev);
    return ev;
  };
  return c;
}

// normalize-lovelace-config.ts : l'ancien titre d'une section devient une carte, et les badges vides sont
// retirés ; depuis HA 2026.11 (modern), tout ce qui est vide l'est, et un badge a toujours un type
function normalize(config, modern) {
  const full = (list) => (modern ? list.filter(Boolean) : list);
  const badge = (x) => {
    if (typeof x === "string") return { type: "entity", entity: x, show_name: true };
    return x.type ? x : Object.assign({ type: "entity" }, x);
  };
  const section = (x) => {
    const next = Object.assign({}, x);
    const isStrategy = "strategy" in x;
    if (x.title) {
      if (!isStrategy) next.cards = [{ type: "heading", heading: x.title }].concat(x.cards || []);
      delete next.title;
    }
    if (modern && !isStrategy && next.cards) next.cards = full(next.cards);
    if (modern && !isStrategy && next.sections) next.sections = full(next.sections).map(section);
    return next;
  };
  const view = (x) => {
    if ("strategy" in x) return x;
    const next = Object.assign({}, x);
    if (x.badges) next.badges = modern ? full(x.badges).map(badge) : x.badges.filter(Boolean);
    if (modern && x.cards) next.cards = full(x.cards);
    if (x.sections) next.sections = full(x.sections).map(section);
    return next;
  };
  if ("strategy" in config || !config.views) return Object.assign({}, config);
  return Object.assign({}, config, { views: full(config.views).map(view) });
}

// undo-redo-controller.ts : étapes de ↶ et de ↷, chacune { location (vue), config }. now : étape actuelle ;
// apply(étape) la rend à la page
function undoRedo(now, apply) {
  return {
    _undoStack: [],
    _redoStack: [],
    _stackLimit: 75,
    commit(step) {
      if (this._undoStack.length >= this._stackLimit) this._undoStack.shift();
      this._undoStack.push(Object.assign({}, step));
      this._redoStack = [];
    },
    async undo() {
      if (!this._undoStack.length) return;
      this._redoStack.push(now());
      await apply(this._undoStack.pop());
    },
    async redo() {
      if (!this._redoStack.length) return;
      this._undoStack.push(now());
      await apply(this._redoStack.pop());
    }
  };
}

// ha-panel-lovelace.ts, un par dashboard : config gelée, enregistrement affiché avant la réponse du
// serveur, et retiré si elle est mauvaise ; relue quand la connexion revient. Rien n'est affiché
// (show) avant de la connaître ; leave : l'utilisateur va ailleurs. Le dashboard par défaut est gardé
// (partial-panel-resolver.ts) et revient tel quel, sauf s'il a changé entre-temps ; les autres sont
// relus. Un changement fait ailleurs n'est que signalé en mode édition (c.external). Le panneau (state)
// change aussitôt, mais hui-root puis hui-view ne le reçoivent qu'à leur prochain rendu, comme avec Lit ;
// hui-root garde alors la version d'avant pour ↶ (c.undo, c.redo).
function lovelacePanel(c, server, urlPath, modern) {
  const element = c.doc.createElement("ha-panel-lovelace");
  const root = c.doc.createElement("hui-root");
  const view = c.doc.createElement("hui-view");
  const kept = urlPath === "lovelace";
  let left = false;
  let outdated = false;
  let state = null;
  let rendering = false;
  element.shadowRoot.appendChild(root);
  root.shadowRoot.appendChild(view);
  // étape rendue par ↶ ou ↷ ; Home Assistant n'affiche qu'un message si le serveur la refuse
  root._configChangedByUndo = false;
  root._undoRedoController = undoRedo(() => ({ location: "0", config: root.lovelace.rawConfig }), async (step) => {
    root._configChangedByUndo = true;
    try {
      await root.lovelace.saveConfig(step.config);
    } catch (e) {
      root._configChangedByUndo = false;
      c.say("undo_redo_failed: " + e.message);
    }
  });
  const attach = () => {
    Object.assign(c, { root, view, undo: () => root._undoRedoController.undo(), redo: () => root._undoRedoController.redo() });
    c.ha.shadowRoot.appendChild(element);
  };
  const saveConfig = async (given) => {
    const before = state;
    const config = deepFreeze(normalize(given, modern));
    show(config, config);
    element._ignoreNextUpdateEvent = true;
    try {
      await c.hass.callWS({ type: "lovelace/config/save", url_path: urlPath, config });
    } catch (e) {
      show(before.config, before.rawConfig);
      throw e;
    }
  };
  const render = async () => {
    rendering = true;
    await null;
    rendering = false;
    const before = root.lovelace;
    root.lovelace = state;
    if (state.rawConfig !== before.rawConfig && !root._configChangedByUndo) root._undoRedoController.commit({ location: "0", config: before.rawConfig });
    else root._configChangedByUndo = false;
    await null;
    view.lovelace = root.lovelace;
  };
  const show = (config, rawConfig) => {
    state = { config, rawConfig, urlPath, mode: "storage", editMode: true, saveConfig };
    if (!root.lovelace) root.lovelace = view.lovelace = state;
    else if (!rendering) render();
    if (!left && !root.isConnected) attach();
  };
  const read = (config) => show(deepFreeze(normalize(config, modern)), deepFreeze(config));
  const watcher = {
    path: urlPath,
    updated: () => {
      if (element._ignoreNextUpdateEvent) element._ignoreNextUpdateEvent = false;
      else if (left) outdated = true;
      else c.external = (c.external || 0) + 1;
    }
  };
  const load = () => c.hass.callWS({ type: "lovelace/config", url_path: urlPath }).then(read, () => {});
  const open = async () => {
    left = false;
    server.watchers.add(watcher);
    if (c.link) c.conn.addEventListener("ready", load);
    else server.pages.set(c, load);
    if (root.lovelace && !root.isConnected) attach();
    if (root.lovelace && !outdated) return;
    outdated = false;
    await load();
  };
  const leave = () => {
    left = true;
    if (!kept) server.watchers.delete(watcher);
    if (c.link) c.conn.removeEventListener("ready", load);
    element.remove();
  };
  return { kept, read, open, leave };
}

async function client(server, options) {
  const o = Object.assign({}, DEFAULTS, options);
  const c = createPage(o);
  const { w, doc } = c;
  if (o.hurry) {
    const later = w.setTimeout;
    w.setTimeout = (fn, ms, ...values) => later.call(w, fn, ms >= 1000 && ms <= 5000 ? 10 : ms, ...values);
  }
  c.server = server;
  current.server = server;
  current.pages.push(c);

  const user = { id: o.userId, is_admin: o.admin };
  if (o.real) Object.assign(c, await realConnection(server, user));
  else c.conn = directConnection(server, user);
  const makeHass = () => ({
    user, locale: { language: o.lang }, language: o.lang, localize: (key) => (key === "ui.common.successfully_saved" ? SAVED : ""), connection: c.conn, states: Object.assign({}, c.states),
    callWS: (msg) => c.conn.sendMessagePromise(msg)
  });
  c.states = {};
  c.hass = makeHass();

  const showDialog = (from, dialogTag, dialogParams) => c.fire(from, "show-dialog", { dialogTag, dialogImport: () => Promise.resolve(), dialogParams });
  const modern = o.profile === "2026.12"; // 2026.11 et plus
  const page = { w, doc, c, fire: c.fire, showDialog, modern };
  defineCards(page);
  defineViews(page);
  defineDialogs(page, o.profile);

  c.ha = doc.createElement("home-assistant");
  doc.body.appendChild(c.ha);
  manageDialogs(page);
  c.ha.addEventListener("hass-notification", (ev) => c.say(ev.detail.message));
  const stored = server.resolve(o.urlPath);
  const panels = {};
  const panelOf = (urlPath) => {
    const found = panels[urlPath] || lovelacePanel(c, server, urlPath, modern);
    if (found.kept) panels[urlPath] = found;
    return found;
  };
  let panel = panelOf(o.urlPath);
  panel.read(clone((stored && stored.config) || { views: [] }));
  await panel.open();

  pluginScript(o.plugin).script.runInContext(c.dom.getInternalVMContext());
  c.dp = w.__dp;

  // --- Actions des tests

  // boîte d'édition affichée et prête pour une carte (type, ou condition sur la config)
  c.dialog = () => c.ha.shadowRoot.querySelector("hui-dialog-edit-card");
  c.shown = (what, ms) => until(() => {
    const d = c.dialog();
    const config = d && d._open && d._params && d.rendered === d._params && d._cardConfig;
    return config && (typeof what === "function" ? what(config) : config.type === what) ? d : null;
  }, ms);
  c.closed = (ms) => until(() => !c.dialog()._params, ms);
  c.picker = () => c.ha.shadowRoot.querySelector("hui-dialog-create-card");

  // carte Declutter Plus posée sur le dashboard ; preview : dashboard en mode édition
  c.place = async (config, preview) => {
    const card = doc.createElement("hui-card");
    card.hass = c.hass;
    card.preview = !!preview;
    card.config = deepFreeze(Object.assign({ type: "custom:declutter-plus-card" }, config));
    card.load();
    c.view.appendChild(card);
    await server.idle(60);
    return card;
  };
  // message d'erreur affiché par une carte
  c.text = (card) => {
    const err = card._element.shadowRoot && card._element.shadowRoot.querySelector(".dp-error");
    return err ? err.textContent : null;
  };
  // nouvel objet hass, comme à chaque changement d'état
  c.refreshHass = () => {
    c.hass = makeHass();
    c.view.querySelectorAll("hui-card").forEach((x) => { x.hass = c.hass; });
  };
  c.setState = async (entity, state) => {
    c.states[entity] = { state, attributes: {} };
    c.refreshHass();
    await server.idle(20);
  };
  // ouvre la boîte d'édition d'une carte du dashboard (chemin dans la config). Elle s'enregistre à cette
  // place dans le dashboard de la vue d'où la boîte a été ouverte, même si l'utilisateur va ailleurs :
  // - HA 2026.11 et plus (hui-view.ts) : dans sa version du moment ; erreur si la place n'existe plus ;
  // - avant (hui-section.ts, remplacée quand la vue change) : dans la version qu'avait cette section ;
  //   rien si la place n'existe plus.
  c.showCard = (path, extra) => {
    const last = path[path.length - 1];
    showCardOf(path, extra, (config, card) => changeAt(config, path.slice(0, -1), (cards) => {
      if (modern && !cards[last]) throw new Error("Cannot edit missing item: " + path.join("."));
      return cards.map((x, i) => (i === last ? card : x));
    }));
  };
  // « Dupliquer » du menu d'une carte, au même endroit de Home Assistant
  c.duplicateCard = (path) => showCardOf(path, { isNew: true }, (config, card) => appendAt(config, path.slice(0, -1), card));
  const showCardOf = (path, extra, change) => {
    const { view } = c;
    const opened = view.lovelace;
    const viewOf = (lovelace) => lovelace.config.views[path[1]];
    showDialog(view, "hui-dialog-edit-card", Object.assign({
      lovelaceConfig: opened.config, cardConfig: path.reduce((n, k) => n[k], opened.config), sectionConfig: { type: "grid", cards: [] },
      saveCardConfig: async (card) => {
        const lovelace = modern || viewOf(view.lovelace) === viewOf(opened) ? view.lovelace : opened;
        await lovelace.saveConfig(change(lovelace.config, card));
      }
    }, extra));
  };
  // carte de l'en-tête d'une vue (hui-view-header.ts) ; card : elle n'en a pas encore, celle-ci est
  // proposée. L'enregistrement n'est pas attendu ; avant 2026.11, une vue qui n'existe plus est ignorée.
  c.showHeader = (card, index) => {
    const { view } = c;
    const path = ["views", index || 0, "header", "card"];
    const change = (config, next) => (modern || config.views[path[1]] ? changeAt(config, path, () => next) : config);
    showDialog(view, "hui-dialog-edit-card", Object.assign({
      lovelaceConfig: view.lovelace.config, cardConfig: card || view.lovelace.config.views[path[1]].header.card,
      saveCardConfig: (next) => { view.lovelace.saveConfig(change(view.lovelace.config, next)); }
    }, card ? { isNew: true } : null));
  };
  // … et attend qu'elle soit prête
  c.openCard = async (path, extra) => {
    c.showCard(path, extra);
    await c.shown(() => true);
    await server.idle(60);
    return c.dialog();
  };
  // un autre dashboard ouvert dans la même page ; sans connexion, il s'affiche quand elle revient
  c.go = async (urlPath) => {
    panel.leave();
    w.history.pushState({}, "", "/" + urlPath + "/0");
    panel = panelOf(urlPath);
    await panel.open();
  };
  const openPicker = (from, dialogParams) => {
    showDialog(from, "hui-dialog-create-card", dialogParams);
    return until(() => c.picker() && c.picker()._params && c.picker());
  };
  // « Ajouter une carte » du dashboard : sélecteur de Home Assistant
  c.openPicker = (path) => {
    const { config, saveConfig } = c.root.lovelace;
    return openPicker(c.view, { lovelaceConfig: config, saveConfig, path: path || ["views", 0, "sections", 0, "cards"] });
  };
  // « Ajouter au tableau de bord » d'un appareil ou d'une entité, puis « Créer la vôtre » : sélecteur ouvert
  // sur la première vue d'un dashboard, que la page n'affiche pas forcément (add-entities-to-view.ts,
  // hui-dialog-suggest-card.ts). Home Assistant annonce lui-même un échec, sans le transmettre.
  c.addTo = async (urlPath) => {
    const config = await c.hass.callWS({ type: "lovelace/config", url_path: urlPath, force: false });
    const saveConfig = async (next) => {
      await c.hass.callWS({ type: "lovelace/config/save", url_path: urlPath, config: next }).catch(() => w.alert("saving_failed"));
    };
    return openPicker(c.ha, { lovelaceConfig: config, saveConfig, path: modern ? ["views", 0, "cards"] : [0] });
  };
  // éditeur seul, hors boîte de dialogue : écrans et gestion
  c.editor = async (config) => {
    const ed = w.customElements.get("declutter-plus-card").getConfigElement();
    ed.lovelace = c.root.lovelace.config;
    ed.setConfig(Object.assign({ type: "custom:declutter-plus-card" }, config));
    ed.hass = c.hass;
    c.view.appendChild(ed);
    await server.idle(60);
    return ed;
  };
  c.close = () => {
    panel.leave();
    server.pages.delete(c);
    w.close();
  };
  return c;
}

module.exports = { client };
