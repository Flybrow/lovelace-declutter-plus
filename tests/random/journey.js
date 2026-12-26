"use strict";
// Parcours tiré au hasard : un utilisateur ouvre une carte Declutter Plus et enchaîne des
// gestes. Après chacun, l'état complet est relevé (pour comparer deux versions) et comparé à
// ce qui était attendu (model.js).
const { Server, client, User, look, clone, DP, view, DP_TYPE } = require("../simulated");
const g = require("./generate");
const model = require("./model");
const { outages } = require("./outages");

// autre dashboard : il a ses propres templates decluttering-card, que rien ne doit modifier
const other = (name) => ({ decluttering_templates: { ancien: { card: { type: "markdown", content: "[[x]]" } } }, views: [{ title: "Autre", cards: [DP(name), { type: "custom:decluttering-card", template: "T" }] }] });
const NEIGHBOUR = { type: "markdown", content: "voisine" };
const byName = (o) => Object.fromEntries(Object.entries(o || {}).sort(([a], [b]) => (a < b ? -1 : 1)));

// cartes natives affichées, dans l'ordre, piles dépliées
const leaves = (config) => {
  if (Array.isArray(config.cards) && /-stack$/.test(config.type)) return config.cards.flatMap(leaves);
  if (config.type === DP_TYPE && g.NESTED[config.template]) return model.shown(g.NESTED[config.template], config.variables).cards.flatMap(leaves);
  return [config];
};
const seen = (card) => {
  const lines = look(card);
  const title = lines.find((x) => typeof x === "string" && x.startsWith("titre : "));
  const pile = lines.find((x) => x.pile === "vertical-stack" && x.titre);
  return { titre: title ? title.slice(8) : pile ? pile.titre : null, erreurs: lines.filter((x) => /^erreur/.test(x)), cartes: lines.filter((x) => x.config).map((x) => x.config) };
};
const wanted = (raw, given) => {
  const s = model.shown(raw, given);
  return { titre: s.title === null ? null : String(s.title), erreurs: [], cartes: s.cards.flatMap(leaves) };
};

