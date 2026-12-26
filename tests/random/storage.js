"use strict";
// Rangement des templates au hasard : stockage système, stockage 1.x (dashboard caché ou
// ordinaire), templates propres à un dashboard, decluttering-card, option « library ». Quel que soit
// le geste, chaque carte de chaque dashboard doit afficher la même chose qu'avant (ou la nouvelle
// version du template modifié), et aucun contenu ne doit être perdu.
const { Server, client, User, DP, GRID, md, view } = require("../simulated");
const { random } = require("./generate");
const { outages } = require("./outages");
const { contentsOf, stateOf, display, cardAt } = require("./screens");

const NAMES = ["A", "B", "C"];
const LIBRARY = "mon-dash";
const OWN = "declutter_plus_templates";
const DECL = "decluttering_templates";

// Templates d'un stockage : contenu unique « <nom place> », et parfois une carte d'un autre
// template (inner). Un template contenu dans un autre, ou une copie de decluttering-card, peut
// montrer autre chose selon le dashboard ; ces cas, qu'aucun geste ne peut garder tels quels, sont
// évités : le template contenu (C, ou E dans une bibliothèque 1.x) n'est propre à aucun autre
// dashboard ; un dashboard qui sert de bibliothèque 1.x n'affiche de la principale que C ; les
// templates decluttering-card, jamais modifiés, ont d'autres noms et n'en contiennent pas, et leurs
// cartes ne nomment pas de bibliothèque.
function templates(r, place, names, inner) {
  return Object.fromEntries(names.map((name) => {
    const text = md("<" + name + " " + place + ">");
    if (!inner || name === inner.template || r.chance(0.6)) return [name, { card: text }];
    return [name, { card: { type: GRID, cards: [text, inner] } }];
  }));
}
const some = (r, p, names) => (names || NAMES).filter(() => r.chance(p));

function world(r) {
  const system = {};
  const main = r.pick(["system", "system", "1x"]);
  const second = r.pick(["system", "1x", "1x", "aucun"]);
  const inner = () => DP("C", second === "system" && r.chance(0.5) ? { library: LIBRARY } : {});
  const shared = templates(r, "partagé", some(r, 0.8), inner());
  if (main === "system") system.declutter_plus = { version: 1, templates: shared };
  if (second === "system") system["declutter_plus_" + LIBRARY] = { version: 1, templates: templates(r, "bibliothèque", some(r, 0.8), inner()) };
  const s = new Server({ system });
  const dashboards = ["lovelace", "autre", LIBRARY];
  dashboards.forEach((path, i) => {
    const old = r.chance(0.3) ? ["D" + i] : [];
    const library = path === LIBRARY && second === "1x";
    const own = library ? some(r, 0.8, ["A", "B", "E"]) : path === LIBRARY ? [] : some(r, 0.3, ["A", "B"]);
    const cards = r.list(3, 5, () => {
      const name = r.pick((library ? own.concat("C") : NAMES).concat(old));
      return DP(name, !old.includes(name) && r.chance(0.3) ? { library: LIBRARY } : {});
    });
    const config = { views: [view(cards)] };
    if (own.length) config[OWN] = templates(r, "1.x " + path, own, library ? DP("E", { library: LIBRARY }) : DP("C"));
    if (old.length) config[DECL] = templates(r, "ancien " + path, old);
    s.addDashboard(path, config);
  });
  // template 1.x d'un dashboard, utilisé sur un autre avec « library: <ce dashboard> »
  [["lovelace", "autre"], ["autre", "lovelace"]].forEach(([from, to]) => {
    const own = Object.keys(s.dash.get(from).config[OWN] || {});
    if (own.length && r.chance(0.4)) s.cards(to).push(DP(r.pick(own), { library: from }));
  });
  if (main === "1x" && Object.keys(shared).length) s.addDashboard("declutter-plus", { views: [], [OWN]: shared }, { show_in_sidebar: false });
  return { s, dashboards };
}

// contenu de tous les templates, où qu'ils soient
const stored = (s) => [...Object.values(s.system).map((x) => x.templates), ...[...s.dash.values()].map((d) => d.config[OWN])].flatMap((x) => Object.values(x || {}));

// Chaque geste reçoit { u, r, name (template déplié), shown (contenu du template) } et renvoie
// { edited: [avant, après] } ou { deleted: contenu } si l'affichage doit changer, sinon {} ; null
// s'il est impossible.
const gestures = {
  async rename({ u, name, next }) { await u.rename(name, next); return {}; },
  async renameTaken({ u, r, name }) {
    const other = r.pick(u.rows.filter((x) => x !== name));
    if (!other) return null;
    u.c.answers.push(true, false); // renommer : oui ; remplacer l'autre template : non
    await u.rename(name, other);
    return {};
  },
  async describe({ u, name }) { await u.rename(name, name, "description"); return {}; },
  async duplicate({ u, name }) { await u.duplicateTemplate(name); return {}; },
  async move({ u, name }) {
    await u.unfold(name);
    const link = u.find(/^Déplacer vers le stockage/, u.row(name));
    if (!link) return null;
    link.click();
    await u.idle();
    await u.c.server.idle(60);
    return {};
  },
  async migrate({ u }) {
    const link = u.find(/^(Déplacer vers le nouveau|Terminer le)/);
    if (!link) return null;
    link.click();
    await u.idle();
    await u.c.server.idle(60);
    return {};
  },
  async remove({ u, name, shown }) {
    if (!u.row(name).querySelector(".tpl-actions .danger")) return null;
    await u.deleteTemplate(name);
    return { deleted: shown };
  },
  async deleteRestore({ u, name }) {
    if (!u.row(name).querySelector(".tpl-actions .danger")) return null;
    await u.deleteTemplate(name);
    await u.restore([...u.popup.querySelectorAll(".trash-row .name")].findIndex((x) => x.textContent === name));
    return {};
  },
  async importFile({ u, r, name, shown, editor }) {
    const next = shown.replace(/>$/, " importé " + r.int(1000) + ">");
    const found = editor._templates()[name];
    if (stored(u.c.server).filter((raw) => JSON.stringify(raw).includes(shown)).length > 1) return null; // dupliqué : même contenu
    if (found.scope === "legacy" && u.config.library) return null; // va dans la bibliothèque de cette carte : les autres gardent l'original
    // le template du stockage système, que celui du dashboard masque ici, est remplacé aussi
    const both = found.scope !== "shared" && name in editor._entry().templates;
    await u.importFile({ [name]: JSON.parse(JSON.stringify(found.raw).split(shown).join(next)) });
    return { edited: [shown, next], replaced: both };
  },
  async edit({ u, r, name, shown }) {
    // depuis l'aperçu de la carte ouverte, si elle affiche ce template
    await u.closeManage();
    if (u.config.template !== name || !u.bars.length) return null;
    const next = shown.replace(/>$/, " v" + r.int(1000) + ">");
    await u.edit(0, () => md(next));
    return { edited: [shown, next], closed: true };
  }
};
const KINDS = ["rename", "rename", "rename", "renameTaken", "describe", "duplicate", "move", "move", "migrate", "migrate", "remove", "deleteRestore", "importFile", "importFile", "edit", "edit"];

