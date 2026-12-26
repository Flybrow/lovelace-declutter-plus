"use strict";
// Extensions qui se servent aussi de la boîte d'édition de Home Assistant, avec leur propre façon
// d'enregistrer : Bubble Card y ouvre les cartes d'une pop-up en gardant cette pop-up en mémoire, card-mod
// cache sa clé à l'éditeur d'une carte (voir simulated/extensions.js).
const { Server, client, User, run, verdict, DP, CARD0, clone, md, grid, view, brief, lib, shows, look, wait, mix, play, all, wrong, popup, openInPopup, migratePopup, installCardMod } = require("../simulated");

const VERSIONS = ["2026.10", "2026.12"];
const ENDS = ["enregistrée", "annulée"];
const STYLE = { style: "ha-card { color: red }" };
const at = (index) => ["views", 0, "sections", 0, "cards", index];
const width = (columns) => ({ grid_options: { columns } });
const stack = (...cards) => ({ type: "vertical-stack", cards });
// carte en bref : « T4 » (template T, sur quatre colonnes), « pop-up(T,n) » ou « Salon(T,n) »
const name = (x) => (x.cards ? (x.name || x.title || x.card_type || "pile") + "(" + x.cards.map(name).join() + ")" : (x.content || x.template || x.type) + (x.grid_options ? x.grid_options.columns : ""));
const names = (s, path) => s.cards(path || "lovelace").map(name).join();
// change le dashboard affiché, comme Home Assistant
const native = (c, act) => {
  const next = clone(c.root.lovelace.config);
  act(next.views);
  return c.root.lovelace.saveConfig(next);
};

const server = (cards, own) => {
  const s = new Server({ system: lib(Object.assign({ U: grid("u", "u bis") }, own ? {} : { T: grid("t", "t bis") })) });
  s.users.u1 = { declutter_plus_prefs: { skip_decluttering_import: true } };
  return s.addDashboard("lovelace", Object.assign({ views: [view(cards)] }, own ? { declutter_plus_templates: { T: grid("t", "t bis") } } : {}));
};
// carte index de la pop-up affichée : ouverte, changée par act, puis enregistrée ou annulée ; la pop-up revient
const inPopup = (u, index, act, end, place) => u.child(() => openInPopup(u, index, place), act || (() => {}), end === "annulée");

