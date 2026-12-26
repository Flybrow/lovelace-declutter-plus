"use strict";
// Une écriture se termine alors que la page affiche déjà un autre dashboard (serveur lent, connexion
// coupée un moment) : elle reste dans celui où la boîte d'édition a été ouverte. Ou une carte est ajoutée à
// un dashboard que la page n'affiche pas.
const { Server, client, User, run, verdict, DP, clone, md, tpl, grid, view, lib, shows, until, wait, mix, play, all } = require("../simulated");

// deux dashboards, chacun avec son propre T (1.x) ; « tiers » affiche celui de « ici »
const make = (options) => new Server(Object.assign({ system: lib({ Z: tpl("z") }) }, options))
  .addDashboard("ici", { views: [view([DP("T"), DP("Z")])], declutter_plus_templates: { T: grid("ici", "deux") } })
  .addDashboard("autre", { views: [view([DP("T"), DP("Z")])], declutter_plus_templates: { T: tpl("autre") } });
const popup = (c) => c.ha.shadowRoot.querySelector("dialog");
// ferme tout, comme avec Échap puis Annuler, et va sur l'autre dashboard
const leave = async (u) => {
  if (popup(u.c)) u.c.fire(popup(u.c), "cancel");
  u.dialog.cancel();
  await u.c.closed(1000);
  u.c.go("autre");
};
const acts = {
  "dupliquer": { start: async (u) => u.c.fire(u.bars[1], "ll-duplicate-card", { path: u.bars[1].path }), wanted: "ici+deux+deux" },
  "modifier": {
    before: async (u) => {
      const parent = u.dialog._params;
      await u.menu(1, "ll-edit-card");
      await u.other(parent);
      await u.dialog.change(md("deux bis"));
      await u.idle();
    },
    start: async (u) => { u.dialog.save(); },
    wanted: "ici+deux bis"
  },
  "importer": { before: (u) => u.manage(), start: async (u) => { u.importFile({ T: tpl("importé") }); }, wanted: "importé", shared: true },
  "renommer": {
    before: async (u) => {
      await u.manage();
      await u.unfold("T");
      u.type(u.row("T").querySelector("input.text"), "T2");
    },
    start: async (u) => {
      u.row("T").querySelector(".actions .primary").click();
      await until(() => u.c.confirms.length, 3000);
    },
    wanted: "ici+deux"
  }
};
const intact = async (s) => (await shows(s, "autre")).join() === "autre,z" && Object.keys(s.own("autre")).join() === "T" && s.cards("autre").map((x) => x.template).join() === "T,Z";

