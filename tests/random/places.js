"use strict";
// Cartes enregistrées pendant que leur dashboard change : cartes, sections et vues ajoutées,
// déplacées ou supprimées, ici ou dans un autre onglet, dashboard quitté puis rouvert, refus et
// réponses perdues. Le modèle fait les mêmes gestes l'un après l'autre : à la fin, le dashboard
// enregistré est le même, et la page le montre. Une question n'est posée que pour une carte disparue ; la
// réponse est Annuler. Ensuite, un changement fait ailleurs est toujours annoncé, et ↶ retire d'une seule
// pression ce qu'une carte vient de changer.
const { Server, client, User, clone, until, wait, DP, md, grid, view, lib } = require("../simulated");
const { random } = require("./generate");

const SAVE = { type: "lovelace/config/save" };
const GONE = /^(Cette carte ou sa section n'est plus dans le dashboard|Rien n'a été enregistré)/;

// chaque carte a un numéro, chaque vue un titre, et chaque section commence par une carte de titre
// (elle n'a pas d'autre nom) : on les retrouve où qu'elles soient
const card = (id) => DP("T", { variables: { id } });
const section = (key, ...cards) => ({ type: "grid", cards: [{ type: "heading", heading: key }].concat(cards) });
const idOf = (x) => (x.variables ? x.variables.id : null);
const sections = (config) => config.views.flatMap((v, i) => v.sections.map((x, j) => ({ v, cards: x.cards, key: x.cards[0].heading, index: j, path: ["views", i, "sections", j, "cards"] })));
const idsOf = (config) => sections(config).flatMap((x) => x.cards.slice(1).map(idOf));
const inSection = (config, key) => sections(config).find((x) => x.key === key) || null;
const find = (config, id) => {
  const found = sections(config).map((x) => Object.assign(x, { at: x.cards.findIndex((y) => idOf(y) === id) })).find((x) => x.at !== -1);
  return found ? { cards: found.cards, at: found.at, key: found.key, path: found.path.concat(found.at) } : null;
};
const text = (config) => config.views.map((v) => v.title + "(" + v.sections.map((x) => x.cards.map((y) => (y.heading || idOf(y)) + (y.grid_options ? "/" + y.grid_options.columns : "")).join(",")).join(" ") + ")").join(" ");

// Gestes sur le dashboard, avec Home Assistant : chacun rend [description, changement d'une config]. Les
// ajouts et les déplacements vont au début, là où ils ne dépendent pas des cartes encore en attente.
const first = (list, index) => list.unshift(list.splice(index, 1)[0]);
const afterTitle = (cards, x) => cards.splice(1, 0, x);
const acts = {
  removeCard: ({ r, ids, busy, open }) => { const pick = ids.filter((x) => busy.has(x)); const id = r.chance(0.4) && ids.includes(open) ? open : r.pick(pick.length && r.chance(0.5) ? pick : ids); return ["supprime " + id, (x) => { const f = find(x, id); if (f) f.cards.splice(f.at, 1); }]; },
  addCard: ({ r, keys, next }) => { const id = next(); const key = r.pick(keys); return ["ajoute " + id + " dans " + key, (x) => { const f = inSection(x, key); if (f) afterTitle(f.cards, card(id)); }]; },
  moveCard: ({ r, ids }) => { const id = r.pick(ids); return ["déplace " + id + " au début", (x) => { const f = find(x, id); if (f) afterTitle(f.cards, f.cards.splice(f.at, 1)[0]); }]; },
  moveAway: ({ r, ids, keys, busy }) => {
    const pick = ids.filter((x) => busy.has(x)); // de préférence une carte ouverte, ou qui s'enregistre
    const id = r.pick(pick.length && r.chance(0.5) ? pick : ids);
    const key = r.pick(keys);
    return ["déplace " + id + " dans " + key, (x) => { const f = find(x, id); const to = inSection(x, key); if (f && to) afterTitle(to.cards, f.cards.splice(f.at, 1)[0]); }];
  },
  removeSection: ({ r, keys }) => { const key = r.pick(keys); return ["supprime " + key, (x) => { const f = inSection(x, key); if (f) f.v.sections.splice(f.index, 1); }]; },
  moveSection: ({ r, keys }) => { const key = r.pick(keys); return ["déplace " + key + " au début", (x) => { const f = inSection(x, key); if (f) first(f.v.sections, f.index); }]; },
  addSection: ({ r, titles, next }) => { const id = next(); const title = r.pick(titles); return ["ajoute s" + id + " dans " + title, (x) => { const v = x.views.find((y) => y.title === title); if (v) v.sections.unshift(section("s" + id, card(id))); }]; },
  removeView: ({ r, titles }) => { const title = r.pick(titles); return ["supprime " + title, (x) => { x.views = x.views.filter((v) => v.title !== title); }]; },
  moveView: ({ r, titles }) => { const title = r.pick(titles); return ["déplace " + title + " au début", (x) => { const i = x.views.findIndex((v) => v.title === title); if (i !== -1) first(x.views, i); }]; },
  addView: ({ next }) => { const id = next(); return ["ajoute v" + id, (x) => { x.views.unshift({ title: "v" + id, sections: [section("s" + id, card(id))] }); }]; }
};