run("Boîte ouverte par une autre extension", [
  ["autre-extension", async () => {
    // une autre extension ouvre la boîte de HA avec une carte dite nouvelle, et l'enregistre plus tard à sa façon
    const acts = {
      "ajoute au milieu": [(cards, card) => cards.splice(1, 0, card), "T,T4,U2"],
      "ajoute avant": [(cards, card) => cards.unshift(card), "T4,T,U2"],
      "ajoute à la fin": [(cards, card) => cards.push(card), "T,U2,T4"],
      "remplace": [(cards, card) => cards.splice(0, 1, card), "T4,U2"],
      "ajoute en complétant": [(cards, card) => cards.push(Object.assign({ note: "ajoutée" }, card)), "T,U2,T4"],
      "refuse": [() => { throw new Error("refus de l'extension"); }, "T,U2"]
    };
    const seen = await play(mix(VERSIONS, Object.keys(acts)), async (profile, act) => {
      const s = server([DP("T"), DP("U")]);
      const c = await client(s, { profile });
      const u = new User(c);
      c.showCard(CARD0, {
        isNew: true,
        cardConfig: act === "remplace" ? c.root.lovelace.config.views[0].sections[0].cards[0] : DP("T"),
        saveCardConfig: async (card) => {
          await wait(20);
          await native(c, (views) => acts[act][0](views[0].sections[0].cards, card));
        }
      });
      await u.other(null);
      await u.renameTemplate("U", "U2");
      await u.change(width(4));
      await u.save();
      return [names(s) === acts[act][1], c.toasts.join()];
    });
    verdict("autre-extension", "Boîte ouverte par une autre extension : la carte est là où cette extension l'a mise, et son message d'erreur est affiché",
      all(seen, (id) => [true, /refuse/.test(id) ? "refus de l'extension" : ""]), seen);
  }],
  ["avec-sa-section", async () => {
    // une autre extension ajoute la carte en même temps que sa section ou sa vue, ou dans une section créée
    // pendant que la boîte était ouverte
    const add = (views, card) => views[0].sections.push({ type: "grid", cards: [card] });
    const acts = {
      "section": [add, "T,U2|T4"],
      "section au début": [(views, card) => views[0].sections.unshift({ type: "grid", cards: [card] }), "T4|T,U2"],
      "vue": [(views, card) => views.push(view([card])), "T,U2||T4"],
      "section créée depuis": [(views, card) => views[0].sections[1].cards.push(card), "T,U2|neuve,T4"]
    };
    const seen = await play(mix(VERSIONS, Object.keys(acts)), async (profile, act) => {
      const s = server([DP("T"), DP("U")]);
      const c = await client(s, { profile });
      const u = new User(c);
      c.showCard(CARD0, { isNew: true, cardConfig: DP("T"), saveCardConfig: (card) => native(c, (views) => acts[act][0](views, card)) });
      await u.other(null);
      if (act === "section créée depuis") await native(c, (views) => add(views, md("neuve")));
      await u.renameTemplate("U", "U2");
      await u.change(width(4));
      await u.save();
      return [s.dash.get("lovelace").config.views.map((v) => v.sections.map((x) => x.cards.map(name).join()).join("|")).join("||"), c.toasts.length];
    });
    verdict("avec-sa-section", "Carte ajoutée par une autre extension en même temps que sa section ou sa vue : elles sont enregistrées ensemble",
      all(seen, (id) => [Object.entries(acts).find(([act]) => id.endsWith(", " + act))[1][1], 0]), seen);
  }],
  ["autre-dashboard-fictif", async () => {
    // une extension s'en sert pour une carte à elle, qui n'est pas dans le dashboard affiché
    const seen = await play(mix(VERSIONS, [true, false]), async (profile, same) => {
      const s = server([DP("T"), DP("U")]);
      const before = JSON.stringify(s.dash.get("lovelace").config);
      const c = await client(s, { profile });
      const u = new User(c);
      let kept = null;
      // même carte que celle du dashboard, ou une autre
      const config = same ? DP("T") : DP("T", { variables: { v: "à part" } });
      c.showCard(CARD0, { cardConfig: config, saveCardConfig: async (card) => { await wait(5); kept = card; } });
      await u.other(null);
      await u.change(width(4));
      await u.save();
      return [name(kept || {}), JSON.stringify(s.dash.get("lovelace").config) === before, c.toasts.length];
    });
    verdict("autre-dashboard-fictif", "Boîte ouverte par une autre extension pour une carte gardée ailleurs : elle la reçoit, et le dashboard ne change pas",
      all(seen, () => ["T4", true, 0]), seen);
  }]
]);