// Gestes possibles. Chacun reçoit { r, u, c, s, name, want, given, saved } et renvoie ce qui est
// attendu ensuite : { want, given } et { name } s'il change ; null si le geste est impossible.
const gestures = {
  async edit({ r, u, c, want, given }) {
    const index = r.int(g.cardsOf(want).length);
    const everywhere = r.chance(0.5);
    let ch;
    let skip = false;
    let nested = false;
    c.answers.push(everywhere);
    await u.edit(index, (shown) => {
      nested = shown.type === DP_TYPE;
      ch = g.change(r, shown);
      if (/Row$/.test(ch.kind) && g.ambiguous(shown)) {
        skip = true;
        return shown;
      }
      return model.applyChange(shown, ch);
    });
    c.answers.length = 0;
    const next = skip ? { raw: want, given } : model.edit(want, given, index, ch, everywhere);
    return { want: next.raw, given: next.given, note: { index, ch, everywhere, skip, nested }, asked: !!next.asked };
  },
  // carte Declutter Plus imbriquée : une de ses valeurs, saisie dans son propre panneau
  async editNested({ r, u, c, want, given }) {
    const places = g.cardsOf(want).map((x, i) => (x.type === DP_TYPE ? i : -1)).filter((i) => i >= 0);
    if (!places.length) return null;
    const index = r.pick(places);
    const everywhere = r.chance(0.5);
    const name = r.pick(["texte", "objet"]);
    const ch = { kind: "set", path: ["variables", name], value: "valeur " + r.int(1000) };
    c.answers.push(everywhere);
    await u.editNested(index, name, ch.value);
    c.answers.length = 0;
    const next = model.edit(want, given, index, ch, everywhere);
    return { want: next.raw, given: next.given, note: { index, ch, everywhere, nested: true }, asked: !!next.asked };
  },
  async cancel({ r, u, want, given }) {
    const index = r.int(g.cardsOf(want).length);
    await u.edit(index, (x) => Object.assign(x, { name: "abandonné" }), true);
    return { want, given, note: { index } };
  },
  async add({ r, u, want, given }) {
    const card = g.card(r, {}, 0);
    await u.add(card);
    return { want: model.actions.add(want, { card }), given, note: { card, nested: card.type === DP_TYPE } };
  },
  async paste({ r, u, want, given }) {
    const card = g.card(r, {}, 0);
    const index = r.int(g.cardsOf(want).length);
    await u.paste(index, card);
    return { want: model.actions.paste(want, { index, card }), given, note: { index, card } };
  },
  async duplicate({ r, u, want, given }) {
    const index = r.int(g.cardsOf(want).length);
    await u.duplicate(index);
    return { want: model.actions.duplicate(want, { index }), given, note: { index } };
  },
  async remove({ r, u, want, given }) {
    const n = g.cardsOf(want).length;
    if (n < 2) return null;
    const index = r.int(n);
    await u.remove(index);
    return { want: model.actions.remove(want, { index }), given, note: { index }, asked: true };
  },
  async move({ r, u, want, given }) {
    const n = g.cardsOf(want).length;
    if (n < 2) return null;
    const index = r.int(n);
    const to = (index + 1 + r.int(n - 1)) % n;
    await u.move(index, to);
    return { want: model.actions.move(want, { index, to }), given, note: { index, to } };
  },
  async setValue({ r, u, want, given }) {
    // champs des variables, après la liste des templates
    const label = [...u.panel.querySelectorAll("label.lbl")].filter((x) => x.nextElementSibling.localName === "input").map((x) => x.textContent);
    if (!label.length) return null;
    const name = r.pick(label);
    const value = r.chance(0.25) ? "" : "valeur " + r.int(1000);
    const known = model.defaultsOf(want);
    if (value === "" && !(name in known)) return null; // sans défaut ni valeur : rien à afficher
    await u.setValue(name, value);
    const next = Object.assign({}, given);
    if (value === "") delete next[name];
    else next[name] = value;
    return { want, given: next, note: { name, value } };
  },
  async makeVariable({ r, u, name: tpl, want, given }) {
    await u.manage();
    await u.unfold(tpl);
    const select = u.row(tpl).querySelector("select.text");
    const option = select && r.pick([...select.options].slice(1));
    if (!option) {
      await u.closeManage();
      return null;
    }
    const label = option.textContent;
    u.type(select, option.value);
    const path = label.split(" = ")[0].split(" › ").map((k) => (/^\d+$/.test(k) ? Number(k) : k));
    const name = [...u.row(tpl).querySelectorAll(".chip")].find((x) => x.querySelector("code").textContent === path.join(".")).firstChild.textContent.trim();
    u.row(tpl).querySelector(".actions .primary").click();
    await u.idle();
    await u.closeManage();
    return { want: model.link(want, path, name), given, note: { label, name } };
  },
  async removeVariable({ r, u, name: tpl, want, given }) {
    await u.manage();
    await u.unfold(tpl);
    // sans ✕ : variable sans valeur connue, le réglage ne peut pas devenir fixe
    const chip = r.pick([...u.row(tpl).querySelectorAll(".chip")].filter((x) => x.querySelector("button")));
    if (!chip) {
      await u.closeManage();
      return null;
    }
    const path = chip.querySelector("code").textContent.split(".").map((k) => (/^\d+$/.test(k) ? Number(k) : k));
    chip.querySelector("button").click();
    u.row(tpl).querySelector(".actions .primary").click();
    await u.idle();
    await u.closeManage();
    return { want: model.unlink(want, given, path), given, note: { path } };
  },
  async describe({ r, u, name, want, given }) {
    const description = "texte " + r.int(1000);
    await u.manage();
    await u.rename(name, name, description);
    await u.closeManage();
    return { want: Object.assign(clone(want), { description }), given, note: { description } };
  },
  async rename({ r, u, name, want, given }) {
    const next = "T" + (1 + r.int(1000));
    await u.manage();
    await u.rename(name, next);
    await u.closeManage();
    return { want, given, name: next, note: { next }, asked: true };
  },
  async deleteRestore({ u, name, want, saved }) {
    await u.manage();
    if (!u.row(name).querySelector(".tpl-actions .danger")) {
      await u.closeManage(); // template decluttering-card : rien à supprimer
      return null;
    }
    await u.deleteTemplate(name);
    await u.restore(0);
    await u.closeManage();
    // la carte ouverte n'est plus reliée : l'utilisateur annule et la rouvre
    await u.cancel();
    await u.c.closed();
    await u.open();
    return { want, given: clone(saved), note: {}, asked: true };
  },
  async saveReopen({ u, want, given }) {
    await u.save();
    await u.c.closed();
    await u.open();
    return { want, given, note: {}, saved: given };
  }
};
const NAMES = ["edit", "edit", "edit", "edit", "editNested", "add", "paste", "duplicate", "remove", "move", "move", "setValue", "makeVariable", "removeVariable", "describe", "rename", "deleteRestore", "saveReopen", "cancel"];

