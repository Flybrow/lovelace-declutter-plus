"use strict";
// Dashboards au hasard, pleins d'homonymes : templates du même nom dans le stockage système, dans des
// bibliothèques, propres à un dashboard (1.x) et decluttering-card, en pile ou contenus les uns dans
// les autres. Un geste, puis Enregistrer ou Annuler : une carte qui affiche autre chose sans qu'une
// question l'ait annoncé est un défaut, comme un contenu perdu. storage.js évite ces mélanges, mais
// vérifie en plus la nouvelle version.
const { Server, client, User, DP, GRID, md, view } = require("../simulated");
const { random } = require("./generate");
const { contentsOf, stateOf, snapshot } = require("./screens");

const NAMES = ["A", "B", "C"];
const DASHBOARDS = ["lovelace", "autre", "mon-dash"];
const OWN = "declutter_plus_templates";
const DECL = "decluttering_templates";
const stored = (s) => Object.values(s.system).flatMap((x) => Object.values(x.templates || {}));
const contained = (raw) => (raw.card.cards || []).filter((x) => x.template);
const library = (r) => (r.chance(0.55) ? {} : { library: r.pick(["mon-dash", "mon-dash", "autre", "foo"]) });

// Un template n'en contient qu'un de nom supérieur (pas de boucle), parfois deux fois : ses deux
// cartes peuvent nommer des bibliothèques différentes
function templates(r, place, chance, nested) {
  const out = {};
  NAMES.forEach((name, i) => {
    if (!r.chance(chance)) return;
    const text = md("<" + name + " " + place + ">");
    if (!nested || i === 2 || !r.chance(0.35)) {
      out[name] = { card: text };
      return;
    }
    const inner = NAMES[i + 1 + r.int(2 - i)];
    out[name] = { card: { type: GRID, cards: [text].concat(r.list(1, r.chance(0.3) ? 2 : 1, () => DP(inner, library(r)))) } };
  });
  return out;
}

function world(r) {
  const system = {};
  if (r.chance(0.8)) system.declutter_plus = { version: 1, templates: templates(r, "système", 0.5, true) };
  if (r.chance(0.35)) system["declutter_plus_mon-dash"] = { version: 1, templates: templates(r, "bibliothèque mon-dash", 0.6, true) };
  if (r.chance(0.3)) system.declutter_plus_foo = { version: 1, templates: templates(r, "bibliothèque foo", 0.6, true) };
  const s = new Server({ system });
  // une bibliothèque et un dashboard du même nom, avec chacun ses templates : déplacement 1.x
  // interrompu, vérifié par old-storage.test.js
  const taken = (path) => "declutter_plus_" + path in system;
  const any = () => DP(r.pick(NAMES), library(r));
  DASHBOARDS.forEach((path) => {
    const config = { views: [view(r.list(3, 3, () => (r.chance(0.2) ? { type: "vertical-stack", cards: [any(), any()] } : any())))] };
    const own = !taken(path) && r.chance(0.5) ? templates(r, "1.x " + path, 0.5, true) : {};
    if (Object.keys(own).length) config[OWN] = own;
    if (r.chance(0.4)) config[DECL] = templates(r, "ancien " + path, 0.5, false);
    s.addDashboard(path, config);
  });
  return s;
}

// Chaque geste renvoie null s'il est impossible, ou ce qui doit changer : { edited: [avant, après] },
// { deleted: contenu }, {} ; closed : la gestion est déjà fermée
const deletable = (u, name) => u.row(name).querySelector(".tpl-actions .danger");
const gestures = {
  async rename({ u, name, seed }) { await u.rename(name, "N" + seed); return {}; },
  async renameTaken({ u, r, name }) { await u.rename(name, r.pick(NAMES.filter((x) => x !== name))); return {}; },
  async describe({ u, name }) { await u.rename(name, name, "description"); return {}; },
  async move({ u, name }) {
    await u.unfold(name);
    const link = u.find(/^Déplacer vers le stockage/, u.row(name));
    if (!link) return null;
    link.click();
    await u.idle();
    return {};
  },
  async migrate({ u }) {
    const link = u.find(/^(Déplacer vers le nouveau|Terminer le)/);
    if (!link) return null;
    link.click();
    await u.idle();
    return {};
  },
  async deleteRestore({ u, name }) {
    // le template de la carte ouverte : supprimé, elle n'en a plus
    if (!deletable(u, name) || JSON.stringify(u.config).includes('"' + name + '"')) return null;
    await u.deleteTemplate(name);
    await u.restore([...u.popup.querySelectorAll(".trash-row .name")].findIndex((x) => x.textContent === name));
    return {};
  },
  async remove({ u, name, shown }) {
    if (!deletable(u, name)) return null;
    await u.deleteTemplate(name);
    return { deleted: shown };
  },
  async importSame({ u, name }) { await u.importFile({ [name]: u.editor._templates()[name].raw }); return {}; },
  async importNew({ u, r }) {
    const name = r.pick(NAMES);
    if (u.editor._templates()[name]) return null;
    await u.importFile({ [name]: { card: md("<" + name + " importé>") } });
    return {};
  },
  async edit({ u, name, shown }) {
    await u.closeManage();
    if (!u.bars.length || u.editor._config.template !== name) return null;
    const next = shown.replace(/>$/, " v>");
    await u.edit(0, (x) => (x.content === shown ? md(next) : x));
    return { edited: [shown, next], closed: true };
  },
  async copyOriginals({ u }) {
    await u.closeManage();
    if (!(await u.offer())) return null;
    await u.click(/^Copier dans/);
    return { closed: true };
  }
};
const KINDS = Object.keys(gestures);

