"use strict";
// Enregistrement d'une carte du dashboard : dashboard de départ, gestes, et lecture en bref de ce qui s'y
// trouve ensuite. « T4 » : carte du template T, sur quatre colonnes.
const { Server } = require("./server");
const { User } = require("./user");
const { clone, until, wait } = require("./tools");
const { tpl, grid, view, lib } = require("./fixtures");

const OWN = "declutter_plus_templates";
const SAVE = { type: "lovelace/config/save" };
const VERSIONS = ["2026.10", "2026.12"]; // HA enregistre une carte existante autrement depuis 2026.11
const KINDS = ["existante", "nouvelle"];
const PLACES = ["système", "1.x"]; // où sont les templates : dans l'un ou l'autre cas, le geste écrit autre chose
const at = (index) => ["views", 0, "sections", 0, "cards", index];
const width = (columns) => ({ grid_options: { columns } });
const name = (x) => (x ? (x.content || x.template || x.type) + (x.grid_options ? x.grid_options.columns : "") : "vide");
const names = (s, path) => s.cards(path || "lovelace").map(name).join();
const own = (s, path) => Object.keys(s.own(path || "lovelace")).join();
const inSections = (config) => config.views[0].sections.map((x) => x.cards.map(name).join()).join("|");
// cartes que la page montre
const page = (c) => c.root.lovelace.config.views[0].sections[0].cards.map(name).join();

const server = (cards, place) => {
  const templates = { T: grid("t", "t bis"), U: grid("u") };
  const s = new Server({ system: lib(place === "1.x" ? { Z: tpl("z") } : templates) });
  s.users.u1 = { declutter_plus_prefs: { skip_decluttering_import: true } };
  return s.addDashboard("lovelace", Object.assign({ views: [view(cards)] }, place === "1.x" ? { [OWN]: templates } : {}));
};
// ouvre la carte existante de cette place, ou en ajoute une
const open = async (c, what) => {
  const u = new User(c, typeof what === "number" ? at(what) : undefined);
  return typeof what === "number" ? u.open() : u.newCard(what);
};
// geste qui change aussi le dashboard : U renommé, ou T (1.x) modifié, donc déplacé
const change = (u, place) => (place === "1.x" ? u.duplicate(1) : u.renameTemplate("U", "U2"));
const changed = (cards, place) => (place === "1.x" ? cards : cards.replace("U", "U2"));
// change le template T sans attendre la fin de l'écriture, enregistre la carte, puis Annuler
// aussitôt : la boîte se ferme, l'enregistrement continue
const saveAndLeave = async (u) => {
  u.c.fire(u.bars[1], "ll-duplicate-card", { path: u.bars[1].path });
  const saving = u.dialog.save();
  await wait(5);
  u.dialog.cancel();
  await u.c.closed(1000);
  return { saving };
};
// même chose sans toucher au template : la page montre déjà la carte, dont le message attend la lecture du
// dashboard. Celle-ci ne finit que quand le test attend saving, ou appelle go()
const leaveShown = async (u, s, what) => {
  let go;
  let reads = 0;
  const held = new Promise((resolve) => { go = resolve; });
  s.latency = (message) => (message.type === "lovelace/config" && !reads++ ? held : 20);
  const saved = u.dialog.save();
  await until(() => (what || /4/).test(page(u.c)), what ? 100 : 1500);
  u.dialog.cancel();
  await u.c.closed(1000);
  return { go, saving: { then: (...next) => { go(); return saved.then(...next); } } };
};
// deuxième carte (template U), ouverte pendant ce temps : change sa largeur, sans attendre le serveur
const secondCard = async (u) => {
  const { _params } = await u.c.shown((x) => x.template === "U");
  await wait(20);
  await u.dialog.change(Object.assign(u.config, width(8)));
  await until(() => u.dialog._params === _params && u.dialog.isDirtyState, 1500);
};
// geste de l'utilisateur avec Home Assistant, sur le dashboard affiché : act(cartes de la première section, vues)
const native = (c, act) => {
  const next = clone(c.root.lovelace.config);
  act(next.views[0].sections[0].cards, next.views);
  return c.root.lovelace.saveConfig(next);
};

module.exports = { SAVE, VERSIONS, KINDS, PLACES, at, width, name, names, own, inSections, page, server, open, change, changed, saveAndLeave, leaveShown, secondCard, native };