// État complet, sans dates ni identifiants
function snapshot(s, c, u, placed) {
  return {
    templates: byName(s.templates()),
    corbeille: s.trash().map((x) => ({ name: x.name, library: x.library, reason: x.reason, raw: x.raw })),
    dashboards: Object.fromEntries([...s.dash].map(([k, d]) => [k, clone(d.config)])),
    autres_donnees: Object.keys(s.system).sort(),
    questions: c.confirms.splice(0),
    messages: c.toasts.splice(0).concat(u.message || []),
    carte: u.dialog && u.dialog._open ? u.config : null,
    affichage: placed.map((x) => look(x._element)),
    erreurs: c.errors.splice(0)
  };
}

// Cartes qui affichent ce template, d'après les dashboards enregistrés : celui de ce dashboard
// (1.x ou decluttering-card) n'est affiché que là
function usages(s, name) {
  const shown = s.dash.get("lovelace").config;
  const own = (config) => name in (config.declutter_plus_templates || {});
  const shared = !own(shown) && name in s.templates();
  const counts = [...s.dash.values()].filter((d) => d.config === shown || (shared && !own(d.config))).map((d) => {
    const views = JSON.stringify(d.config.views);
    return views.split(JSON.stringify({ type: DP_TYPE, template: name }).slice(0, -1)).length - 1;
  });
  return { cartes: counts.reduce((a, b) => a + b, 0), dashboards: counts.filter(Boolean).length };
}
// et ce qu'en disent les questions posées
const told = (questions) => questions.map((q) => /utilisé par (\d+) carte\(s\) sur (\d+) dashboard/.exec(q)).filter(Boolean).map(([, a, b]) => ({ cartes: Number(a), dashboards: Number(b) }));

