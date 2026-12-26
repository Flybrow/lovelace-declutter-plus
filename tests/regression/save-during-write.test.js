"use strict";
// Enregistrer de HA cliqué pendant qu'un template est en cours d'écriture : la carte garde ses
// réglages, le template est écrit une seule fois, et un échec est dit
const { Server, client, User, run, verdict, DP, GRID, CARD1, clone, md, tpl, grid, view, lib, brief, until, wait, mix, play, all } = require("../simulated");
const { VERSIONS, names, secondCard } = require("../simulated/saving");

const LATENCY = 40;
const T = () => ({ card: { type: GRID, cards: [md("un [[n]]"), md("deux")] }, default: [{ n: "1" }] });
const refused = (key) => ({ type: "frontend/set_system_data", key, error: { code: "unknown_error", message: "Refus" } });
const everywhere = (s, name) => [s.templates(), ...[...s.dash.values()].map((d) => d.config.declutter_plus_templates || {})].map((x) => x[name]).filter(Boolean);
// Clic à chaque moment de l'écriture : juste après le 1er message reçu par le serveur, le 2e…
const atEach = (count, act) => Promise.all(Array.from({ length: count }, async (_, i) => Object.assign({ clic: "message " + (i + 1) }, await act(i + 1))));
const messages = async (s, act, count) => {
  const start = s.calls.length;
  await act();
  await until(() => s.calls.length >= start + count, 600);
};
const duplicate = async (u) => {
  const bar = await until(() => u.bars[1], 3000);
  u.c.fire(bar, "ll-duplicate-card", { path: bar.path });
};
const valueSet = async (u, value) => {
  await u.dialog.change(Object.assign(u.config, { variables: { n: value } }));
  await u.idle();
};