async function places(seed, opts) {
  const o = opts || {};
  const r = random(seed);
  const profile = r.pick(["2026.6", "2026.10", "2026.12"]);
  const path = r.pick(["lovelace", "mon-dash"]); // HA garde en mémoire celui par défaut, et relit les autres
  const latency = r.pick([15, 40, 80]);
  let count = 0;
  const next = () => ++count;
  const start = { views: r.list(1, 2, (i) => ({ title: "AB"[i], sections: r.list(1, 2, (j) => section("AB"[i] + j, ...r.list(1, 3, () => card(next())))) })) };
  const s = new Server({ latency: () => latency, system: lib({ T: grid("[[id]]", "bis") }) });
  s.users.u1 = { declutter_plus_prefs: { skip_decluttering_import: true } };
  s.addDashboard("lovelace", { views: [view([md("accueil")])] }).addDashboard("ailleurs", { views: [view([md("ailleurs")])] });
  s.addDashboard(path, start);
  const c = await client(s, { profile, urlPath: path, plugin: o.plugin });
  c.w.confirm = () => false;
  const u = new User(c);
  const out = { seed, problems: [], log: [profile, path, latency + " ms", text(start)] };
  const problem = (what, detail) => out.problems.push(Object.assign({ what }, detail));

  const model = clone(start);
  const page = () => c.root.lovelace.config;
  const pending = []; // enregistrements en cours, boîte fermée : { id, saving }
  const mine = new Set(); // cartes enregistrées ici, encore surveillées
  const twins = new Set(); // cartes qui ont une copie identique : on ne saurait plus dire laquelle change
  const added = new Set(); // nouvelles cartes enregistrées ici : supprimées aussitôt ailleurs, elles reviennent parfois
  let stale = false; // un autre onglet a changé le dashboard, cette page ne le sait pas encore
  let gone = 0; // cartes supprimées avant ou pendant leur enregistrement, ou juste après dans un autre onglet : un message est permis pour chacune
  let back = false; // le dashboard vient d'être rouvert
  const settle = async () => {
    await Promise.all(pending.map((x) => x.saving)); // Annuler rend la main avant la fin
    await s.idle(40);
    pending.length = 0;
  };
  // geste avec Home Assistant ; elsewhere : dans un autre onglet, pendant que la carte open est ouverte ici
  const change = (elsewhere, open) => {
    const from = elsewhere ? s.dash.get(path).config : page();
    const ids = idsOf(from).filter((x) => !twins.has(x));
    const keys = sections(from).map((x) => x.key);
    const busy = new Set(pending.map((x) => x.id).concat(open));
    if (keys.length < 2 || ids.length < 2) return;
    const titles = from.views.map((v) => v.title);
    const names = Object.keys(acts).concat(open ? ["removeCard", "removeCard"] : []).filter((x) => x !== "removeView" || titles.length > 1);
    const name = r.pick(names);
    const [what, act] = acts[name]({ r, ids: elsewhere && name === "removeCard" ? ids.filter((x) => !added.has(x)) : ids, keys, busy, open, titles, next });
    const config = clone(from);
    act(config);
    if (sections(config).length < 1) return;
    const kept = new Set(pending.map((x) => x.id).concat(elsewhere ? [...mine] : []));
    const left = () => idsOf(model).filter((x) => kept.has(x)).length; // deux jumelles : deux cartes
    const before = left();
    act(model);
    gone += before - left();
    out.log.push((elsewhere ? "autre onglet : " : "") + what);
    if (elsewhere) {
      stale = true;
      s.write(path, config);
    } else c.root.lovelace.saveConfig(config);
  };

  try {
    for (let step = 3 + r.int(3); step > 0; step--) {
      const act = r.pick(["save", "save", "save", "change", "change", "leave"]);
      if (act === "change" && !stale) {
        // changer le dashboard demande à l'utilisateur plus de temps qu'à une réponse du serveur
        if (back) await wait(3 * latency + 100);
        change(false);
      }
      back = act === "leave";
      if (back) {
        out.log.push("va ailleurs et revient");
        await c.go("ailleurs");
        await wait(r.pick([0, 30, 200]));
        await c.go(path);
        if (path !== "lovelace") stale = false; // HA relit celui-ci seulement s'il a changé pendant l'absence
      }
      if (act !== "save") {
        await wait(r.pick([0, 10, 50]));
        continue;
      }
      // une carte est ouverte, sa largeur change, et elle est enregistrée ; son enregistrement précédent
      // attend peut-être encore
      const ids = idsOf(page()).filter((x) => !twins.has(x));
      const kind = ids.length ? r.pick(["existante", "nouvelle", "dupliquée", "jumelle"]) : "nouvelle";
      const columns = 100 + next();
      const id = kind === "existante" || kind === "jumelle" ? r.pick(ids) : next();
      const source = kind === "nouvelle" ? null : find(page(), kind === "dupliquée" ? r.pick(ids) : id);
      const target = source ? source.key : r.pick(sections(page())).key;
      const twin = kind === "jumelle" && clone(source.cards[source.at]);
      out.log.push(kind + " " + id + (twin ? "" : "/" + columns) + " dans " + target);
      if (twin) twins.add(id);
      if (kind === "existante") c.showCard(source.path);
      else if (source) c.duplicateCard(source.path);
      else (await c.openPicker(inSection(page(), target).path)).pick(card(id));
      await c.shown((x) => x.template === "T");
      await wait(20);
      const { _params } = u.dialog;
      if (r.chance(0.3)) {
        await settle();
        await change(true, id);
        if (stale && r.chance(0.5)) {
          out.log.push("page relue");
          s.online();
          await s.idle(40);
          stale = false;
        }
      }
      await until(() => u.bars.length > 1, 1500);
      const slow = r.chance(0.5); // le template change aussi : l'enregistrement de la carte l'attend
      if (slow) c.fire(u.bars[1], "ll-duplicate-card", { path: u.bars[1].path });
      const wanted = () => Object.assign(u.config, { variables: { id }, grid_options: { columns } });
      if (!twin) await u.dialog.change(wanted());
      await until(() => u.dialog._params === _params && u.dialog.isDirtyState !== false, 1500);
      const save = () => {
        const f = kind === "existante" ? find(model, id) : inSection(model, target);
        if (!f) gone++;
        else if (kind === "existante") f.cards[f.at].grid_options = { columns };
        else if (twin) f.cards.push(twin);
        else if (!find(model, id)) f.cards.push(Object.assign(card(id), { grid_options: { columns } }));
        mine.add(id);
        if (kind !== "existante") added.add(id);
      };

      const way = r.pick(["attend", "part", "part", "refusé", "perdu"]);
      if (way === "part") {
        const reads = () => s.calls.filter((x) => x.type === "lovelace/config").length;
        const already = reads();
        const saving = u.dialog.save();
        await wait(5);
        u.dialog.cancel();
        if (!(await c.closed(1000))) problem("boîte encore ouverte");
        const lost = gone;
        save();
        pending.push({ id, saving });
        out.log.push("part" + (slow ? ", template en cours" : ""));
        // un autre onglet écrit juste avant que le dashboard soit lu pour cet enregistrement
        const crossed = !stale && r.chance(0.3) && reads() === already;
        if (crossed) s.before({ type: "lovelace/config", url_path: path }, () => change(true));
        if (!stale && !crossed) continue;
        await settle(); // avant, HA écrirait par-dessus l'autre onglet
        s.hooks.length = 0;
        stale = gone > lost;
        continue;
      }
      await settle();
      const there = kind === "existante" ? find(model, id) : inSection(model, target);
      if (way !== "attend" && there) {
        s[way === "perdu" ? "lose" : "fail"](Object.assign(way === "perdu" ? {} : { error: { code: "x", message: "refus" } }, SAVE));
        await u.save();
        const told = c.toasts.pop() || "";
        if (!(way === "perdu" ? /^Connexion coupée/ : /^refus$/).test(told) || !u.dialog._params) problem("échec mal annoncé", { found: told, open: !!u.dialog._params });
        if (way === "perdu") {
          save();
          s.online();
        }
        const again = r.chance(0.7);
        out.log.push(way + (again ? ", recommence" : ", annule"));
        if (!again) {
          await u.cancel();
          await s.idle(40);
          stale = stale && way !== "perdu";
          continue;
        }
      }
      if (way !== "perdu" || !there) save();
      await u.save();
      if (there) stale = false;
      else await u.cancel(); // carte disparue : le message reste, la boîte aussi
    }
    await settle();
    await s.idle(150);
    const saved = s.dash.get(path).config;
    if (text(saved) !== text(model)) problem("dashboard", { expected: text(model), found: text(saved) });
    if (!stale && text(page()) !== text(saved)) problem("page pas à jour", { expected: text(saved), found: text(page()) });
    if (c.toasts.some((x) => !GONE.test(x)) || c.toasts.length > gone) problem("message inattendu", { found: c.toasts.slice(), gone });
    if (c.errors.length) problem("erreur JavaScript", { found: c.errors.slice() });
    if (out.problems.length) return out;

    const told = c.external || 0;
    s.write(path, saved);
    if (c.external !== told + 1) problem("changement fait ailleurs pas annoncé");
    const id = idsOf(saved).find((x) => !twins.has(x));
    if (stale || !id) return out;
    c.showCard(find(page(), id).path);
    await c.shown((x) => x.template === "T");
    await until(() => u.bars.length > 1, 1500);
    await u.dialog.change(Object.assign(u.config, { grid_options: { columns: 99 } }));
    await u.save();
    const wide = text(s.dash.get(path).config);
    await c.undo();
    await s.idle(40);
    const undone = text(s.dash.get(path).config);
    if (!wide.includes(id + "/99") || undone !== text(saved)) problem("↶", { before: text(saved), saved: wide, undone });
  } catch (e) {
    problem("arrêt : " + String((e && e.stack) || e).split("\n").slice(0, 3).join(" "));
  } finally {
    c.close();
  }
  return out;
}

module.exports = { places };