// opts : { plugin, steps, only, all (continuer après un écart), outages (coupures de connexion) } ;
// renvoie { seed, raw, own, origin, steps: [{ gesture, note, state, problems }], outages }
async function journey(seed, opts) {
  const o = Object.assign({ steps: 5 }, opts);
  const r = g.random(seed);
  const { raw, vars } = g.template(r);
  const own = g.values(r, vars, false);
  const others = [g.values(r, vars), g.values(r, vars)].map((v) => Object.assign({}, own, v));
  // template partagé, ou encore dans le dashboard : Declutter Plus 1.x ou decluttering-card
  const origin = r.pick(["shared", "shared", "shared", "local", "legacy"]);
  const old = origin === "local" ? { declutter_plus_templates: { T: raw } } : origin === "legacy" ? { decluttering_templates: { T: raw } } : {};
  const templates = Object.assign({ Z: { card: DP("T") } }, clone(g.NESTED), origin === "shared" ? { T: raw } : {});
  const s = new Server({ system: { declutter_plus: { version: 1, templates }, autre_extension: { a: 1 } } })
    .addDashboard("lovelace", Object.assign({ views: [view([DP("T", Object.keys(own).length ? { variables: own } : {}), NEIGHBOUR])] }, old))
    .addDashboard("autre", other("T"));
  const c = await client(s, { plugin: o.plugin, hurry: true, profile: r.pick(["2026.6", "2026.10", "2026.12"]) });
  const out = { seed, raw, own, origin, steps: [] };
  try {
    const placed = [];
    for (const v of others) placed.push(await c.place({ template: "T", variables: v }));
    placed.push(await c.place({ template: "Z" }));
    const u = await new User(c).open();
    let want = clone(raw);
    let given = own;
    let name = "T";
    let nested = "T"; // nom utilisé par le template qui contient celui-ci
    let far = "T"; // et par la carte de l'autre dashboard
    let saved = own; // valeurs enregistrées dans le dashboard
    const cuts = o.outages ? outages(s, g.random(seed + 500000)) : null;
    if (cuts) out.outages = cuts.log;
    for (let k = 0; k < o.steps; k++) {
      if (cuts) cuts.next();
      const gesture = o.only || r.pick(NAMES);
      let done;
      const shared = !!s.templates()[name];
      const count = usages(s, name);
      try {
        done = await gestures[gesture]({ r, u, c, s, name, want, given, saved });
      } catch (e) {
        out.steps.push({ gesture, note: {}, state: snapshot(s, c, u, placed), problems: [{ what: "geste impossible", found: String(e.stack).split("\n").slice(0, 3).join(" ") }] });
        break;
      }
      if (!done) continue;
      if (done.saved) saved = done.saved;
      want = done.want;
      given = done.given;
      if (done.name) {
        // l'original decluttering-card garde son nom, et ceux qui le contiennent aussi
        if (nested === name && (shared || origin !== "legacy")) nested = done.name;
        // un template propre à ce dashboard n'est pas celui que l'autre affiche
        if (far === name && shared) far = done.name;
        name = done.name;
        // Home Assistant redessine les cartes du dashboard avec leur nouveau nom
        others.forEach((v, i) => { placed[i].config = { type: DP_TYPE, template: name, variables: v }; });
        await u.idle();
      }
      const state = snapshot(s, c, u, placed);
      // modifié ou non, le template est lu là où il est rangé
      const stored = state.templates[name] || raw;
      const problems = [];
      const expect = (what, a, b) => {
        const d = model.firstDifference(a, b);
        if (d) problems.push(Object.assign({ what }, d));
      };
      others.forEach((v, i) => expect("affichage d'une autre carte", wanted(want, v), seen(placed[i])));
      // l'original decluttering-card, jamais modifié, reste affiché sous son ancien nom
      expect("affichage du template qui contient celui-ci", wanted(nested === name ? want : raw, {}), seen(placed[others.length]));
      const dialogCard = u.dialog && u.dialog._open && u.dialog._cardConfig;
      if (!dialogCard || dialogCard.type !== DP_TYPE) problems.push({ what: "retour à la carte Declutter Plus", found: dialogCard });
      else {
        expect("valeurs de la carte", given, dialogCard.variables || {});
        expect("template de la carte", name, dialogCard.template);
        expect("affichage de cette carte", model.shown(want, given).cards, model.shown(stored, given).cards);
      }
      expect("description", want.description, stored.description);
      expect("template qui contient celui-ci", { card: DP(nested) }, state.templates.Z);
      expect("autre dashboard", other(far), state.dashboards.autre);
      expect("templates decluttering-card", origin === "legacy" ? { T: raw } : undefined, state.dashboards.lovelace.decluttering_templates);
      expect("autres données système", { a: 1 }, s.system.autre_extension);
      expect("carte voisine", NEIGHBOUR, state.dashboards.lovelace.views[0].sections[0].cards[1]);
      if (!!done.asked !== state.questions.length > 0) problems.push({ what: done.asked ? "question manquante" : "question en trop", found: state.questions });
      told(state.questions).forEach((x) => expect("nombre de cartes annoncé", count, x));
      if (state.erreurs.length) problems.push({ what: "erreur JavaScript", found: state.erreurs });
      out.steps.push({ gesture, note: done.note, state, problems });
      if (problems.length && !o.all) break;
    }
  } finally {
    c.close();
  }
  return out;
}

// Lance des parcours, plusieurs à la fois : ils passent leur temps à attendre
async function journeys(seeds, opts, atOnce) {
  const results = [];
  const queue = seeds.slice();
  const worker = async () => {
    while (queue.length) {
      const seed = queue.shift();
      try {
        results.push(await journey(seed, opts));
      } catch (e) {
        results.push({ seed, steps: [], crash: String((e && e.stack) || e) });
      }
    }
  };
  await Promise.all(Array.from({ length: atOnce || 6 }, worker));
  return results.sort((a, b) => a.seed - b.seed);
}

module.exports = { journey, journeys, NAMES };