run("Bubble Card", [
  ["popup-renommer", async () => {
    // la pop-up garde en mémoire ses cartes d'avant ; T sert aussi à côté, dans une autre vue et ailleurs
    const seen = await play(mix(VERSIONS, ENDS), async (profile, end) => {
      const s = server([DP("T"), popup([DP("T"), DP("T"), md("n")])]);
      s.dash.get("lovelace").config.views.push(view([DP("T")]));
      s.addDashboard("autre", { views: [view([DP("T")])] });
      const c = await client(s, { profile });
      const u = await new User(c, at(1)).open();
      await inPopup(u, 0, () => u.renameTemplate("T", "T2"), end);
      const shown = name(u.config);
      await u.change({ name: "Salon" });
      await u.save();
      return [shown.replace(/T2/g, "T"), names(s), name(s.dash.get("lovelace").config.views[1].sections[0].cards[0]), names(s, "autre"), c.toasts.length, !u.dialog._params];
    });
    verdict("popup-renommer", "Template renommé depuis une carte d'une pop-up, puis la pop-up enregistrée : toutes les cartes ont le nouveau nom",
      all(seen, () => ["pop-up(T,T,n)", "T2,Salon(T2,T2,n)", "T2", "T2", 0, true]), seen);
  }],
  ["popup-nom-repris", async () => {
    // T devient N, puis U devient T : la pop-up garde en mémoire deux cartes T, d'avant, et une carte U
    const seen = await play(mix(VERSIONS, ENDS, ["seule", "dans une pile"]), async (profile, end, where) => {
      const cards = popup([DP("T"), DP("T"), DP("U"), md("n")]);
      const isAlone = where === "seule";
      const s = server([DP("T"), isAlone ? cards : stack(cards, DP("U"))]);
      const c = await client(s, { profile });
      const u = await new User(c, at(1)).open();
      const act = async () => {
        await u.renameTemplate("T", "N");
        await u.renameTemplate("U", "T");
        await u.change(width(4));
      };
      await inPopup(u, 0, act, end, isAlone ? [] : ["cards", 0]);
      await u.change({ title: "Salon" });
      await u.save();
      return [names(s), c.toasts.length];
    });
    const want = (id) => {
      const inside = (/enregistrée/.test(id) ? "N4" : "N") + ",N,T,n)";
      return [/seule/.test(id) ? "N,Salon(" + inside : "N,Salon(pop-up(" + inside + ",T)", 0];
    };
    verdict("popup-nom-repris", "Même chose quand un autre template prend ensuite l'ancien nom : chaque carte de la pop-up garde le sien", all(seen, want), wrong(seen, want));
  }],
  ["popup-decluttering", async () => {
    // original decluttering-card : il reste sous l'ancien nom, et les cartes de la pop-up l'y trouveraient encore
    const seen = await play(mix(VERSIONS, ENDS, ["seule", "dans une pile"]), async (profile, end, where) => {
      const cards = popup([DP("O"), DP("O"), md("n")]);
      const isAlone = where === "seule";
      const s = server([DP("O"), isAlone ? cards : stack(cards, DP("O"))]);
      s.dash.get("lovelace").config.decluttering_templates = { O: grid("o") };
      const c = await client(s, { profile });
      const u = await new User(c, at(1)).open();
      const act = async () => {
        await u.renameTemplate("O", "N");
        await u.change(width(4));
      };
      await inPopup(u, 0, act, end, isAlone ? [] : ["cards", 0]);
      await u.change({ title: "Salon" });
      await u.save();
      return [names(s), Object.keys(s.dash.get("lovelace").config.decluttering_templates).join(), c.toasts.length];
    });
    const want = (id) => {
      const inside = (/enregistrée/.test(id) ? "N4" : "N") + ",N,n)";
      return [/seule/.test(id) ? "N,Salon(" + inside : "N,Salon(pop-up(" + inside + ",N)", "O", 0];
    };
    verdict("popup-decluttering", "Même chose pour un template de decluttering-card, dont l'original reste : toutes les cartes de la pop-up ont le nouveau nom", all(seen, want), wrong(seen, want));
  }],
  ["popup-1x", async () => {
    // template 1.x du dashboard modifié depuis une carte de la pop-up : il va dans le stockage système
    const seen = await play(mix(VERSIONS, ENDS), async (profile, end) => {
      const s = server([DP("T"), popup([DP("T"), md("n")])], true);
      const c = await client(s, { profile });
      const u = await new User(c, at(1)).open();
      await inPopup(u, 0, () => u.edit(0, () => md("neuf")), end);
      await u.change({ name: "Salon" });
      await u.save();
      return [names(s), Object.keys(s.own("lovelace")).join(), brief(s.templates().T), (await shows(s, "lovelace"))[0], c.toasts.length];
    });
    verdict("popup-1x", "Template 1.x modifié depuis une carte d'une pop-up, puis la pop-up enregistrée : la modification reste, l'ancien template ne revient pas",
      all(seen, () => ["T,Salon(T,n)", "", "neuf+t bis", "neuf+t bis", 0]), seen);
  }],
  ["popup-dans-une-pile", async () => {
    // la pile revient avec l'ancien nom : ses autres cartes doivent s'afficher et se modifier
    const seen = await play(mix(VERSIONS, ENDS), async (profile, end) => {
      const s = server([stack(DP("T"), popup([DP("T")]))]);
      const c = await client(s, { profile });
      const u = await new User(c, at(0)).open();
      await u.tab(1);
      await inPopup(u, 0, () => u.renameTemplate("T", "T2"), end, ["cards", 1]);
      const texts = look(u.dialog.preview._element).filter((x) => x.config || /^erreur/.test(x)).map((x) => (x.config ? x.config.content || x.config.type : x)).join();
      await u.tab(0);
      await u.change({ title: "Pile" });
      await u.save();
      return [texts, names(s), c.toasts.length];
    });
    verdict("popup-dans-une-pile", "Même chose pour une pop-up dans une pile : l'aperçu montre les templates, et toute la pile a le nouveau nom",
      all(seen, () => ["t,t bis", "Pile(T2,pop-up(T2))", 0]), seen);
  }],
  ["popup-dans-un-template", async () => {
    // la pop-up est une carte du template P, ouverte depuis l'aperçu
    const acts = {
      "largeur": [(u) => u.change(width(4)), "Salon(p,U4,U)+bas", "u+u bis"],
      "template modifié": [(u) => u.edit(0, () => md("neuf")), "Salon(p,U,U)+bas", "neuf+u bis"],
      "template renommé": [(u) => u.renameTemplate("U", "U2"), "Salon(p,U2,U2)+bas", "u+u bis"]
    };
    const seen = await play(mix(VERSIONS, Object.keys(acts)), async (profile, act) => {
      const s = server([DP("P"), DP("U")]);
      s.templates().P = grid(popup([md("p"), DP("U"), DP("U")]), "bas");
      const c = await client(s, { profile });
      const u = await new User(c, at(0)).open();
      await u.child(() => u.menu(0, "ll-edit-card"), async () => {
        await inPopup(u, 1, () => acts[act][0](u), "enregistrée");
        await u.change({ name: "Salon" });
      });
      await u.change(width(6));
      await u.save();
      const { P, U, U2 } = s.templates();
      return [names(s).replace("U2", "U"), P.card.cards.map(name).join("+"), brief(U2 || U), c.toasts.length, !u.dialog._params];
    });
    verdict("popup-dans-un-template", "Pop-up contenue dans un template : une de ses cartes est modifiée, puis la pop-up et la carte Declutter Plus sont enregistrées, sans rien perdre",
      all(seen, (id) => ["P6,U", ...acts[id.split(", ")[1]].slice(1), 0, true]), seen);
  }],
  ["popup-migree", async () => {
    // « Migrer » remplace la pile par une pop-up, dans le dashboard puis dans la boîte
    const seen = await play(mix(VERSIONS, ["onglet jamais ouvert", "onglet ouvert avant"], ["rien", "T renommé"]), async (profile, tab, act) => {
      const s = server([md("m"), stack({ type: "custom:bubble-card", card_type: "pop-up", hash: "#x" }, DP("T"), DP("U"))]);
      const c = await client(s, { profile });
      const u = await new User(c, at(1)).open();
      if (/avant/.test(tab)) {
        await u.tab(1);
        await u.tab(0);
      }
      await migratePopup(u);
      if (act !== "rien") await inPopup(u, 0, () => u.renameTemplate("T", "T2"), "enregistrée");
      await u.change({ name: "Salon" });
      await u.save();
      return [names(s), c.toasts.length, !u.dialog._params];
    });
    verdict("popup-migree", "Ancienne pop-up migrée par Bubble Card dans la boîte d'édition, puis modifiée : elle s'enregistre",
      all(seen, (id) => ["m,Salon(" + (/rien/.test(id) ? "T" : "T2") + ",U)", 0, true]), seen);
  }],
  ["pile-rouverte", async () => {
    // Bubble Card rouvre la pile avec les mêmes fonctions de Home Assistant : la création y continue
    const seen = await play(mix(VERSIONS, ENDS), async (profile, end) => {
      const s = server([stack(DP(""), popup([md("p")]))]);
      const c = await client(s, { profile });
      const u = await new User(c, at(0)).open();
      await inPopup(u, 0, () => u.dialog.change(md("p2")), end, ["cards", 1]);
      await u.create("neuf");
      await u.save();
      return [names(s), "neuf" in s.templates(), c.toasts.length, !u.dialog._params];
    });
    verdict("pile-rouverte", "Template créé dans une pile après l'éditeur d'une carte de sa pop-up : il est écrit avec la carte",
      all(seen, (id) => ["pile(neuf,pop-up(" + (/annulée/.test(id) ? "p" : "p2") + "))", true, 0, true]), seen);
  }],
  ["annuler-pendant", async () => {
    // Annuler pendant que la carte de la pop-up attend l'écriture de son nouveau template : Bubble Card a déjà
    // remis la pop-up, sans cette carte ; la fin de l'attente ne doit pas la fermer
    const seen = await play(mix(VERSIONS), async (profile) => {
      const s = server([md("m"), popup([DP(""), md("n")])]);
      const c = await client(s, { profile });
      const u = await new User(c, at(1)).open();
      await inPopup(u, 1, () => u.dialog.change(md("n2")), "enregistrée");
      await openInPopup(u, 0);
      await u.create("neuf");
      s.latency = () => 60;
      const saving = u.dialog.save();
      await wait(30);
      const { _params } = u.dialog;
      const early = !("neuf" in s.templates());
      u.dialog.cancel();
      await u.other(_params);
      await saving;
      await s.idle(200);
      s.latency = () => 1;
      const shown = u.dialog._params && name(u.config);
      const told = c.toasts.splice(0).join();
      await u.save();
      return [early, shown, told, names(s), c.toasts.length];
    });
    verdict("annuler-pendant", "Carte d'une pop-up enregistrée, puis Annuler pendant l'attente : la pop-up reste ouverte avec ses changements, et un message dit que la carte n'est pas enregistrée",
      Object.values(seen).every((x) => x[0] && x[1] === "pop-up(custom:declutter-plus-card,n2)" && /^Rien n'a été enregistré/.test(x[2]) && x[3] === "m,pop-up(custom:declutter-plus-card,n2)" && !x[4]), seen);
  }],
  ["ouverte-pendant", async () => {
    // carte de la pop-up ouverte pendant que la pile s'enregistre : la fin de l'enregistrement fermerait la boîte
    const seen = await play(mix(VERSIONS), async (profile) => {
      const s = server([stack(DP("T"), popup([md("p")]))]);
      const c = await client(s, { profile });
      const u = await new User(c, at(0)).open();
      await u.change({ title: "Pile" });
      s.latency = () => 40;
      const saving = u.dialog.save();
      await wait(5);
      await openInPopup(u, 0, ["cards", 1]);
      await saving;
      await s.idle(150);
      s.latency = () => 1;
      const during = [name(u.config), names(s), c.said.splice(0).join()];
      await u.dialog.change(md("p2"));
      await u.idle();
      const child = u.dialog._params;
      await u.save();
      await u.other(child);
      await u.save();
      return during.concat(names(s), c.toasts.length, !u.dialog._params);
    });
    verdict("ouverte-pendant", "Carte d'une pop-up ouverte pendant que la pile qui la contient s'enregistre : son éditeur reste ouvert, un message dit que la pile est enregistrée, et la suite aussi",
      all(seen, () => ["p", "Pile(T,pop-up(p))", "Enregistré", "Pile(T,pop-up(p2))", 0, true]), seen);
  }]
]);

run("card-mod", [
  ["card-mod", async () => {
    // l'éditeur ne reçoit pas card_mod : revenir de l'éditeur d'une carte du template ne doit pas l'effacer
    const acts = {
      "modifiée": [(u) => u.edit(0, () => md("neuf")), "neuf+t bis"],
      "ouverte puis annulée": [(u) => u.edit(0, () => md("neuf"), true), "t+t bis"],
      "dupliquée": [(u) => u.duplicate(1), "t+t bis+t bis"],
      "template renommé": [(u) => u.renameTemplate("T", "T2"), "t+t bis"]
    };
    const seen = await play(mix(["2026.6", "2026.12"], ["card-mod ancien", "card-mod actuel"], ["seule", "dans une pile"], Object.keys(acts), ["puis la largeur", "sans autre changement"]), async (profile, version, where, act, after) => {
      const card = DP("T", { card_mod: STYLE });
      const s = server([where === "seule" ? card : stack(md("p"), card), md("m")]);
      const c = await client(s, { profile });
      installCardMod(c, version === "card-mod ancien");
      const u = await new User(c, at(0)).open();
      if (where !== "seule") {
        u.at = 1;
        await u.tab(1);
      }
      await acts[act][0](u);
      if (after === "puis la largeur") {
        const next = u.config;
        Object.assign(next.cards ? next.cards[1] : next, width(4));
        u.dialog.change(next);
        await u.idle();
      }
      await u.save();
      const saved = s.cards("lovelace")[0];
      const own = saved.cards ? saved.cards[1] : saved;
      return [JSON.stringify(own.card_mod) === JSON.stringify(STYLE), name(own).replace("T2", "T"), brief(s.templates().T || s.templates().T2), c.toasts.length];
    });
    verdict("card-mod", "Carte Declutter Plus avec un style card-mod : son template est modifié ou renommé, puis elle est enregistrée ; elle garde son style",
      all(seen, (id) => {
        const [, , , act, after] = id.split(", ");
        return [true, after === "puis la largeur" ? "T4" : "T", acts[act][1], 0];
      }), seen);
  }],
  ["card-mod-imbriquee", async () => {
    // carte Declutter Plus avec un style, contenue dans un template et ouverte depuis l'aperçu
    const seen = await play(mix(["card-mod ancien", "card-mod actuel"], ["enregistrée", "annulée"]), async (version, end) => {
      const s = server([DP("P")]);
      s.templates().P = grid(DP("T", { card_mod: STYLE }), "bas");
      const c = await client(s);
      installCardMod(c, version === "card-mod ancien");
      const u = await new User(c, at(0)).open();
      await u.child(() => u.menu(0, "ll-edit-card"), async () => {
        await u.edit(0, () => md("neuf"), end === "annulée");
        await u.change(width(6));
      });
      await u.save();
      const [card] = s.templates().P.card.cards;
      return [JSON.stringify(card.card_mod) === JSON.stringify(STYLE), name(card), brief(s.templates().T), c.toasts.length];
    });
    verdict("card-mod-imbriquee", "Même chose pour une carte Declutter Plus contenue dans un template",
      all(seen, (id) => [true, "T6", /annulée/.test(id) ? "t+t bis" : "neuf+t bis", 0]), seen);
  }]
]);
