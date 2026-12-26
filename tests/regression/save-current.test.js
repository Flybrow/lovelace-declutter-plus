"use strict";
// Home Assistant enregistre une carte dans le dashboard qu'il a en mémoire, et une nouvelle dans celui
// de l'ouverture du sélecteur. Ce qui a changé depuis (template renommé, supprimé, déplacé) doit le
// rester, et Annuler pendant l'attente ne doit rien casser.
const { Server, client, User, run, verdict, DP, DP_TYPE, GRID, CARD1, md, tpl, view, lib, brief, shows, until, wait, mix, play, all } = require("../simulated");
const { VERSIONS } = require("../simulated/saving");

const OWN = "declutter_plus_templates";
const T = () => ({ card: { type: GRID, cards: [md("un [[n]]"), md("deux")] }, default: [{ n: "1" }] });
const at = (index) => ["views", 0, "sections", 0, "cards", index];
const open = async (c, kind, card) => {
  const u = new User(c);
  await (kind === "existante" ? u.open() : u.newCard(card));
  return u;
};
// Renommage lancé, puis Échap aussitôt : la gestion est fermée, le renommage continue
const startRename = async (u, name, next) => {
  await u.manage();
  await u.unfold(name);
  u.type(u.row(name).querySelector("input.text"), next);
  const asked = u.c.confirms.length;
  u.row(name).querySelector(".actions .primary").click();
  await until(() => u.c.confirms.length > asked, 3000);
  u.c.fire(u.c.ha.shadowRoot.querySelector("dialog"), "cancel");
};