run("Autre dashboard ouvert avant la fin", [
  ["coupure", async () => {
    await Promise.all(Object.entries(acts).map(async ([id, { before, start, wanted, shared }]) => {
      const s = make({ latency: () => 15 });
      if (shared) s.addDashboard("tiers", { views: [view([DP("T", { library: "ici" })])] });
      const c = await client(s, { urlPath: "ici", real: true });
      const u = await new User(c).open();
      if (before) await before(u);
      if (id === "renommer") c.onConfirm = () => c.link.cut(2500);
      else c.link.cut(2500);
      await start(u);
      await wait(1000);
      await leave(u);
      await until(() => c.root.lovelace.urlPath === "autre" && c.root.isConnected, 8000);
      await wait(1500);
      await s.idle(300);
      const seen = { ici: await shows(s, "ici"), autre: await shows(s, "autre"), adresse: c.root.lovelace.urlPath };
      const others = shared ? await shows(s, "tiers") : [wanted];
      verdict("coupure-" + id, "Connexion coupée après « " + id + " », puis un autre dashboard ouvert : la modification est faite dans le premier, et l'autre ne change pas",
        seen.ici.join() === wanted + ",z" && others.join() === wanted && (await intact(s)) && seen.adresse === "autre", Object.assign(seen, { cartes: [s.cards("ici"), s.cards("autre")], messages: c.toasts }));
      c.conn.close();
    }));
  }],
  ["serveur-lent", async () => {
    const seen = {};
    let ok = true;
    for (const [id, { before, start, wanted }] of Object.entries(acts)) {
      let latency = 1;
      const s = make({ latency: () => latency });
      const u = await new User(await client(s, { urlPath: "ici" })).open();
      if (before) await before(u);
      latency = 50;
      await start(u);
      await leave(u);
      await s.idle(400);
      latency = 1;
      seen[id] = { ici: await shows(s, "ici"), autre: await shows(s, "autre"), messages: u.c.toasts };
      ok = ok && seen[id].ici.join() === wanted + ",z" && !u.c.toasts.length && (await intact(s));
    }
    verdict("serveur-lent", "Même chose quand le serveur est seulement lent", ok, seen);
  }],
  ["enregistrer", async () => {
    // Enregistrer attend un renommage, la boîte est fermée, et un autre dashboard s'affiche
    for (const kind of ["existante", "nouvelle"]) {
      let latency = 1;
      const s = make({ latency: () => latency });
      const u = new User(await client(s, { urlPath: "ici" }));
      await (kind === "existante" ? u.open() : u.newCard(DP("T")));
      await u.dialog.change(Object.assign(u.config, { grid_options: { columns: 6 } }));
      await u.idle();
      await acts.renommer.before(u);
      latency = 50;
      await acts.renommer.start(u);
      u.c.fire(popup(u.c), "cancel");
      u.dialog.save();
      await wait(20);
      await leave(u);
      await s.idle(400);
      latency = 1;
      const cards = s.cards("ici");
      verdict("enregistrer-" + kind, "Carte " + kind + " enregistrée pendant un renommage, puis un autre dashboard ouvert : elle est enregistrée dans le sien, sous le nouveau nom",
        cards.map((x) => x.template).join() === (kind === "existante" ? "T2,Z" : "T2,Z,T2") && !!cards[kind === "existante" ? 0 : 2].grid_options && (await shows(s, "ici")).join() === "ici+deux,z" + (kind === "existante" ? "" : ",ici+deux") && (await intact(s)) && !u.c.toasts.length,
        { cartes: cards, autre: s.dash.get("autre").config, messages: u.c.toasts });
    }
  }],
  ["ajouter-depuis-ailleurs", async () => {
    // « Ajouter au tableau de bord » d'un appareil : HA relit le dashboard choisi, puis l'enregistre lui-même.
    // Pendant que la carte est ouverte, un template y est renommé, ou un autre onglet le change.
    const name = (x) => (x.content || x.template) + (x.grid_options ? x.grid_options.columns : "");
    const cards = (s) => s.dash.get("salon").config.views[0].cards;
    const changes = {
      "rien": [() => {}, "T,T,m,T4"],
      "template renommé": [(u) => u.renameTemplate("T", "T2"), "T2,T2,m,T24"],
      "autre onglet": [(_u, s) => cards(s).unshift(md("n")), "n,T,T,m,T4"],
      "refus": [(_u, s) => s.fail({ type: "lovelace/config/save", url_path: "salon", error: { code: "error", message: "refus" } }), "T,T,m,T4"]
    };
    const seen = await play(mix(["2026.10", "2026.12"], ["lovelace", "config", "salon"], Object.keys(changes)), async (profile, page, act) => {
      const s = new Server({ system: lib({ T: grid("t", "t bis") }) })
        .addDashboard("lovelace", { views: [view([md("x")])] })
        .addDashboard("salon", { views: [{ title: "Salon", cards: [DP("T"), DP("T"), md("m")] }] });
      const c = await client(s, { profile });
      if (page !== "lovelace") await c.go(page); // « config » : page des paramètres, aucun dashboard
      const picker = await c.addTo("salon");
      const u = new User(c);
      picker.pick(DP("T"));
      await u.other(null);
      await changes[act][0](u, s);
      await u.change({ grid_options: { columns: 4 } });
      await u.save();
      const kept = act !== "refus" || (!!u.dialog._params && c.alerts.splice(0).length === 1 && c.toasts.splice(0).join() === "refus" && cards(s).length === 3);
      if (act === "refus") await u.save();
      return [cards(s).map(name).join(), s.cards("lovelace").map(name).join(), kept, c.toasts.length + c.alerts.length, !u.dialog._params];
    });
    verdict("ajouter-depuis-ailleurs", "Carte ajoutée à un dashboard depuis la page d'un appareil : elle y est une fois, avec ce qui y a changé entre-temps ; après un refus, la boîte reste ouverte et un nouvel essai l'ajoute",
      all(seen, (id) => [changes[id.split(", ")[2]][1], "x", true, 0, true]), seen);
  }],
  ["ajout-refuse", async () => {
    // même chose vers le dashboard de la page, qui montre aussitôt la carte ; le serveur ne le laisse pas lire, une
    // ou deux fois. HA, qui enregistre alors sans sa page, n'en retire pas la carte
    const name = (x) => (x.content || x.template) + (x.grid_options ? x.grid_options.columns : "");
    const seen = await play(mix(["2026.6", "2026.10", "2026.12"], [1, 2]), async (profile, times) => {
      const s = new Server({ system: lib({ T: tpl("t") }) }).addDashboard("lovelace", { views: [{ title: "Salon", cards: [DP("T"), md("m")] }] });
      const c = await client(s, { profile });
      const u = new User(c);
      (await c.addTo("lovelace")).pick(DP("T"));
      await u.other(null);
      await u.change({ grid_options: { columns: 4 } });
      s.fail({ type: "lovelace/config", times, error: { code: "error", message: "refus" } });
      await u.save();
      const told = c.alerts.length;
      await u.cancel();
      const next = clone(c.root.lovelace.config);
      next.views[0].cards.push(md("n"));
      await c.root.lovelace.saveConfig(next);
      await s.idle();
      return [told, s.dash.get("lovelace").config.views[0].cards.map(name).join()];
    });
    verdict("ajout-refuse", "Carte ajoutée depuis la page d'un appareil et refusée : le geste suivant ne l'ajoute pas", all(seen, () => [1, "T,m,n"]), seen);
  }],
  ["retour", async () => {
    // retour sur le premier dashboard : ses templates sont bien ceux qui viennent d'être écrits
    const s = make();
    const c = await client(s, { urlPath: "ici" });
    const u = await new User(c).open();
    await u.manage();
    await u.rename("T", "T2");
    await u.closeManage();
    await u.cancel();
    await c.go("autre");
    const other = await new User(c).open();
    await other.manage();
    const rows = other.rows.join();
    await other.rename("T", "T3");
    await other.closeManage();
    await other.cancel();
    await c.go("ici");
    const again = await new User(c).open();
    await again.manage();
    verdict("retour", "Deux dashboards visités dans la même page : chacun ne montre et ne modifie que ses templates",
      rows === "T,T2,Z" && s.cards("ici")[0].template === "T2" && s.cards("autre")[0].template === "T3" && (await shows(s, "ici")).join() === "ici+deux,z" && (await shows(s, "autre")).join() === "autre,z", { lignes: [rows, again.rows.join()], ici: s.cards("ici"), autre: s.cards("autre"), messages: c.toasts });
  }]
]);
