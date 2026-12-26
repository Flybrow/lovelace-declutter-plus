"use strict";
// Gestes enchaînés sans attendre la fin des écritures, puis Enregistrer aussitôt (parfois suivi
// d'Annuler, qui reste actif). La carte, les autres cartes et le template doivent être ceux attendus.
const { Server, client, User, clone, until, wait, DP, GRID, md, view, lib, shows, brief } = require("../simulated");
const { random } = require("./generate");
const { cardAt } = require("./screens");

const DASHBOARDS = ["mon-dash", "autre"];
const T = () => ({ card: { type: GRID, cards: [md("un [[n]]"), md("deux"), md("trois")] }, default: [{ n: "1" }] });

// Chaque geste rend la main sans attendre ; il renvoie ce qu'il a fait, ou null s'il est impossible.
// t : { name, texts } : template attendu à la fin
const bar = (u, index) => (u.bars[index] ? { path: u.bars[index].path } : null);
const question = async (u, act) => {
  const asked = u.c.confirms.length;
  act();
  await until(() => u.c.confirms.length > asked, 3000);
};
const manage = async (u, name) => {
  await u.manage();
  await u.unfold(name);
  return [...u.row(name).querySelectorAll("input.text")];
};
const escape = (u) => u.c.fire(u.c.ha.shadowRoot.querySelector("dialog"), "cancel");
const gestures = {
  async duplicate({ u, t }) {
    if (!bar(u, 1)) return null;
    u.c.fire(u.bars[1], "ll-duplicate-card", bar(u, 1));
    t.texts.splice(2, 0, t.texts[1]);
    return "dupliquer";
  },
  async paste({ u, t }) {
    if (!bar(u, 0)) return null;
    u.c.setClipboard(md("collée"));
    u.c.fire(u.bars[0], "ll-paste-card", bar(u, 0));
    t.texts.splice(1, 0, "collée"); // juste après cette carte
    return "coller";
  },
  async remove({ u, t }) {
    if (!bar(u, 2)) return null;
    await question(u, () => u.c.fire(u.bars[2], "ll-delete-card", bar(u, 2)));
    t.texts.splice(2, 1);
    return "retirer";
  },
  async rename({ u, t }) {
    const [input] = await manage(u, t.name);
    u.type(input, t.name + "x");
    await question(u, () => u.row(t.name).querySelector(".actions .primary").click());
    escape(u);
    t.name += "x";
    return "renommer";
  },
  async describe({ u, r, t }) {
    const inputs = await manage(u, t.name);
    u.type(inputs[1], "note " + r.int(1000));
    u.row(t.name).querySelector(".actions .primary").click();
    escape(u);
    return "décrire";
  },
  async move({ u, t }) {
    await manage(u, t.name);
    const link = u.find(/^Déplacer vers le stockage/, u.row(t.name));
    if (link) link.click();
    escape(u);
    return link ? "déplacer" : null;
  }
};

async function hurry(seed, opts) {
  const o = opts || {};
  const r = random(seed);
  const place = r.pick(["système", "1.x propre", "1.x bibliothèque", "decluttering"]);
  const extra = place === "1.x bibliothèque" ? { library: "mon-dash" } : {};
  const latency = r.pick([5, 20, 40]);
  const kind = r.pick(["existante", "pile", "nouvelle"]);
  const s = new Server({ latency: () => latency, system: lib(Object.assign({ U: { card: md("u") } }, place === "système" ? { T: T() } : {})) });
  s.users.u1 = { declutter_plus_prefs: { skip_decluttering_import: true } };
  const here = place === "système" ? {} : { [place === "decluttering" ? "decluttering_templates" : "declutter_plus_templates"]: { T: T() } };
  const first = kind === "pile" ? { type: "vertical-stack", cards: [DP("T", extra), DP("T", extra)] } : DP("T", extra);
  s.addDashboard("mon-dash", Object.assign({ views: [view([first, DP("T", extra)])] }, here))
    .addDashboard("autre", { views: [view([place === "système" || extra.library ? DP("T", extra) : md("x")])] });
  const c = await client(s, { urlPath: "mon-dash", plugin: o.plugin });
  const out = { seed, problems: [], log: [place, kind, latency + " ms"] };
  const problem = (what, detail) => out.problems.push(Object.assign({ what }, detail));
  const t = { name: "T", texts: ["un 1", "deux", "trois"] };
  try {
    const u = new User(c);
    await (kind === "nouvelle" ? u.newCard(DP("T", extra)) : u.open());
    if (r.chance(0.5)) {
      await u.edit(1, (x) => x, true);
      out.log.push("éditeur d'une carte ouvert puis annulé");
    }
    await u.dialog.change(Object.assign(u.config, kind === "pile" ? { title: "Titre" } : { grid_options: { columns: 6 } }));
    await u.idle();
    for (let k = 1 + r.int(2); k > 0; k--) {
      await until(() => u.editor && !u.editor.hasAttribute("inert"), 4000);
      const done = await gestures[r.pick(Object.keys(gestures))]({ u, r, t });
      if (done) out.log.push(done);
      await wait(r.pick([0, 0, 10, 60, 150]));
    }
    const saving = u.dialog.save();
    if (r.chance(0.4)) {
      await wait(5);
      u.dialog.cancel();
      out.log.push("Enregistrer puis Annuler");
    } else out.log.push("Enregistrer");
    if (!(await Promise.race([saving.then(() => true), wait(10000).then(() => false)]))) problem("l'enregistrement ne finit pas");
    if (!(await c.closed(3000))) problem("boîte encore ouverte", { found: [u.message, c.toasts] });
    await s.idle(150);
    if (c.toasts.length) problem("message inattendu", { found: c.toasts.slice() });
    if (c.errors.length) problem("erreur JavaScript", { found: c.errors.slice() });

    const cards = s.cards("mon-dash");
    if (cards.length !== (kind === "nouvelle" ? 3 : 2)) problem("nombre de cartes", { found: cards });
    const own = kind === "nouvelle" ? 2 : 0;
    const saved = cards[own] || {};
    if (!(kind === "pile" ? saved.title : saved.grid_options)) problem("réglage de la carte perdu", { found: saved });
    const all = Object.assign({}, s.dash.get("mon-dash").config.decluttering_templates, s.templates(), s.own("mon-dash"));
    const wanted = t.texts.join("+");
    if (brief(all[t.name] || {}) !== wanted.replace("un 1", "un [[n]]")) problem("template", { expected: t, found: clone(all) });
    for (const path of DASHBOARDS) {
      (await shows(s, path)).forEach((text, i) => {
        const expected = path === "mon-dash" && i === own && kind === "pile" ? wanted + "+" + wanted : cardAt(s, path + " " + i).type === "markdown" ? "x" : wanted;
        if (text !== expected) problem("affichage", { card: path + " " + i, config: cardAt(s, path + " " + i), expected, found: text });
      });
    }
  } catch (e) {
    problem("arrêt : " + String((e && e.stack) || e).split("\n").slice(0, 3).join(" "));
  } finally {
    c.close();
  }
  return out;
}

module.exports = { hurry };
