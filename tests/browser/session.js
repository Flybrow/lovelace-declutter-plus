"use strict";
// Vraie interface de Home Assistant ouverte sur un dashboard de test, avec les gestes d'un
// utilisateur : clics, clavier, boîtes de dialogue. Les mêmes noms que l'utilisateur simulé.
const path = require("path");
const { Server } = require("../simulated/server");
const { PLUGIN } = require("../simulated/plugin");
const { wait, clone } = require("../simulated/tools");
const { VERSIONS, frontend, extension } = require("./frontend");
const { browser } = require("./driver");
const { start } = require("./server");

const URL_PATH = "dash-test";
const SHOTS = path.join(__dirname, "..", ".cache", "captures");
const DP = "custom:declutter-plus-card";

// bouton visible dont le texte correspond, dans scope (expression)
const button = (scope, pattern) => `__q("ha-button, mwc-button, button", ${scope}).find((b) => __visible(b) && ${pattern}.test(__text(b)))`;
const LEAVE = button(`document.querySelector("home-assistant")`, "/^(Quitter|Ignorer|Abandonner|Fermer sans enregistrer)/");

// o : { cards, templates, system, dash (reste de la config du dashboard), others : autres
//       dashboards { adresse : { cards, dash } }, edit : false pour ne pas ouvrir le mode édition,
//       extensions : autres extensions installées }
async function session(version, scenario, o) {
  const server = new Server({ system: Object.assign({ declutter_plus: { version: 1, templates: o.templates || {} } }, o.system) });
  const add = (urlPath, { cards, dash }, title) => {
    server.addDashboard(urlPath, Object.assign({ views: [{ title: "Accueil", path: "accueil", type: "sections", sections: [{ type: "grid", cards: cards || [] }] }] }, dash), { title });
  };
  add(URL_PATH, o, "Test");
  Object.entries(o.others || {}).forEach(([urlPath, other]) => add(urlPath, other, urlPath));
  const files = { "declutter-plus.js": PLUGIN };
  for (const file of o.extensions || []) files[file] = await extension(file);
  const ha = await start({ root: await frontend(version), ha: VERSIONS[version].ha, server, files, resources: Object.keys(files).map((x) => "/local/" + x + "?v=1") });
  const b = await browser();
  const p = await b.open();
  await p.go(ha.url + "/" + URL_PATH + "/accueil" + (o.edit === false ? "" : "?edit=1"));
  const x = { p, ha, server, version, wait };

  x.stop = async () => {
    await b.stop();
    ha.stop();
  };
  x.shot = (label) => p.shot(path.join(SHOTS, [scenario, version, label].join("-") + ".png"));

  // --- Données enregistrées

  x.templates = () => server.templates();
  // contenu d'un template en bref : « a+b »
  x.contents = (tpl) => {
    const raw = server.templates()[tpl];
    return raw ? (raw.card.cards || [raw.card]).map((c) => c.content || c.template || c.heading || c.entity || c.type).join("+") : null;
  };
  x.dash = (urlPath) => clone(server.dash.get(urlPath || URL_PATH).config.views[0].sections[0].cards);

  // --- Dashboard

  const FRAMES = `__q("hui-card-edit-mode").filter((e) => !__dlg() || !__q("hui-card-edit-mode", __dlg()).includes(e))`;
  x.ready = () => p.until(`${FRAMES}.length > 0 && !!__one("declutter-plus-card")`, 30000);
  // ouvre un autre dashboard, dans la même page
  x.go = async (urlPath) => {
    await p.js(`history.pushState(null, "", "/${urlPath}/accueil?edit=1"); window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } })); return true`);
    const there = await p.until(`const root = __one("hui-root"); return root && root.lovelace && root.lovelace.urlPath === "${urlPath}"`, 10000);
    if (!there || !(await x.ready())) throw new Error("dashboard non affiché : " + urlPath);
  };
  // ouvre l'éditeur de la n-ième carte du dashboard
  x.open = async (n) => {
    await p.click(`${FRAMES}[${n || 0}]`);
    const there = await p.until(`const d = __dlg(); return d && d._params && d._open && !!__one("hui-card-element-editor", d)`, 10000);
    if (!there) throw new Error("la boîte d'édition ne s'ouvre pas : " + JSON.stringify(await x.state()));
    await wait(500);
  };
  // cartes Declutter Plus du dashboard, hors boîte de dialogue
  x.shown = (code) => p.js(`return __q("declutter-plus-card").filter((c) => !__dlg() || !__q("declutter-plus-card", __dlg()).includes(c)).map((c) => (${code})(c))`);

  // --- Boîte d'édition

  x.state = () => p.js(`const d = __dlg(); if (!d || !d._params) return { ouverte: false };
    const c = d._cardConfig || {}; return { ouverte: !!d._open, type: c.type, template: c.template, modifie: d.isDirtyState === undefined ? d._dirty : d.isDirtyState }`);
  x.config = () => p.js(`const d = __dlg(); return d && d._cardConfig ? JSON.parse(JSON.stringify(d._cardConfig)) : null`);
  // attend l'éditeur d'une carte (condition sur sa config c), vraiment affiché
  x.editor = async (condition, ms) => {
    const ok = await p.until(`const d = __dlg(); const c = d && d._params && d._open && d._cardConfig; return c && (${condition}) && !!__one("hui-card-element-editor", d)`, ms || 6000);
    if (!ok) throw new Error("éditeur non affiché (" + condition + ") : " + JSON.stringify(await x.state()));
    await wait(500);
    return true;
  };
  // attend une carte Declutter Plus, son panneau et son aperçu
  x.dp = async (template, ms) => {
    const ok = await p.until(`const d = __dlg(); const c = d && d._params && d._open && d._cardConfig; return c && c.type === "${DP}" ${template ? `&& c.template === "${template}"` : ""} && !!__one("declutter-plus-card-editor", d) && !!__one("declutter-plus-card", d)`, ms || 6000);
    await wait(400);
    return !!ok;
  };
  x.shut = (ms) => p.until(`const d = __dlg(); return !d || !d._params`, ms || 4000);
  x.save = () => p.click(button("__dlg()", "/^Enregistrer$/"));
  x.saveState = () => p.js(`const b = ${button("__dlg()", "/^Enregistrer$/")}; return b ? (b.disabled ? "grisé" : "actif") : "absent"`);
  x.cancel = () => p.click(button("__dlg()", "/^Annuler$/"));
  // « Quitter sans enregistrer ? » : confirme si la question est posée
  x.leave = async (ms) => {
    const asked = await p.until(`!!(${LEAVE})`, ms || 1500);
    if (asked) await p.click(LEAVE);
    return !!asked;
  };
  // ferme tout, quel que soit le nombre d'éditeurs ouverts
  x.close = async () => {
    for (let i = 0; i < 5 && !(await x.shut(300)); i++) {
      await x.cancel().catch(() => {});
      if (!(await x.shut(1000))) await x.leave(600);
    }
    await wait(400);
  };
  // carte Declutter Plus n° n du dashboard, ouverte si elle ne l'est pas déjà
  x.on = async (n, template) => {
    if ((await x.state()).template === template && (await x.dp(template, 1000))) return;
    await x.close();
    await x.open(n);
    if (!(await x.dp(template))) throw new Error("carte " + template + " non ouverte : " + JSON.stringify(await x.state()));
  };
  x.escape = () => p.key("Escape", "Escape", 27);
  x.codeMode = async () => {
    await p.click(button("__dlg()", "/diteur de code/"));
    await p.until(`!!__one("ha-yaml-editor", __dlg())`, 4000);
    await wait(500);
  };

  // --- Panneau Declutter Plus

  x.panel = `__one("declutter-plus-card-editor", __dlg())`;
  x.press = (pattern) => p.click(button(x.panel, pattern));
  x.title = () => p.js(`const t = __q("h2, h3", ${x.panel})[0]; return t ? __text(t) : null`);
  x.message = () => p.js(`const n = __one(".notice", ${x.panel}); return n ? __text(n) : null`);
  x.toasts = () => p.js("__toasts");
  x.fields = () => p.js(`return __q("input.text", ${x.panel}).map((i) => i.value)`);
  // saisie dans le n-ième champ du panneau
  x.fill = async (n, text) => {
    await p.click(`__q("input.text", ${x.panel})[${n}]`, { fx: 0.9 });
    await p.key("a", "KeyA", 65, { modifiers: 2, commands: ["selectAll"] });
    await p.type(text);
    await wait(200);
  };
  // valeur d'une variable de la carte ; le bloc « Variables » est replié si toutes ont un défaut
  x.setValue = async (name, text) => {
    const input = `__one("input, textarea", __q("ha-selector", ${x.panel}).find((s) => s.label === "${name}"))`;
    if (!(await p.until(`__visible(${input})`, 1000))) await p.click(`__one("details summary", ${x.panel})`);
    await p.click(input, { fx: 0.9 });
    await p.key("a", "KeyA", 65, { modifiers: 2, commands: ["selectAll"] });
    await p.type(text);
    await wait(200);
  };
  x.create = async (name, description) => {
    await x.press("/^Créer un template/");
    await wait(300);
    await x.fill(0, name);
    if (description) await x.fill(1, description);
  };

  // --- Gestion des templates

  x.popup = `__q("dialog[open]").find((d) => d.firstElementChild && d.firstElementChild.shadowRoot && __one(".popup-head", d))`;
  x.manage = async () => {
    await x.press("/^Gérer les templates$/");
    await p.until(`!!(${x.popup})`, 4000);
    await wait(500);
  };
  x.row = (name) => `__q(".tpl-row", ${x.popup}).find((r) => r.querySelector(".current").firstChild.textContent === "${name}")`;
  // déplie un template : ses champs apparaissent
  x.unfold = async (name) => {
    for (let i = 0; i < 4; i++) {
      await p.click(`__q("button", ${x.row(name)}).find((b) => /^Modifier$/.test(__text(b)))`);
      if (await p.until(`${x.row(name)}.classList.contains("open")`, 1500)) return;
    }
    throw new Error("template non déplié : " + name);
  };
  // ajoute suffix au nom d'un template, enregistre, et attend le message
  x.rename = async (name, suffix) => {
    await x.unfold(name);
    await wait(300);
    await p.click(`__q(".tpl-row.open input.text", ${x.popup})[0]`, { fx: 0.9 });
    await p.type(suffix);
    await wait(200);
    await p.click(`__q(".tpl-row.open button.action.primary", ${x.popup})[0]`);
    await p.until(`/renommé/i.test(__text(${x.popup}))`, 5000);
    await wait(400);
  };
  x.closeManage = async () => {
    await p.click(`__one(".popup-close", ${x.popup})`);
    await p.until(`!(${x.popup})`, 3000);
    await wait(400);
  };

  // --- Aperçu

  // barre de la n-ième carte du template ; card : n-ième carte Declutter Plus de l'aperçu
  x.bar = (n, card) => `__q("hui-card-edit-mode", __q("declutter-plus-card", __dlg())[${card || 0}])[${n}]`;
  x.edit = (n, card) => p.click(x.bar(n, card));
  // menu à trois points d'une carte de l'aperçu
  x.menu = async (n, pattern, card) => {
    await p.click(`__q("ha-icon-button, ha-icon-button-next, ha-dropdown ha-icon-button", ${x.bar(n, card)}).filter(__visible).pop()`);
    await wait(300);
    await p.click(`__q("ha-dropdown-item, ha-list-item, mwc-list-item, ha-md-menu-item", ${x.bar(n, card)}).find((i) => __visible(i) && ${pattern}.test(__text(i)))`);
  };
  x.add = async (card) => {
    await p.click(`__one(".dp-add", __q("declutter-plus-card", __dlg())[${card || 0}])`);
    if (!(await x.pickerOpen())) throw new Error("le sélecteur de cartes ne s'ouvre pas : " + JSON.stringify(await x.toasts()));
  };

  // --- Sélecteur de cartes

  x.pickerOpen = (ms) => p.until(`const k = __picker(); return !!(k && k._params && /Par carte/.test(__text(k)))`, ms || 6000);
  // un clic pendant l'animation d'ouverture, ou pendant que la liste se charge, peut se perdre
  x.byCard = async () => {
    for (let i = 0; i < 6; i++) {
      await wait(400);
      await p.click(`__q("ha-tab-group-tab, ha-tab, button", __picker()).find((t) => __visible(t) && /^Par carte$/.test(__text(t)))`);
      if (await p.until(`!!__one("hui-card-picker", __picker())`, 1500)) return;
    }
    throw new Error("onglet « Par carte » inaccessible");
  };
  x.pick = async (pattern) => {
    await x.byCard();
    const isShut = (ms) => p.until(`const k = __picker(); return !(k && k._params)`, ms);
    for (let i = 0; i < 6; i++) {
      await wait(500);
      // PC chargé : l'éditeur peut s'ouvrir bien après le clic, et le sélecteur se fermer pendant qu'on recommence
      if (i && (await isShut(1))) return;
      const failed = await p.click(`__q(".card", __picker()).find((c) => ${pattern}.test(__text(c.querySelector(".card-header") || c)))`, { fy: 0.2 }).then(() => null, (e) => e);
      if (await isShut(6000)) return;
      if (failed) throw failed;
    }
    throw new Error("carte " + pattern + " non choisie : sélecteur toujours ouvert");
  };
  // texte d'une carte markdown, saisi au clavier dans son éditeur
  x.write = async (text) => {
    await p.click(`__q(".cm-content, textarea", __dlg()).find(__visible)`, { ms: 15000 });
    await p.key("a", "KeyA", 65, { modifiers: 2, commands: ["selectAll"] });
    await p.type(text);
    await p.until(`__dlg()._cardConfig && __dlg()._cardConfig.content === ${JSON.stringify(text)}`, 4000);
  };
  // carte markdown ajoutée depuis l'aperçu, jusqu'au retour à la carte Declutter Plus
  x.addText = async (text, card) => {
    await x.add(card);
    await x.pick("/^Markdown/");
    await x.editor(`c.type === "markdown"`);
    await x.write(text);
    await x.save();
  };
  return x;
}

module.exports = { session, button };