// Une carte en erreur affiche maintenant quelque chose, et le reste n'a pas changé
function repaired(before, after) {
  const old = before.split("+");
  if (!old.some((x) => /^erreur/.test(x))) return false;
  const now = after.split("+");
  let i = 0;
  return old.filter((x) => !/^erreur/.test(x)).every((x) => {
    while (i < now.length && now[i] !== x) i++;
    return i++ < now.length;
  });
}

// null : geste impossible dans ce monde
async function namesakes(seed, opts) {
  const o = opts || {};
  const r = random(seed);
  const s = world(r);
  const out = { seed, problems: [], log: [] };
  const start = await snapshot(s, DASHBOARDS);
  const state = stateOf(s);
  const path = r.pick(DASHBOARDS);
  const index = r.int(3);
  const c = await client(s, { urlPath: path, plugin: o.plugin });
  let kind = "";
  try {
    const u = await new User(c, ["views", 0, "sections", 0, "cards", index]).open();
    await u.manage();
    const name = r.pick(u.rows);
    if (!name) return null;
    kind = o.kind || r.pick(KINDS);
    const found = u.editor._templates()[name];
    // propre à un dashboard (home), mais contenu dans un template d'ailleurs, qui montre l'un ou l'autre
    // selon le dashboard : aucun geste ne peut garder les deux
    const isMixed = (home, names, named) => {
      const others = DASHBOARDS.filter((d) => d !== home).flatMap((d) => Object.values(s.own(d)));
      return stored(s).concat(others).some((raw) => contained(raw).some((x) => names.includes(x.template) && !(named && x.library === home)));
    };
    // ou dans un autre template de ce dashboard, qu'une bibliothèque (library: home) montre aussi ailleurs
    const isShared = (home) => {
      const configs = DASHBOARDS.filter((d) => d !== home).map((d) => s.resolve(d).config);
      return Object.values(s.own(home)).some((raw) => contained(raw).some((x) => x.template === name)) && JSON.stringify([configs, stored(s)]).includes('"library":"' + home + '"');
    };
    if (found.scope === "local" && (isMixed(path, [name]) || isShared(path))) return null;
    if (/^rename/.test(kind) && DASHBOARDS.some((d) => name in s.own(d) && (isMixed(d, [name]) || isShared(d)))) return null;
    // tous ceux d'une bibliothèque 1.x qu'on déplace, sauf là où elle est nommée ; contenus l'un dans l'autre,
    // d'autres dashboards y voient celui du stockage système
    const from = u.editor._entry().path;
    if (kind === "migrate" && DASHBOARDS.includes(from)) {
      const own = s.own(from);
      if (isMixed(from, Object.keys(own), true)) return null;
      if (Object.values(own).some((raw) => contained(raw).some((x) => x.template in own && !x.library && x.template in s.templates()))) return null;
    }
    c.confirms.length = 0;
    const done = await gestures[kind]({ u, r, name, seed, shown: contentsOf(found.raw)[0] });
    if (!done) return null;
    await s.idle(80);
    const messages = u.dialog._open ? u.notices.slice() : c.toasts.slice();
    if (!done.closed && u.popup) await u.closeManage();
    // carte dont le template vient d'être supprimé : HA refuse de l'enregistrer
    const save = r.chance(0.5) && u.config.template !== "";
    if (save) {
      await u.dialog.change(Object.assign(u.config, { note: 1 }));
      await u.idle();
      await u.save();
    } else await u.cancel();
    out.log.push([kind, name, "(" + found.scope + ")", "depuis", path, index, save ? "Enregistrer" : "Annuler"].join(" "), { questions: c.confirms.slice(), messages });
    if (!(await c.closed(4000))) out.problems.push({ action: kind, what: "boîte pas fermée" });
    await s.idle(80);
    if (c.errors.length) out.problems.push({ action: kind, what: "erreur JavaScript", found: c.errors.slice() });
    const told = c.confirms.some((x) => /existe déjà|existent déjà|existe\. Le remplacer|autre template du même nom|cartes afficheront celui-là/.test(x)) || messages.some((x) => /n'ont pas pu être lus ou mis à jour/.test(x));
    // une carte d'une autre bibliothèque, qui n'a pas ce template, garde l'original decluttering-card
    const isEdited = (a, b) => a.split("+").join() === b.split("+").map((x) => (x === done.edited[1] ? done.edited[0] : x)).join();
    const fine = (a, b) => (done.edited && isEdited(a, b)) || (done.deleted && a.includes(done.deleted)) || repaired(a, b);
    out.problems.push(...(await start.check({ told, fine })).map((x) => Object.assign({ action: kind }, x)));
  } catch (e) {
    out.problems.push({ action: kind, what: "arrêt : " + String((e && e.stack) || e).split("\n").slice(0, 3).join(" ") });
  } finally {
    c.close();
  }
  if (out.problems.length) out.start = state;
  return out;
}

module.exports = { namesakes, KINDS };