// opts : { plugin, steps, cut } ; renvoie { seed, problems, log, outages }
async function storage(seed, opts) {
  const o = Object.assign({ steps: 3 }, opts);
  const r = random(seed);
  const { s, dashboards } = world(r);
  const out = { seed, problems: [], log: [], outages: [] };
  const everything = () => contentsOf(stateOf(s));
  const originals = () => [...s.dash].filter(([, d]) => d.config[DECL]).map(([path, d]) => [path, d.config[DECL]]);
  let before = await display(s, dashboards);
  let texts = everything();
  const decl = JSON.stringify(originals());
  const start = stateOf(s);
  const twins = new Set(); // contenus de templates dupliqués : ils ne disent plus lequel est affiché
  const cuts = o.cut ? outages(s, random(seed + 500000)) : null;
  if (cuts) out.outages = cuts.log;
  for (let k = 0; k < o.steps && !out.problems.length; k++) {
    const path = r.pick(dashboards);
    const c = await client(s, { urlPath: path, plugin: o.plugin, hurry: true });
    try {
      const index = r.int(s.cards(path).length);
      const u = await new User(c, ["views", 0, "sections", 0, "cards", index]).open();
      await u.manage();
      const name = r.pick(u.rows);
      const kind = r.pick(KINDS);
      if (name === undefined || !gestures[kind]) continue;
      const editor = u.editor; // seulement pour lire le contenu du template choisi
      const shown = contentsOf(editor._templates()[name].raw)[0];
      c.confirms.length = 0;
      if (cuts) cuts.next();
      const done = await gestures[kind]({ u, r, name, shown, editor, next: "N" + seed + "_" + k });
      if (!done) continue;
      if (cuts) cuts.stop();
      const messages = u.dialog._open ? u.notices.slice() : [];
      out.log.push([kind, name, shown, "depuis", path, index, JSON.stringify(s.cards(path)[index]), "questions", JSON.stringify(c.confirms), "messages", JSON.stringify(messages)].join(" "));
      if (!done.closed && u.popup) await u.closeManage();
      await (r.chance(0.5) ? u.save() : u.cancel());
      await c.closed();
      await s.idle(60);
      const problem = (what, detail) => out.problems.push(Object.assign({ action: kind, what }, detail));
      if (c.errors.length) problem("erreur JavaScript", { found: c.errors.slice() });

      const after = await display(s, dashboards);
      const replaced = done.replaced || (c.confirms.some((x) => /existe déjà/.test(x)) && kind !== "renameTaken"); // accepté : l'autre template est remplacé
      Object.keys(before).forEach((card) => {
        const [a, b] = [before[card], after[card]];
        if (/erreur/.test(a) || a === b || replaced) return;
        if (done.edited && b === a.split(done.edited[0]).join(done.edited[1])) return;
        if (done.deleted && a.includes(done.deleted)) return;
        problem("affichage changé", { card, config: cardAt(s, card), expected: a, found: b });
      });
      const failed = messages.some((x) => /^Rien n'a été modifié/.test(x)); // trop de coupures de suite : échec annoncé
      if (kind === "duplicate") twins.add(shown);
      if (done.edited && !replaced && !failed && !twins.has(done.edited[0])) {
        Object.keys(before).filter((card) => before[card].includes(done.edited[0]) && after[card] === before[card]).forEach((card) => problem("ancienne version encore affichée", { card, config: cardAt(s, card), expected: done.edited[1], found: after[card] }));
      }
      const now = everything();
      // la corbeille garde la version d'avant une série de modifications, pas chaque étape (v…)
      const lost = texts.filter((x) => !now.includes(x) && !/ v\d+>$/.test(x));
      if (lost.length) problem("contenu perdu", { found: lost });
      if (JSON.stringify(originals()) !== decl) problem("decluttering_templates modifié", { expected: JSON.parse(decl), found: originals() });
      before = after;
      texts = now;
    } catch (e) {
      out.problems.push({ action: "arrêt", what: String((e && e.stack) || e).split("\n").slice(0, 3).join(" ") });
    } finally {
      c.close();
    }
  }
  if (out.problems.length) out.start = start;
  return out;
}

module.exports = { storage };