run("Enregistrer après d'autres changements", [
  ["renommages", async () => {
    // « salon » devient « salon_ancien », puis « salon_v2 » devient « salon »
    for (const [where, extra] of [["systeme", {}], ["bibliotheque-1x", { library: "mon-dash" }]]) {
      for (const kind of ["existante", "nouvelle"]) for (const end of ["save", "cancel"]) {
        const templates = { salon: tpl("ANCIEN"), salon_v2: tpl("V2"), Z: tpl("z") };
        const own = where !== "systeme";
        const s = new Server({ system: own ? {} : lib(templates) })
          .addDashboard("mon-dash", Object.assign({ views: [view([DP("Z", extra), DP("salon", extra), DP("salon_v2", extra)])] }, own ? { [OWN]: templates } : {}))
          .addDashboard("autre", { views: [view([DP("salon", extra), DP("salon_v2", extra)])] });
        const u = await open(await client(s, { urlPath: "mon-dash" }), kind, DP("Z", extra));
        await u.manage();
        await u.rename("salon", "salon_ancien");
        await u.rename("salon_v2", "salon");
        await u.closeManage();
        await u.change({ grid_options: { columns: 6 } });
        await u[end]();
        const seen = [(await shows(s, "mon-dash")).join(), (await shows(s, "autre")).join()];
        const added = kind === "nouvelle" && end === "save" ? ",z" : "";
        verdict(["renommages", where, kind, end].join("-"), "Deux templates renommés à la suite dans la même boîte (carte " + kind + "), puis " + (end === "save" ? "Enregistrer" : "Annuler") + " : chaque carte affiche encore la même chose",
          seen.join(" / ") === "z,ANCIEN,V2" + added + " / ANCIEN,V2" && !u.c.toasts.length, { affiche: seen, cartes: s.cards("mon-dash"), messages: u.c.toasts });
      }
    }
  }],
  ["nom-supprime", async () => {
    // « salon » devient « salon_ancien » ; un nouveau « salon » est créé, utilisé, puis supprimé : sa carte ne doit
    // pas prendre l'autre template quand Home Assistant enregistre autre chose
    const s = new Server({ system: lib({ salon: tpl("ancien"), T: tpl("t") }) }).addDashboard("lovelace", { views: [view([md("natif"), DP("salon"), DP("T")])] });
    const c = await client(s);
    const u = await new User(c, at(2)).open();
    await u.renameTemplate("salon", "salon_ancien");
    await u.cancel();
    await u.newCard();
    await u.create("salon");
    await u.add(md("nouveau"));
    await u.save();
    await c.closed();
    const manage = async (act) => {
      await u.open();
      await u.manage();
      await act();
      await u.closeManage();
      await u.cancel();
      await c.closed();
    };
    await manage(() => u.deleteTemplate("salon"));
    await c.openCard(at(0));
    await u.dialog.change(md("natif 2"));
    await u.save();
    await c.closed();
    const deleted = s.cards("lovelace").map((x) => x.template || x.content).join();
    await manage(() => u.restore(0));
    const texts = (await shows(s, "lovelace")).join();
    verdict("nom-supprime", "Nom d'un template renommé, repris par un nouveau puis supprimé : la carte du nouveau garde ce nom, et l'affiche après restauration",
      deleted === "natif 2,salon_ancien,T,salon" && texts === "natif 2,ancien,t,nouveau", { apres_suppression: deleted, apres_restauration: texts, messages: c.toasts });
  }],
  ["apres-un-editeur", async () => {
    // l'éditeur d'une carte du template a déjà été ouvert dans cette boîte
    const seen = [];
    for (const first of ["cancel", "save"]) {
      const s = new Server({ latency: () => 40, system: lib({ T: T() }) }).addDashboard("lovelace", { views: [view([DP("T"), DP("T")])] }).addDashboard("autre", { views: [view([DP("T")])] });
      const u = await new User(await client(s)).open();
      await u.edit(1, () => md("deux bis"), first === "cancel");
      await u.change({ variables: { n: "2" } });
      await startRename(u, "T", "T2");
      await u.save();
      await s.idle(250);
      seen.push({ avant: first, cartes: s.cards("lovelace").concat(s.cards("autre")).map((x) => x.template).join(), valeur: s.cards("lovelace")[0].variables, messages: u.c.toasts });
    }
    verdict("apres-un-editeur", "Éditeur d'une carte ouvert puis fermé, template renommé, Échap, Enregistrer aussitôt : la carte enregistrée porte le nouveau nom et sa valeur",
      seen.every((x) => x.cartes === "T2,T2,T2" && x.valeur && x.valeur.n === "2" && !x.messages.length), seen);
  }],
  ["annuler-pendant", async () => {
    // Enregistrer attend la fin du renommage ; Annuler reste actif et ferme la boîte
    for (const kind of ["existante", "nouvelle"]) {
      const s = new Server({ latency: () => 40, system: lib({ T: T() }) }).addDashboard("lovelace", { views: [view([DP("T"), DP("T")])] }).addDashboard("autre", { views: [view([DP("T")])] });
      const u = await open(await client(s), kind, DP("T"));
      await u.change({ variables: { n: "2" } });
      await startRename(u, "T", "T2");
      const saving = u.dialog.save();
      await wait(20);
      u.dialog.cancel();
      await saving;
      await s.idle(400);
      const cards = s.cards("lovelace");
      const saved = cards[kind === "existante" ? 0 : 2];
      verdict("annuler-pendant-" + kind, "Enregistrer puis Annuler pendant un renommage (carte " + kind + ") : la carte est enregistrée sous le nouveau nom, sans erreur",
        !!saved && saved.variables.n === "2" && cards.concat(s.cards("autre")).every((x) => x.template === "T2") && !u.c.toasts.length, { cartes: cards, messages: u.c.toasts });
    }
  }],
  ["autre-boite", async () => {
    // boîte fermée pendant l'attente ; une autre carte est ouverte et modifiée avant la fin
    const s = new Server({ latency: () => 60, system: lib({ T: T() }) }).addDashboard("lovelace", { views: [view([DP("T"), md("autre carte")])] });
    ["d1", "d2", "d3"].forEach((path) => s.addDashboard(path, { views: [view([DP("T")])] }));
    const c = await client(s);
    const u = await new User(c).open();
    await u.change({ grid_options: { columns: 6 } });
    await startRename(u, "T", "T2");
    u.dialog.save();
    await wait(80);
    u.dialog.cancel();
    await c.closed(1000);
    c.showCard(CARD1);
    await c.shown("markdown");
    await wait(30);
    c.dialog().change(md("texte tapé"));
    const early = s.cards("d3")[0].template === "T"; // l'enregistrement n'est pas fini
    await s.idle(400);
    const kept = { ouverte: !!c.dialog()._params, texte: (c.dialog()._cardConfig || {}).content, question: !!c.dialog()._confirm };
    await c.dialog().save();
    await s.idle(200);
    const cards = s.cards("lovelace");
    verdict("autre-boite", "Autre carte ouverte pendant qu'un enregistrement se termine : sa boîte et ce qu'on y tape restent là, et les deux cartes sont enregistrées",
      early && kept.ouverte && kept.texte === "texte tapé" && !kept.question && cards[0].template === "T2" && !!cards[0].grid_options && cards[1].content === "texte tapé" && !c.toasts.length, { pendant: kept, cartes: cards, messages: c.toasts });
  }],
  ["autre-boite-gestes", async () => {
    // un geste qui change la carte ouverte se termine alors que la boîte en montre déjà une autre
    const pasted = { type: DP_TYPE, template: "", paste: { type: "tile", entity: "light.a" } };
    const acts = {
      "créer": [pasted, async (u) => { (await until(() => [...u.preview.querySelectorAll("button")].find((x) => /Enregistrer comme template/.test(x.textContent)), 3000)).click(); }],
      "supprimer": [DP("T"), async (u) => {
        await u.manage();
        u.row("T").querySelector(".tpl-actions .danger").click();
        await until(() => u.c.confirms.length, 3000);
        u.c.fire(u.c.ha.shadowRoot.querySelector("dialog"), "cancel");
      }],
      "renommer": [DP("T"), (u) => startRename(u, "T", "T2")]
    };
    const seen = {};
    for (const [act, [card, start]] of Object.entries(acts)) {
      const s = new Server({ latency: () => 60, system: lib({ T: T() }) }).addDashboard("lovelace", { views: [view([card, md("autre carte")])] });
      const c = await client(s);
      const u = await new User(c).open();
      await start(u);
      u.dialog.cancel();
      await c.closed(1000);
      c.showCard(CARD1);
      await c.shown("markdown");
      await s.idle(400);
      const shown = c.dialog()._cardConfig;
      await u.dialog.change(md("texte tapé"));
      await wait(30);
      await c.dialog().save();
      await s.idle(200);
      seen[act] = { montre: shown, templates: Object.keys(s.templates()).join(), carte: s.cards("lovelace")[1], messages: c.toasts };
    }
    verdict("autre-boite-gestes", "Template créé, supprimé ou renommé pendant qu'une autre carte s'ouvre : la boîte montre bien celle-ci, et l'enregistre",
      Object.values(seen).every((x) => x.montre && x.montre.content === "autre carte" && x.carte.content === "texte tapé" && !x.messages.length) && seen["créer"].templates === "T,tile" && seen.supprimer.templates === "" && seen.renommer.templates === "T2", seen);
  }],
  ["retour-au-template", async () => {
    // même chose depuis l'éditeur d'une carte du template : la carte Declutter Plus revient ensuite
    const s = new Server({ latency: () => 60, system: lib({ T: T() }) }).addDashboard("lovelace", { views: [view([DP("T"), md("autre carte")])] });
    const c = await client(s);
    const u = await new User(c).open();
    const parent = u.dialog._params;
    await u.menu(1, "ll-edit-card");
    await u.other(parent);
    await u.dialog.change(md("deux bis"));
    await u.idle();
    u.dialog.save();
    await wait(30);
    u.dialog.cancel();
    await c.closed(1000);
    c.showCard(CARD1);
    await c.shown("markdown");
    const early = s.templates().T.card.cards[1].content === "deux";
    await s.idle(300);
    const during = c.dialog()._cardConfig.content;
    c.dialog().cancel();
    const back = await c.shown(DP_TYPE, 3000);
    verdict("retour-au-template", "Carte d'un template enregistrée, puis une autre carte ouverte aussitôt : elle reste affichée, et la carte Declutter Plus revient quand on la ferme",
      early && during === "autre carte" && !!back && s.templates().T.card.cards[1].content === "deux bis" && !c.toasts.length, { pendant: during, revenue: !!back, template: s.templates().T, messages: c.toasts });
  }],
  ["annonce", async () => {
    // Annuler pendant l'enregistrement : la boîte se ferme, et « Enregistré » s'affichait avant la réponse du
    // serveur, même s'il refusait ensuite
    const seen = await play(mix(VERSIONS, ["dashboard", "template"], ["enregistrée", "refusée"]), async (profile, where, end) => {
      const s = new Server({ system: lib({ T: T() }) }).addDashboard("lovelace", { views: [view([DP("T"), md("fin")])] });
      const c = await client(s, { profile });
      const u = await new User(c).open();
      if (where === "template") {
        const parent = u.dialog._params;
        await u.menu(1, "ll-edit-card");
        await u.other(parent);
      }
      await u.dialog.change(where === "template" ? md("deux bis") : DP("T", { variables: { n: "2" } }));
      await u.idle();
      s.latency = () => 60;
      const error = { code: "unknown_error", message: "refus" };
      if (end === "refusée") s.fail(where === "template" ? { type: "frontend/set_system_data", key: "declutter_plus", error } : { type: "lovelace/config/save", error });
      const saving = u.dialog.save();
      await wait(20);
      u.dialog.cancel();
      await saving;
      const early = c.said.splice(0).join();
      await s.idle(300);
      const isSaved = where === "template" ? /bis/.test(brief(s.templates().T)) : !!s.cards("lovelace")[0].variables;
      return [early, c.said.map((x) => (/refus/.test(x) ? "refus" : x)).join(), isSaved];
    });
    verdict("annonce", "Carte enregistrée, puis Annuler avant la réponse du serveur : « Enregistré » n'est annoncé qu'une fois la carte enregistrée, et un refus est dit",
      all(seen, (id) => ["Enregistrement en cours…"].concat(/refusée/.test(id) ? ["refus", false] : ["Enregistré", true])), seen);
  }],
  ["templates-1x", async () => {
    // nouvelle carte : le dashboard de l'ouverture contient encore les templates 1.x d'avant
    const acts = {
      "supprime": [{ T: tpl("à moi") }, async (u) => u.deleteTemplate("T"), "-"],
      "supprime-un-sur-deux": [{ T: tpl("à moi"), U: tpl("u") }, async (u) => u.deleteTemplate("T"), "U"],
      "renomme": [{ T: tpl("à moi") }, async (u) => u.rename("T", "T2"), "T2"],
      "supprime-restaure": [{ T: tpl("à moi") }, async (u) => { await u.deleteTemplate("T"); await u.restore(0); }, "T"],
      "deplace": [{ T: tpl("à moi") }, async (u) => u.click(/^Déplacer vers le nouveau/), "-"]
    };
    for (const [id, [own, act, left]] of Object.entries(acts)) {
      const s = new Server({ system: lib({ S: tpl("système") }) })
        .addDashboard("mon-dash", { views: [view([DP("T"), DP("T", { library: "mon-dash" })])], [OWN]: own })
        .addDashboard("autre", { views: [view([DP("T", { library: "mon-dash" })])] });
      const u = new User(await client(s, { urlPath: "mon-dash" }));
      await u.newCard(DP("", { library: "mon-dash" }));
      await u.manage();
      await act(u);
      await u.closeManage();
      const before = await shows(s, "mon-dash");
      const { library, ...card } = u.config;
      await u.dialog.change(Object.assign(card, { template: "S" }));
      await u.idle();
      await u.save();
      const seen = { templates: Object.keys(s.own("mon-dash")).join() || "-", affiche: await shows(s, "mon-dash") };
      verdict("templates-1x-" + id, "Template 1.x " + id.replace(/-/g, " ") + " depuis la boîte d'une nouvelle carte (" + library + "), puis Enregistrer : rien ne revient en arrière, et la carte est ajoutée",
        seen.templates === left && seen.affiche.join() === before.concat("système").join() && !u.c.toasts.length, { avant: before, ensuite: seen, messages: u.c.toasts });
    }
  }],
  ["reponse-perdue", async () => {
    // la réponse du dernier enregistrement du dashboard se perd : la page affiche encore l'ancien
    for (const kind of ["existante", "nouvelle"]) {
      const s = new Server({ system: lib({ T: T(), Z: tpl("z") }) }).addDashboard("lovelace", { views: [view([DP("Z"), DP("T"), DP("T")])] });
      const u = await open(await client(s), kind, DP("Z"));
      await u.manage();
      s.lose({ type: "lovelace/config/save", url_path: "lovelace" });
      await u.rename("T", "T2");
      await u.closeManage();
      const stale = u.c.root.lovelace.config.views[0].sections[0].cards[1].template;
      await u.change({ grid_options: { columns: 6 } });
      await u.save();
      const names = s.cards("lovelace").map((x) => x.template).join();
      verdict("reponse-perdue-" + kind, "Template renommé, réponse du serveur perdue, puis Enregistrer (carte " + kind + ") : les autres cartes gardent le nouveau nom",
        names === "Z,T2,T2" + (kind === "existante" ? "" : ",Z") && !!s.cards("lovelace")[kind === "existante" ? 0 : 3].grid_options && !u.c.toasts.length, { cartes: s.cards("lovelace"), page: stale, messages: u.c.toasts });
    }
  }],
  ["renommage-refuse", async () => {
    // le serveur refuse de mettre à jour ce dashboard : ses cartes gardent l'ancien nom, un message le dit
    for (const kind of ["existante", "nouvelle"]) {
      const s = new Server({ system: lib({ T: T(), Z: tpl("z") }) }).addDashboard("lovelace", { views: [view([DP("Z"), DP("T"), DP("T")])] });
      const u = await open(await client(s), kind, DP("Z"));
      await u.manage();
      s.fail({ type: "lovelace/config/save", url_path: "lovelace", error: { code: "error", message: "refus" } });
      await u.rename("T", "T2");
      const told = u.notices.some((x) => /lovelace/.test(x));
      await u.closeManage();
      const before = s.cards("lovelace").map((x) => x.template).join();
      await u.change({ grid_options: { columns: 6 } });
      await u.save();
      const names = s.cards("lovelace").map((x) => x.template).join();
      verdict("renommage-refuse-" + kind, "Template renommé, mais dashboard refusé par le serveur (un message le dit), puis Enregistrer (carte " + kind + ") : ses cartes retrouvent leur template",
        told && before === "Z,T,T" && names === "Z,T2,T2" + (kind === "existante" ? "" : ",Z") && !u.c.toasts.length, { avant: before, cartes: s.cards("lovelace"), annonce: told, messages: u.c.toasts });
    }
  }],
  ["ordre", async () => {
    const s = new Server({ system: lib({ T: T(), Z: tpl("z") }) }).addDashboard("lovelace", { views: [view([DP("T"), md("a"), md("b")])] });
    const c = await client(s);
    const u = await open(c, "nouvelle", DP("Z"));
    await u.manage();
    await u.rename("T", "T2");
    await u.closeManage();
    await u.change({ grid_options: { columns: 6 } });
    await u.save();
    const names = s.cards("lovelace").map((x) => x.template || x.content).join();
    const again = await new User(c, at(3)).open();
    await again.change({ grid_options: { columns: 3 } });
    await again.save();
    verdict("ordre", "Nouvelle carte ajoutée après un renommage : elle est la dernière, une seule fois, et se modifie ensuite normalement",
      names === "T2,a,b,Z" && s.cards("lovelace").length === 4 && s.cards("lovelace")[3].grid_options.columns === 3, { cartes: s.cards("lovelace") });
  }]
]);
