"use strict";
// Plusieurs gestes de gestion dans la même boîte (carte existante, pile ou nouvelle carte), puis
// Enregistrer ou Annuler : aucun ne doit changer ce qu'affichent les cartes, sauf si une question l'a
// annoncé, ni perdre un contenu.
const { Server, client, User, DP, GRID, md, view } = require("../simulated");
const { random } = require("./generate");
const { snapshot } = require("./screens");

const NAMES = ["A", "B", "C"];
const OWN = "declutter_plus_templates";
const DECL = "decluttering_templates";
const DASHBOARDS = ["mon-dash", "autre"];
const PLACES = ["système", "1.x propre", "1.x bibliothèque", "mixte", "decluttering"];
const KINDS = ["rename", "rename", "rename", "describe", "move", "deleteRestore", "duplicate", "importSame", "migrate", "reuse", "reuse"];

// templates de ce stockage ; nested : certains en contiennent un autre, de nom supérieur (pas de boucle)
function templates(r, place, chance, nested) {
  const out = {};
  NAMES.forEach((name, i) => {
    if (!r.chance(chance)) return;
    const text = md("<" + name + " " + place + ">");
    out[name] = { card: nested && i < 2 && r.chance(0.35) ? { type: GRID, cards: [text, DP(NAMES[i + 1 + r.int(2 - i)], nested)] } : text };
  });
  return out;
}

function world(r) {
  const place = r.pick(PLACES);
  const extra = place === "1.x bibliothèque" ? { library: "mon-dash" } : {};
  const s = new Server({ system: place === "système" || place === "mixte" ? { declutter_plus: { version: 1, templates: templates(r, "système", 0.85, {}) } } : {} });
  s.users.u1 = { declutter_plus_prefs: { skip_decluttering_import: true } };
  const here = {};
  if (/^1\.x/.test(place)) here[OWN] = templates(r, "1.x", 0.9, extra);
  if (place === "mixte") here[OWN] = templates(r, "1.x", 0.4, null);
  if (place === "decluttering") here[DECL] = templates(r, "ancien", 0.9, null);
  if (here[OWN] && !Object.keys(here[OWN]).length) delete here[OWN];
  const all = () => NAMES.filter(() => r.chance(0.7)).map((name) => DP(name, extra));
  const any = () => DP(r.pick(NAMES), extra);
  const kind = r.pick(["existante", "existante", "pile", "nouvelle"]);
  const first = kind === "pile" ? { type: "vertical-stack", cards: [any(), any()] } : any();
  s.addDashboard("mon-dash", Object.assign({ views: [view([first, ...all()])] }, here))
    .addDashboard("autre", { views: [view(place === "1.x propre" || place === "decluttering" ? [md("<rien>")] : all())] });
  return { s, place, kind, any, extra };
}

// Chaque geste renvoie ce qu'il a fait, ou null s'il est impossible. free : noms libérés ; orphans : cartes dont
// le template a été supprimé
const gestures = {
  async rename({ u, r, name, free, seed }) {
    const reuse = free.filter((x) => !u.rows.includes(x));
    const next = reuse.length && r.chance(0.6) ? r.pick(reuse) : "N" + seed + "_" + free.length;
    await u.rename(name, next);
    free.push(name);
    return "renommer " + name + " en " + next;
  },
  async describe({ u, name }) { await u.rename(name, name, "description"); return "décrire " + name; },
  async move({ u, name }) {
    await u.unfold(name);
    const link = u.find(/^Déplacer vers le stockage/, u.row(name));
    if (!link) return null;
    link.click();
    await u.idle();
    return "déplacer " + name;
  },
  async deleteRestore({ u, name }) {
    // le template de la carte ouverte : supprimé, elle n'en a plus
    if (!u.row(name).querySelector(".tpl-actions .danger") || JSON.stringify(u.config).includes('"' + name + '"')) return null;
    await u.deleteTemplate(name);
    await u.restore([...u.popup.querySelectorAll(".trash-row .name")].findIndex((x) => x.textContent === name));
    return "supprimer puis restaurer " + name;
  },
  async duplicate({ u, name }) { await u.duplicateTemplate(name); return "dupliquer " + name; },
  async importSame({ u, name }) {
    await u.importFile({ [name]: u.editor._templates()[name].raw });
    return "importer le même " + name;
  },
  // nom libéré, repris par un nouveau template ; un autre administrateur en ajoute une carte, puis il est supprimé
  async reuse({ u, s, r, free, orphans, extra }) {
    const names = free.filter((x) => !u.rows.includes(x));
    if (!names.length) return null;
    const name = r.pick(names);
    await u.importFile({ [name]: { card: md("<" + name + " repris>") } });
    if (!u.rows.includes(name)) return null;
    s.cards("mon-dash").push(DP(name, extra));
    s.online();
    await s.idle(40);
    await u.deleteTemplate(name);
    orphans.push(name);
    return "reprendre le nom " + name + ", puis supprimer";
  },
  async migrate({ u }) {
    const link = u.find(/^(Déplacer vers le nouveau|Terminer le)/);
    if (!link) return null;
    link.click();
    await u.idle();
    return "nouveau stockage";
  }
};

async function session(seed, opts) {
  const o = opts || {};
  const r = random(seed);
  const { s, place, kind, any, extra } = world(r);
  const out = { seed, problems: [], log: [place, kind] };
  const start = await snapshot(s, DASHBOARDS);
  const c = await client(s, { urlPath: "mon-dash", plugin: o.plugin });
  // remplacer un template, ou en afficher un autre ailleurs : la question l'a annoncé
  const told = () => c.confirms.some((x) => /existe déjà|existent déjà|existe\. Le remplacer|autre template du même nom/.test(x));
  const check = async (when) => out.problems.push(...(await start.check({ told: told(), fine: (a) => /erreur/.test(a) })).map((x) => Object.assign({ action: when }, x)));
  try {
    const u = new User(c);
    await (kind === "nouvelle" ? u.newCard(any()) : u.open());
    await u.manage();
    const free = [];
    const orphans = [];
    for (let k = 2 + r.int(3); k > 0 && !told(); k--) {
      const name = r.pick(u.rows);
      if (!name) break;
      const done = await gestures[r.pick(KINDS)]({ u, s, r, name, free, orphans, extra, seed });
      await s.idle(50);
      if (done) out.log.push(done);
    }
    await check("gestion");
    await u.closeManage();
    if (r.chance(0.7)) {
      await u.dialog.change(Object.assign(u.config, kind === "pile" ? { title: "x" } : { grid_options: { columns: 6 } }));
      await u.idle();
      await u.save();
      out.log.push("Enregistrer");
    } else {
      await u.cancel();
      out.log.push("Annuler");
    }
    if (!(await c.closed(4000))) out.problems.push({ action: "fin", what: "boîte pas fermée", found: c.toasts });
    await s.idle(80);
    await check("fin");
    const names = s.cards("mon-dash").map((x) => x.template);
    if (!told()) orphans.filter((x) => !names.includes(x)).forEach((x) => out.problems.push({ action: "fin", what: "carte d'un template supprimé passée à un autre", expected: x, found: names }));
    if (c.errors.length) out.problems.push({ action: "fin", what: "erreur JavaScript", found: c.errors.slice() });
  } catch (e) {
    out.problems.push({ action: "arrêt", what: String((e && e.stack) || e).split("\n").slice(0, 3).join(" ") });
  } finally {
    c.close();
  }
  return out;
}

module.exports = { session };