run("Enregistrer pendant une écriture", [
  ["pendant", async () => {
    // where : stockage du template ; « ailleurs » = 1.x d'ici, utilisé par un autre dashboard
    const save = async (where, added, count) => {
      const s = new Server({ latency: () => LATENCY, system: lib(where === "système" ? { T: T() } : { Autre: tpl("x") }) })
        .addDashboard("lovelace", Object.assign({ views: [view(added ? [md("début")] : [DP("T"), md("fin")])] }, where === "système" ? {} : { declutter_plus_templates: { T: T() } }));
      if (where === "ailleurs") s.addDashboard("autre", { views: [view([DP("T", { library: "lovelace" })])] });
      const u = new User(await client(s));
      await (added ? u.newCard(DP("T")) : u.open());
      await valueSet(u, "2");
      await messages(s, () => duplicate(u), count);
      await u.save();
      await s.idle(LATENCY * 3 + 60);
      const card = s.dash.get("lovelace").config.views[0].sections[0].cards.find((x) => x.template);
      return { carte: card && card.variables, template: everywhere(s, "T").map(brief).join(" // "), messages: u.c.toasts };
    };
    for (const [id, where, added, count, label] of [
      ["systeme", "système", false, 5, "du stockage système"],
      ["local", "local", false, 12, "1.x du dashboard"],
      ["ailleurs", "ailleurs", false, 12, "1.x utilisé aussi ailleurs"],
      ["ajout", "ailleurs", true, 12, "même template, en ajoutant la carte au dashboard"]
    ]) {
      const seen = await atEach(count, (n) => save(where, added, n));
      verdict("pendant-" + id, "Carte du template dupliquée (" + label + "), puis Enregistrer aussitôt : la valeur de la carte et le template sont enregistrés",
        seen.every((x) => x.carte && x.carte.n === "2" && x.template === "un [[n]]+deux+deux" && !x.messages.length), seen);
    }
  }],
  ["imbriquee", async () => {
    // la carte N est dans le template T : son éditeur est ouvert par-dessus
    const save = async (count) => {
      const both = { N: T(), T: { card: { type: GRID, cards: [DP("N", { variables: { n: "1" } }), md("fin")] } } };
      const s = new Server({ latency: () => LATENCY, system: lib({ Autre: tpl("x") }) })
        .addDashboard("lovelace", { views: [view([DP("T"), md("dash")])], declutter_plus_templates: both })
        .addDashboard("autre", { views: [view([DP("T", { library: "lovelace" }), DP("N", { library: "lovelace" })])] });
      const u = await new User(await client(s)).open();
      const parent = u.dialog._params;
      await u.menu(0, "ll-edit-card");
      await u.other(parent);
      const child = u.dialog._params;
      await valueSet(u, "2");
      await messages(s, () => duplicate(u), count);
      await u.dialog.save();
      await u.other(child);
      await s.idle(LATENCY * 3 + 60);
      return { N: everywhere(s, "N").map(brief).join(" // "), carte: everywhere(s, "T").map((x) => x.card.cards[0].variables), message: u.message, messages: u.c.toasts };
    };
    const seen = await atEach(10, save);
    verdict("imbriquee", "Même chose dans l'éditeur d'une carte Declutter Plus contenue dans un template : les deux templates sont modifiés",
      seen.every((x) => x.N === "un [[n]]+deux+deux" && x.carte.length === 1 && x.carte[0].n === "2" && !x.messages.length), seen);
  }],
  ["renommer-echap", async () => {
    // Échap ferme la gestion pendant le renommage, qui continue
    const seen = await atEach(12, async (count) => {
      const s = new Server({ latency: () => LATENCY, system: lib({ T: T() }) }).addDashboard("lovelace", { views: [view([DP("T"), DP("T")])] });
      ["d1", "d2"].forEach((path) => s.addDashboard(path, { views: [view([DP("T")])] }));
      const u = await new User(await client(s)).open();
      await valueSet(u, "2");
      await u.manage();
      await u.unfold("T");
      const row = u.row("T");
      u.type(row.querySelector("input.text"), "T2");
      await messages(s, async () => {
        row.querySelector(".actions .primary").click();
        await until(() => u.c.confirms.length, 3000);
        u.c.fire(u.c.ha.shadowRoot.querySelector("dialog"), "cancel");
      }, count);
      await u.save();
      await s.idle(LATENCY * 3 + 60);
      const cards = ["lovelace", "d1", "d2"].flatMap((path) => s.dash.get(path).config.views[0].sections[0].cards);
      return { cartes: cards.map((x) => x.template).join(), valeur: cards[0].variables, templates: Object.keys(s.templates()).join() };
    });
    verdict("renommer-echap", "Template renommé, Échap, puis Enregistrer aussitôt : toutes les cartes suivent et la valeur changée est gardée",
      seen.every((x) => x.cartes === "T2,T2,T2,T2" && x.templates === "T2" && x.valeur && x.valeur.n === "2"), seen);
  }],
  ["refusee", async () => {
    for (const [key, what] of [["declutter_plus", "template"], ["declutter_plus_trash", "corbeille"]]) {
      const s = new Server({ latency: () => LATENCY, system: lib({ T: T() }) }).addDashboard("lovelace", { views: [view([DP("T"), md("fin")])] });
      const u = await new User(await client(s)).open();
      await valueSet(u, "2");
      s.fail(refused(key));
      await duplicate(u);
      await wait(60);
      await u.dialog.save();
      await s.idle(LATENCY * 3 + 60);
      const first = { ouverte: u.dialog._open, message: u.dialog._open ? u.message : u.c.toasts.join(), carte: s.dash.get("lovelace").config.views[0].sections[0].cards[0].variables };
      if (u.dialog._open) await u.save();
      await s.idle(LATENCY * 3 + 60);
      const card = s.dash.get("lovelace").config.views[0].sections[0].cards[0];
      verdict("refusee-" + what, "Écriture refusée (" + what + ") pendant Enregistrer : la boîte reste ouverte avec le message, un nouveau clic enregistre la carte",
        first.ouverte && /Refus/.test(first.message) && !first.carte && !!card.variables && card.variables.n === "2" && brief(s.templates().T) === "un [[n]]+deux", { premier_essai: first, ensuite: card });
    }
  }],
  ["boite-fermee", async () => {
    // Annuler pendant l'attente : l'échec ne peut plus s'afficher dans la boîte
    const s = new Server({ latency: () => LATENCY, system: lib({ T: T() }) }).addDashboard("lovelace", { views: [view([DP("T"), md("fin")])] });
    const u = await new User(await client(s)).open();
    s.fail(refused("declutter_plus"));
    await duplicate(u);
    await wait(20);
    u.dialog.cancel();
    await s.idle(LATENCY * 3 + 60);
    verdict("boite-fermee", "Boîte fermée pendant l'écriture, qui échoue ensuite : une notification le dit", !u.dialog._open && u.c.toasts.some((x) => /Refus/.test(x)), { notifications: u.c.toasts });
    // même chose, mais l'écriture réussit : rien à signaler
    const s2 = new Server({ latency: () => LATENCY, system: lib({ T: T() }) }).addDashboard("lovelace", { views: [view([DP("T"), md("fin")])] });
    const u2 = await new User(await client(s2)).open();
    await duplicate(u2);
    await wait(20);
    u2.dialog.cancel();
    await s2.idle(LATENCY * 3 + 60);
    verdict("boite-fermee-reussie", "Même chose quand l'écriture réussit : aucune notification", brief(s2.templates().T) === "un [[n]]+deux+deux" && !u2.c.toasts.length, { template: brief(s2.templates().T), notifications: u2.c.toasts });
  }],
  ["autre-carte", async () => {
    // Annuler, puis une autre carte enregistrée avant la fin de l'écriture, refusée : l'échec n'est pas le sien
    const seen = await play(mix(VERSIONS, ["aperçu", "éditeur d'une carte du template"], ["existante", "nouvelle"]), async (profile, from, kind) => {
      const s = new Server({ system: lib({ T: T(), U: tpl("u") }) }).addDashboard("lovelace", { views: [view([DP("T"), DP("U")])] });
      const c = await client(s, { profile });
      const u = await new User(c).open();
      s.fail(refused("declutter_plus"));
      if (from === "aperçu") {
        s.latency = () => 80;
        await duplicate(u);
      } else {
        const parent = u.dialog._params;
        await u.menu(1, "ll-edit-card");
        await u.other(parent);
        await u.dialog.change(md("deux bis"));
        await u.idle();
        s.latency = () => 80;
        u.dialog.save();
      }
      await wait(10);
      u.dialog.cancel();
      await c.closed(1000);
      if (kind === "existante") c.showCard(CARD1);
      else (await c.openPicker()).pick(DP("U"));
      await secondCard(new User(c, CARD1));
      const early = !c.toasts.length;
      await c.dialog().save();
      await s.idle(200);
      return [early, names(s), c.toasts.map((x) => /Refus/.test(x)).join(), brief(s.templates().T)];
    });
    verdict("autre-carte", "Écriture refusée, demandée depuis une autre carte : la carte suivante est enregistrée du premier coup, et le refus est dit",
      all(seen, (id) => [true, /existante/.test(id) ? "T,U8" : "T,U,U8", "true", "un [[n]]+deux"]), seen);
  }],
  ["apercu-pendant", async () => {
    // bouton de l'aperçu cliqué alors qu'Enregistrer attend le serveur : la fin de l'enregistrement fermerait
    // l'éditeur ouvert, ou la modification se ferait sans que l'utilisateur la voie
    const clicks = {
      "modifier": (u) => u.c.fire(u.bars[0], "ll-edit-card", { path: u.bars[0].path }),
      "dupliquer": (u) => u.c.fire(u.bars[0], "ll-duplicate-card", { path: u.bars[0].path }),
      "supprimer": (u) => u.c.fire(u.bars[0], "ll-delete-card", { path: u.bars[0].path }),
      "ajouter": (u) => u.preview.querySelector(".dp-add").click()
    };
    const seen = await play(mix(["2026.10", "2026.12"], Object.keys(clicks), [5, 60]), async (profile, click, delay) => {
      let latency = 1;
      const s = new Server({ system: lib({ T: grid("t", "t bis") }), latency: () => latency }).addDashboard("lovelace", { views: [view([DP("T")])] });
      const c = await client(s, { profile });
      const u = await new User(c).open();
      await u.change({ grid_options: { columns: 4 } });
      latency = 60;
      const { length } = u.dialog.history;
      const saving = u.dialog.save();
      await wait(delay);
      clicks[click](u);
      await saving;
      await s.idle(200);
      return [s.cards("lovelace")[0].grid_options, brief(s.templates().T), u.dialog.history.length - length, c.opened.length, !u.dialog._params, c.toasts.length];
    });
    verdict("apercu-pendant", "Bouton de l'aperçu cliqué pendant que la carte s'enregistre : il ne fait rien, la carte est enregistrée et la boîte se ferme",
      all(seen, () => [{ columns: 4 }, "t+t bis", 0, 1, true, 0]), seen);
  }],
  ["supprimer-pendant", async () => {
    // carte supprimée avec Home Assistant pendant que l'extension relit, puis réécrit le dashboard
    const acts = {
      "template 1.x modifié": async (u) => duplicate(u),
      "template renommé": async (u) => {
        await u.manage();
        await u.unfold("T");
        const row = u.row("T");
        u.type(row.querySelector("input.text"), "T2");
        row.querySelector(".actions .primary").click();
        await until(() => u.c.confirms.length, 3000);
        u.c.fire(u.c.ha.shadowRoot.querySelector("dialog"), "cancel");
      }
    };
    const delays = Array.from({ length: 16 }, (_, i) => i * LATENCY / 2);
    const seen = await play(mix(["2026.10", "2026.12"], Object.keys(acts), delays), async (profile, act, delay) => {
      const own = /1\.x/.test(act);
      const templates = { T: grid("t", "t bis") };
      const s = new Server({ system: lib(own ? { Z: tpl("z") } : templates), latency: () => LATENCY })
        .addDashboard("lovelace", Object.assign({ views: [view([DP("T"), md("m"), DP("T"), md("n")])] }, own ? { declutter_plus_templates: templates } : {}));
      const c = await client(s, { profile });
      const u = await new User(c).open();
      await acts[act](u);
      u.dialog.cancel();
      await c.closed(1000);
      await wait(delay);
      const next = clone(c.root.lovelace.config);
      next.views[0].sections[0].cards.splice(1, 1);
      await c.root.lovelace.saveConfig(next);
      await s.idle(LATENCY * 6);
      return [s.cards("lovelace").map((x) => x.template || x.content).join(), Object.keys(s.own("lovelace")).join(), c.toasts.length];
    });
    verdict("supprimer-pendant", "Carte supprimée avec Home Assistant pendant qu'un template est modifié ou renommé : elle ne revient pas, et le template reste modifié",
      all(seen, (id) => [/renommé/.test(id) ? "T2,T2,n" : "T,T,n", "", 0]), seen);
  }],
  ["creation-pile", async () => {
    // deux templates créés dans une pile ; une section est importée dans le premier, puis Enregistrer
    const seen = await atEach(6, async (count) => {
      let latency = 1;
      const s = new Server({ system: lib({ salon: tpl("SALON") }), latency: () => latency })
        .addDashboard("lovelace", { views: [view([{ type: "vertical-stack", cards: [DP(""), DP("")] }]), view([md("a"), md("b")], { title: "Autre" })] });
      const u = await new User(await client(s)).open();
      await u.tab(0);
      await u.create("un");
      await u.tab(1);
      await u.create("deux");
      await u.tab(0);
      await u.openSections();
      latency = LATENCY;
      const items = [...u.sections.querySelectorAll("button.item")];
      await messages(s, () => items[items.length - 1].click(), count);
      await u.dialog.save();
      await u.c.closed(8000);
      await s.idle(LATENCY * 3 + 60);
      return { un: brief(s.templates().un), deux: "deux" in s.templates(), corbeille: s.trash().length, messages: u.c.toasts };
    });
    verdict("creation-pile", "Section importée dans un template en cours de création, puis Enregistrer aussitôt : les cartes importées sont gardées", seen.every((x) => x.un === "a+b" && x.deux && !x.corbeille && !x.messages.length), seen);
  }]
]);
