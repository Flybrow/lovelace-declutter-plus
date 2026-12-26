"use strict";
// Anciens templates : Declutter Plus 1.x (dans un dashboard) et decluttering-card. Rien ne doit
// être perdu, masqué, ni proposé en double.
const { Server, client, User, run, verdict, DP, md, tpl, view, lib, brief, look, shows } = require("../simulated");

const own = () => ({ views: [view([DP("T"), DP("U")])], declutter_plus_templates: { T: tpl("T"), U: tpl("U") } });
const stored = (s, url) => s.dash.get(url).config.declutter_plus_templates || {};
// ce qu'affiche une carte, page rechargée
const shown = async (s, urlPath, config) => {
  const c = await client(s, { urlPath });
  const card = await c.place(config);
  return c.text(card) || "affichée";
};
const neuf = (x) => Object.assign(x, { content: "neuf" });

run("Anciens templates", [
  ["stockage-1x", async () => {
    const make = () => new Server().addDashboard("lovelace", { views: [view([DP("T")])] }).addDashboard("declutter-plus", own(), { show_in_sidebar: false });
    const s = make();
    await (await new User(await client(s, { urlPath: "declutter-plus" })).open()).edit(0, neuf);
    verdict("stockage-1x-modifier", "Template 1.x modifié depuis son dashboard de stockage : il y reste, modifié", brief(stored(s, "declutter-plus").T) === "neuf", { stockage: stored(s, "declutter-plus") });
    const s2 = make();
    const u = await new User(await client(s2, { urlPath: "declutter-plus" })).open();
    await u.manage();
    await u.rename("T", "T", "ma description");
    verdict("stockage-1x-decrire", "Même chose en changeant sa description", !!stored(s2, "declutter-plus").T, { stockage: stored(s2, "declutter-plus") });
    const s3 = make();
    await (await new User(await client(s3)).open()).edit(0, neuf);
    verdict("stockage-1x-ailleurs", "Modifié depuis un autre dashboard : il reste dans le stockage 1.x", brief(stored(s3, "declutter-plus").T) === "neuf", { stockage: stored(s3, "declutter-plus") });
  }],
  ["local-coupure", async () => {
    // la version modifiée est écrite, mais la connexion coupe quand l'ancienne est retirée du dashboard
    const SAVE = { type: "lovelace/config/save", url_path: "lovelace" };
    const s = new Server().addDashboard("lovelace", own());
    const u = await new User(await client(s)).open();
    s.lose(SAVE);
    await u.edit(0, neuf);
    verdict("local-coupure-modifier", "Template 1.x modifié, connexion coupée quand l'ancienne version est retirée : la nouvelle est bien celle qui s'affiche", brief(s.templates().T) === "neuf" && !stored(s, "lovelace").T && !u.notices.some((x) => /Erreur/.test(x)), { systeme: s.templates(), dashboard: Object.keys(stored(s, "lovelace")), messages: u.notices });
    const s2 = new Server().addDashboard("lovelace", own());
    const u2 = await new User(await client(s2)).open();
    await u2.manage();
    s2.lose(SAVE);
    await u2.deleteTemplate("U");
    verdict("local-coupure-supprimer", "Même chose en le supprimant : supprimé, une seule fois dans la corbeille", !stored(s2, "lovelace").U && s2.trash().map((x) => x.name).join() === "U" && !u2.notices.some((x) => /Erreur/.test(x)), { dashboard: Object.keys(stored(s2, "lovelace")), corbeille: s2.trash().map((x) => x.name), messages: u2.notices });
  }],
  ["local-autre-bibliotheque", async () => {
    // toutes les cartes du dashboard affichent son propre T, quelle que soit la bibliothèque qu'elles
    // nomment ; une fois T dans le stockage système, elles doivent nommer celle où il est
    const garden = { library: "jardin" };
    const make = () => new Server({ system: { declutter_plus_jardin: { version: 1, templates: { x: tpl("x") } } } })
      .addDashboard("lovelace", { views: [view([DP("T", garden), DP("T")])], declutter_plus_templates: { T: tpl("T") }, decluttering_templates: { D: { card: DP("T") } } });
    const act = {
      "modifié": async (u) => { await u.edit(0, neuf); },
      "déplacé": async (u) => { await u.manage(); await u.unfold("T"); await u.click(/^Déplacer vers le stockage système/); },
      "renommé": async (u) => { await u.manage(); await u.rename("T", "T2"); }
    };
    for (const [what, gesture] of Object.entries(act)) {
      for (const from of [0, 1]) {
        const s = make();
        const u = await new User(await client(s), ["views", 0, "sections", 0, "cards", from]).open();
        await gesture(u);
        const config = s.dash.get("lovelace").config;
        const c = await client(s);
        const texts = [];
        for (const card of config.views[0].sections[0].cards) texts.push(look((await c.place(card))._element).map((x) => (x.config ? x.config.content : x)).join());
        const wanted = what === "modifié" ? "neuf,neuf" : "T,T";
        verdict("local-autre-bibliotheque-" + what + "-" + from, "Template 1.x d'un dashboard " + what + " depuis une carte qui " + (from ? "ne nomme pas de bibliothèque" : "en nomme une autre") + " : toutes ses cartes l'affichent encore",
          texts.join() === wanted && !stored(s, "lovelace").T && JSON.stringify(config.decluttering_templates) === JSON.stringify({ D: { card: DP("T") } }), { affiche: texts, cartes: config.views[0].sections[0].cards, messages: u.notices });
      }
    }
  }],
  ["config-perimee", async () => {
    // réponse à l'enregistrement du dashboard perdue : la page garde l'ancienne config en mémoire
    const s = new Server().addDashboard("lovelace", { views: [view([DP("T", { library: "mon-dash" })])] }).addDashboard("mon-dash", own());
    const u = await new User(await client(s, { urlPath: "mon-dash" })).open();
    await u.manage();
    s.lose({ type: "lovelace/config/save", url_path: "mon-dash" });
    await u.rename("T", "T2");
    const cards = ["lovelace", "mon-dash"].map((url) => s.dash.get(url).config.views[0].sections[0].cards[0].template);
    verdict("config-perimee", "Template 1.x renommé, réponse perdue : le renommage est complet, rien n'est effacé", cards.join() === "T2,T2" && brief(stored(s, "mon-dash").T2) === "T" && brief(stored(s, "mon-dash").U) === "U" && !stored(s, "mon-dash").T,
      { cartes: cards, mon_dash: stored(s, "mon-dash"), messages: u.notices });
  }],
  ["stockage-1x-homonyme", async () => {
    // stockage 1.x : A contient le C de la bibliothèque « jardin », et il y a aussi un C ici
    const garden = { library: "jardin" };
    const make = () => new Server({ system: { declutter_plus_jardin: { version: 1, templates: { C: tpl("jardin") } } } })
      .addDashboard("lovelace", { views: [view([DP("C", garden), DP("A"), DP("C")])] })
      .addDashboard("declutter-plus", { views: [], declutter_plus_templates: { A: { card: DP("C", garden) }, C: tpl("d'ici") } }, { show_in_sidebar: false });
    for (const [id, card, what, isUsed] of [
      ["stockage-1x-homonyme", 0, "Template d'une autre bibliothèque renommé : ceux du stockage 1.x qui le contiennent suivent, même s'il y a un homonyme", true],
      ["stockage-1x-homonyme-ici", 2, "Template du stockage 1.x renommé : ceux qui contiennent son homonyme d'une autre bibliothèque ne changent pas", false]
    ]) {
      const s = make();
      const u = await new User(await client(s), ["views", 0, "sections", 0, "cards", card]).open();
      await u.manage();
      await u.rename("C", "C2");
      const texts = (await shows(s, "lovelace")).join();
      verdict(id, what, texts === "jardin,jardin,d'ici" && /1 autre\(s\) template\(s\) : A/.test(u.c.confirms[0]) === isUsed, { affiche: texts, question: u.c.confirms[0], A: stored(s, "declutter-plus").A });
    }
    // même chose quand la bibliothèque est un dashboard ordinaire, dont les templates servent aussi ailleurs
    const mine = { library: "ici" };
    const s = new Server({ system: { declutter_plus_jardin: { version: 1, templates: { C: tpl("jardin") } } } })
      .addDashboard("lovelace", { views: [view([DP("A", mine), DP("C", mine)])] })
      .addDashboard("ici", { views: [view([DP("C"), DP("C", garden)])], declutter_plus_templates: { A: { card: DP("C", garden) }, C: tpl("d'ici") } });
    const u = await new User(await client(s, { urlPath: "ici" })).open();
    await u.manage();
    await u.rename("C", "C2");
    const texts = [(await shows(s, "lovelace")).join(), (await shows(s, "ici")).join()];
    verdict("library-dashboard-homonyme", "Même chose pour les templates 1.x d'un dashboard, affichés aussi sur un autre", texts.join(" / ") === "jardin,d'ici / d'ici,d'ici", { affiche: texts, A: stored(s, "ici").A, cartes: s.cards("ici") });
  }],
  ["ajout-en-cours", async () => {
    const s = new Server().addDashboard("lovelace", own());
    const u = await new User(await client(s)).newCard(DP("T"));
    await u.edit(0, neuf);
    await u.save();
    const c = await client(s);
    const card = await c.place(DP("T"));
    const texte = card._element.shadowRoot.querySelector("fake-card").config.content;
    verdict("ajout-en-cours", "Template 1.x modifié pendant l'ajout d'une carte au dashboard : la version modifiée reste affichée", texte === "neuf", { affiche: texte, dashboard: stored(s, "lovelace"), systeme: s.templates() });
  }],
  ["library-dashboard", async () => {
    // option library = dashboard ordinaire qui porte des templates 1.x (cas décrit par le README)
    const home = DP("T", { library: "mon-dash" });
    const make = () => new Server().addDashboard("lovelace", { views: [view([home])] }).addDashboard("mon-dash", own());
    const card = (s, url) => s.dash.get(url).config.views[0].sections[0].cards[0];
    const both = async (s) => [await shown(s, "lovelace", card(s, "lovelace")), await shown(s, "mon-dash", card(s, "mon-dash"))];
    const s = make();
    const page = await client(s, { urlPath: "mon-dash" });
    const live = await page.place(DP("T"));
    await (await new User(page).open()).edit(0, neuf);
    const after = await both(s);
    verdict("library-dashboard-modifier", "T modifié sur mon-dash : les cartes « library: mon-dash » des autres dashboards l'affichent toujours, modifié",
      after.join() === "affichée,affichée" && brief(stored(s, "mon-dash").T) === "neuf" && !Object.keys(s.templates()).length, { cartes: after, mon_dash: stored(s, "mon-dash"), systeme: s.templates() });
    verdict("library-dashboard-page", "Les autres cartes de la page montrent aussitôt la version modifiée", live._element.shadowRoot.querySelector("fake-card").config.content === "neuf", {});

    // renommé depuis mon-dash, puis depuis une carte qui nomme la bibliothèque
    for (const [id, urlPath] of [["library-dashboard-renommer", "mon-dash"], ["library-dashboard-renommer-ailleurs", undefined]]) {
      const s2 = make();
      const u2 = await new User(await client(s2, urlPath ? { urlPath } : {})).open();
      await u2.manage();
      const count = u2.row("T").querySelector(".tpl-sub").textContent;
      await u2.rename("T", "T2");
      const cards = [card(s2, "lovelace"), card(s2, "mon-dash")];
      verdict(id, "T renommé " + (urlPath ? "sur mon-dash" : "depuis une carte « library: mon-dash »") + " : toutes ses cartes suivent, et sont comptées avant",
        cards.every((x) => x.template === "T2") && (await both(s2)).join() === "affichée,affichée" && /utilisé par 2 carte/.test(count) && !!stored(s2, "mon-dash").T2 && !stored(s2, "mon-dash").T,
        { cartes: cards, comptées: count, mon_dash: Object.keys(stored(s2, "mon-dash")), messages: u2.notices });
    }

    const s3 = make();
    const u3 = await new User(await client(s3, { urlPath: "mon-dash" })).open();
    await u3.manage();
    await u3.unfold("T");
    await u3.click(/^Déplacer vers le stockage système/);
    verdict("library-dashboard-deplacer-un", "« Déplacer vers le stockage système » : refusé et expliqué quand des cartes nomment ce dashboard",
      (await both(s3)).join() === "affichée,affichée" && !!stored(s3, "mon-dash").T && u3.notices.some((x) => x.includes("library: mon-dash")), { messages: u3.notices });

    // P, du stockage système, est affiché sur mon-dash : T, qui y reste, ne peut pas prendre son nom
    const s5 = new Server({ system: lib({ P: tpl("P") }) }).addDashboard("lovelace", { views: [view([home])] })
      .addDashboard("mon-dash", Object.assign(own(), { views: [view([DP("T"), DP("P")])] }));
    const u5 = await new User(await client(s5, { urlPath: "mon-dash" })).open();
    await u5.manage();
    await u5.rename("T", "P");
    const c5 = await client(s5, { urlPath: "mon-dash" });
    const texts = [];
    for (const config of s5.dash.get("mon-dash").config.views[0].sections[0].cards) texts.push(look((await c5.place(config))._element).map((x) => (x.config ? x.config.content : x)).join());
    verdict("library-dashboard-nom-pris", "T renommé avec le nom d'un template système affiché sur mon-dash : refusé, il le masquerait",
      texts.join() === "T,P" && !!stored(s5, "mon-dash").T && u5.notices.some((x) => /« P » existe déjà/.test(x)), { affiche: texts, mon_dash: Object.keys(stored(s5, "mon-dash")), messages: u5.notices });

    const s4 = make();
    const u4 = await new User(await client(s4)).open();
    await u4.manage();
    await u4.click(/^Déplacer vers le nouveau stockage/);
    const there = await both(s4);
    verdict("library-dashboard-deplacer", "« Déplacer vers le nouveau stockage » ne casse pas les cartes du dashboard d'origine",
      there.join() === "affichée,affichée" && !stored(s4, "mon-dash").T && !!s4.templates("mon-dash").T, { cartes: there, carte_de_mon_dash: card(s4, "mon-dash"), messages: u4.notices });
  }],
  ["migration", async () => {
    const make = () => new Server().addDashboard("lovelace", { views: [view([DP("T")])] }).addDashboard("declutter-plus", own(), { show_in_sidebar: false });
    const s = make();
    const u = await new User(await client(s)).open();
    await u.manage();
    await u.click(/^Déplacer vers le nouveau stockage/);
    verdict("migration-message", "Déplacement des templates 1.x : son résultat est annoncé", u.notices.some((x) => /ont été déplacés|déplacés dans le nouveau stockage : 2/.test(x)), { messages: u.notices, système: Object.keys(s.templates()) });
    // copie écrite, puis la relecture de vérification échoue
    const s2 = make();
    const u2 = await new User(await client(s2)).open();
    await u2.manage();
    const handle = s2._handle.bind(s2);
    s2._handle = async (msg, user) => {
      const result = await handle(msg, user);
      if (msg.type === "frontend/set_system_data" && msg.key === "declutter_plus") {
        s2._handle = handle;
        s2.fail({ type: "frontend/get_system_data", key: "declutter_plus" });
      }
      return result;
    };
    await u2.click(/^Déplacer vers le nouveau stockage/);
    const interrupted = s2.dash.has("declutter-plus") && !!s2.templates().T;
    // entre-temps, T est modifié dans le nouveau stockage : c'est cette version qui compte
    s2.system.declutter_plus.templates.T = tpl("T plus récent");
    const later = await new User(await client(s2)).open();
    await later.manage();
    const link = later.find(/^Terminer le déplacement/);
    if (link) await later.click(/^Terminer le déplacement/);
    verdict("migration-interrompue", "Déplacement interrompu après la copie : on peut le terminer, l'ancien dashboard ne reste pas oublié",
      interrupted && !!link && !s2.dash.has("declutter-plus") && brief(s2.templates().T) === "T plus récent" && !!s2.templates().U && !later.find(/^Terminer le déplacement/),
      { interrompu: interrupted, messages: later.notices, ancien_dashboard: s2.dash.has("declutter-plus"), templates: s2.templates() });
    verdict("migration-ancienne-version", "Sa version restée dans l'ancien dashboard va dans la corbeille", s2.trash().map((x) => x.name + ":" + brief(x.raw)).join() === "T:T", { corbeille: s2.trash() });
    // déplacement demandé depuis un onglet resté ouvert, alors que tout a disparu entre-temps
    const s3 = make();
    const u3 = await new User(await client(s3)).open();
    await u3.manage();
    s3.dash.delete("declutter-plus");
    await u3.click(/^Déplacer vers le nouveau stockage/);
    verdict("migration-disparue", "Ancien dashboard supprimé entre-temps : c'est dit, et rien n'est écrit", u3.notices.some((x) => /n'existe plus/.test(x)) && !s3.system.declutter_plus, { messages: u3.notices, systeme: Object.keys(s3.system) });
  }],
  ["pile-ouverte", async () => {
    // templates déplacés depuis une pile ouverte, dont une carte ne nomme pas la bibliothèque
    for (const end of ["save", "cancel"]) {
      const s = new Server({ system: lib({}) })
        .addDashboard("ici", { views: [view([{ type: "vertical-stack", cards: [DP("T", { library: "ici" }), DP("T")] }])], declutter_plus_templates: { T: tpl("à moi") } });
      const u = await new User(await client(s, { urlPath: "ici" })).open();
      await u.manage();
      await u.click(/^Déplacer vers le nouveau stockage/);
      await u.closeManage();
      if (end === "save") {
        await u.dialog.change(Object.assign(u.config, { title: "Titre" }));
        await u.idle();
      }
      await u[end]();
      const stack = s.cards("ici")[0];
      verdict("pile-ouverte-" + end, "Templates déplacés depuis une pile ouverte, puis " + (end === "save" ? "Enregistrer" : "Annuler") + " : toutes ses cartes les affichent encore",
        !Object.keys(s.own("ici")).length && !!s.templates("ici").T && stack.cards.every((x) => x.library === "ici") && (stack.title === "Titre") === (end === "save"), { pile: stack, messages: u.c.toasts });
    }
  }],
  ["imbrique-ailleurs", async () => {
    // un template déplacé contient une carte qui nomme une autre bibliothèque ; ici, elle affichait B
    const seen = {};
    for (const known of [false, true]) {
      const s = new Server({ system: known ? { declutter_plus_jardin: { version: 1, templates: { B: tpl("b du jardin") } } } : {} })
        .addDashboard("ici", { views: [view([DP("A", { library: "ici" })])], declutter_plus_templates: { A: { card: DP("B", { library: "jardin" }) }, B: tpl("b") } })
        .addDashboard("autre", { views: [view([DP("A", { library: "ici" })])] });
      const u = await new User(await client(s, { urlPath: "ici" })).open();
      await u.manage();
      await u.click(/^Déplacer vers le nouveau stockage/);
      seen[known ? "existe" : "absente"] = [(await shows(s, "ici")).join(), (await shows(s, "autre")).join()].join(" / ");
    }
    verdict("imbrique-ailleurs", "Template déplacé qui contient une carte d'une autre bibliothèque : elle garde la sienne si le template y existe, sinon elle affiche encore celui d'ici", seen.absente === "b / b" && seen.existe.endsWith(" / b du jardin"), seen);
  }],
  ["imbrique-local", async () => {
    const s = new Server({ system: lib({ Z: { card: DP("T") } }) }).addDashboard("lovelace", { views: [view([DP("T")])], declutter_plus_templates: { T: tpl("T") } });
    const u = await new User(await client(s)).open();
    await u.manage();
    await u.rename("T", "T2");
    verdict("imbrique-local", "Template 1.x renommé : les templates qui le contiennent suivent", brief(s.templates().Z) === "T2" && !!s.templates().T2, { Z: s.templates().Z, templates: Object.keys(s.templates()) });
  }],
  ["decluttering-repropose", async () => {
    const decluttering = () => ({ D: { default: [{ entity: "light.a" }], card: { type: "tile", entity: "[[entity]]" } } });
    const make = () => new Server({ system: lib({ autre: tpl("x") }) }).addDashboard("lovelace", { views: [view([DP("D")])], decluttering_templates: decluttering() });
    const again = async (s) => (await new User(await client(s)).open()).offer();
    const s = make();
    const u = await new User(await client(s)).open();
    const first = await u.offer();
    await u.manage();
    await u.unfold("D");
    await u.click(/^Déplacer vers le stockage système/);
    const moved = await again(s);
    verdict("decluttering-repropose-deplacer", "Template decluttering-card déjà copié par « Déplacer » : il n'est plus proposé", !!first && !moved, { avant: first, après: moved });
    const s2 = make();
    await (await new User(await client(s2)).open()).edit(0, (x) => Object.assign(x, { name: "neuf" }));
    const edited = await again(s2);
    verdict("decluttering-repropose-modifier", "Même chose après une modification, qui le copie aussi", !edited, { après: edited });
  }],
  ["creation-1x-illisible", async () => {
    const s = new Server().addDashboard("lovelace", { views: [view([DP(""), DP("T")])] }).addDashboard("declutter-plus", own(), { show_in_sidebar: false });
    s.fail({ type: "lovelace/config", url_path: "declutter-plus", times: 3 });
    const u = await new User(await client(s)).open();
    await u.click(/^Créer un template/);
    u.type(u.panel.querySelector("input.text"), "neuf");
    await u.save();
    const card = await shown(s, "lovelace", DP("T"));
    verdict("creation-1x-illisible", "Créer un template pendant que le stockage 1.x est illisible ne masque pas les templates 1.x", card === "affichée", { carte_T: card, système: Object.keys(s.templates()) });
  }],
  ["memoire-des-copies", async () => {
    const all = { A: tpl("a"), B: tpl("b") };
    const s = new Server({ system: { declutter_plus_decluttering_copied: { version: 1, copied: { X: "1", Y: "2" } } } }).addDashboard("lovelace", { views: [view([DP("")])], decluttering_templates: all });
    const u = await new User(await client(s)).open();
    await u.offer();
    s.fail({ type: "frontend/get_system_data", key: "declutter_plus_decluttering_copied" });
    await u.click(/^Copier/);
    const kept = Object.keys(s.system.declutter_plus_decluttering_copied.copied);
    verdict("memoire-des-copies", "Une lecture ratée de la mémoire des copies ne l'efface pas", kept.includes("X"), { mémoire: kept });
  }],
  ["contenu", async () => {
    // témoin : un template decluttering-card s'affiche tel quel, et n'est jamais modifié
    const s = new Server().addDashboard("lovelace", { views: [view([DP("D")])], decluttering_templates: { D: { default: [{ t: "x" }], card: md("[[t]]") } } });
    const c = await client(s);
    const card = await c.place(DP("D"));
    verdict("contenu-decluttering", "Template decluttering-card affiché sans être copié", card._element.shadowRoot.querySelector("fake-card").config.content === "x" && !Object.keys(s.templates()).length, { texte: c.text(card) });
  }]
]);
