"use strict";
// Templates 1.x propres à un dashboard : ses cartes les affichent quelle que soit la bibliothèque
// qu'elles nomment, et les autres dashboards peuvent les utiliser avec « library: <ce dashboard> ».
// Aucun geste ne doit leur faire perdre leur template, ni leur en montrer un autre.
const { Server, client, User, run, verdict, DP, md, tpl, grid, view, lib, brief, clone, shows, until } = require("../simulated");

const LOST = { code: 3, message: "Connection lost" };
const OWN = "declutter_plus_templates";
const own = (s, path) => s.dash.get(path).config[OWN] || {};
const cardsOf = (s, path) => s.dash.get(path).config.views[0].sections[0].cards;
const dashboard = (cards, templates) => Object.assign({ views: [view(cards)] }, templates ? { [OWN]: templates } : {});
const failed = (messages) => messages.filter((x) => /Erreur|Rien n'a|pas été enregistré/.test(x));
// T, propre au dashboard lovelace, est aussi affiché par « autre »
const usedElsewhere = () => new Server({ system: lib({ X: tpl("x") }) })
  .addDashboard("lovelace", dashboard([DP("T")], { T: grid("un", "deux") }))
  .addDashboard("autre", dashboard([DP("T", { library: "lovelace" })]));

run("Templates propres à un dashboard", [
  ["utilise-ailleurs", async () => {
    // une panne pendant qu'on cherche qui l'utilise ne doit pas faire croire que personne ne l'utilise
    const rules = {
      "sans-panne": null,
      "liste": { type: "lovelace/dashboards/list", error: LOST },
      "dashboard": { type: "lovelace/config", url_path: "autre", error: LOST },
      "refus": { type: "lovelace/config", url_path: "autre", error: { code: "unknown_error", message: "Refus" } }
    };
    for (const [id, rule] of Object.entries(rules)) {
      const s = usedElsewhere();
      const u = await new User(await client(s)).open();
      if (rule) s.fail(clone(rule));
      await u.edit(0, () => md("un bis"));
      verdict("utilise-ailleurs-modifier-" + id, "Template modifié, " + (rule ? "une panne pendant la recherche de ses utilisations (" + id + ")" : "sans panne") + " : l'autre dashboard l'affiche encore, modifié",
        (await shows(s, "autre")).join() === "un bis+deux" && !Object.keys(s.templates()).includes("T"), { autre: await shows(s, "autre"), messages: u.notices });
      const s2 = usedElsewhere();
      const u2 = await new User(await client(s2)).open();
      await u2.manage();
      await u2.unfold("T");
      if (rule) s2.fail(clone(rule));
      await u2.click(/^Déplacer vers le stockage système/);
      verdict("utilise-ailleurs-deplacer-" + id, "Même chose pour « Déplacer vers le stockage système » : refusé, et expliqué", (await shows(s2, "autre")).join() === "un+deux" && !!own(s2, "lovelace").T && u2.notices.length > 0, { messages: u2.notices });
    }
    // vraie bibliothèque WebSocket de Home Assistant : connexion coupée un moment
    const s = usedElsewhere();
    const c = await client(s, { real: true });
    const u = await new User(c).open();
    c.link.when((m) => m.type === "lovelace/config" && m.url_path === "autre", 300, false);
    await u.duplicate(0);
    await until(() => u.notices.length, 6000);
    verdict("utilise-ailleurs-coupure", "Même chose quand la connexion coupe un moment : modifié là où il est", (await shows(s, "autre")).join() === "un+un+deux" && !s.templates().T && !failed(u.notices).length, { autre: await shows(s, "autre"), messages: u.notices });
    c.conn.close();
  }],
  ["importer-restaurer", async () => {
    const acts = {
      "importer": async (u) => { u.editor._importText(JSON.stringify({ T: grid("un", "deux", "trois") })); await u.idle(); },
      "restaurer": async (u) => { await u.deleteTemplate("T"); await u.restore(0); },
      "restaurer-version": async (u) => { await u.rename("T", "T", "note"); await u.restore(0); }
    };
    for (const [id, act] of Object.entries(acts)) {
      const s = usedElsewhere();
      const u = await new User(await client(s)).open();
      await u.manage();
      await act(u);
      const wanted = id === "importer" ? "un+deux+trois" : "un+deux";
      const seen = [...(await shows(s, "lovelace")), ...(await shows(s, "autre"))];
      verdict("importer-restaurer-" + id, "Template utilisé aussi ailleurs : " + { "importer": "remplacé par un import", "restaurer": "supprimé puis restauré", "restaurer-version": "revenu à une version précédente" }[id] + ", il reste affiché partout",
        seen.join() === [wanted, wanted].join() && brief(own(s, "lovelace").T) === wanted && !s.templates().T, { affiche: seen, dashboard: Object.keys(own(s, "lovelace")), systeme: Object.keys(s.templates()), messages: u.notices });
    }
    // supprimé ici, restauré depuis un autre dashboard : il revient dans le sien
    const s = usedElsewhere();
    const u = await new User(await client(s)).open();
    await u.manage();
    await u.deleteTemplate("T");
    await u.cancel();
    const u2 = await new User(await client(s, { urlPath: "autre" })).open();
    await u2.manage();
    const row = u2.popup.querySelector(".trash-row").textContent;
    await u2.restore(0);
    verdict("restaurer-depuis-ailleurs", "Template 1.x supprimé, puis restauré depuis un autre dashboard : il revient dans le sien, et la corbeille le nomme",
      (await shows(s, "lovelace")).join() === "un+deux" && (await shows(s, "autre")).join() === "un+deux" && !!own(s, "lovelace").T && /lovelace|Aperçu/.test(row), { corbeille: row, dashboard: Object.keys(own(s, "lovelace")), messages: u2.notices });
  }],
  ["restaurer-a-cote", async () => {
    // ce dashboard garde son template T, utilisé ailleurs ; celui du même nom, affiché par les cartes d'un
    // autre dashboard, avait été supprimé (ou remplacé) puis est restauré d'ici : il revient chez lui
    const libraries = { "stockage système": "declutter-plus", "autre bibliothèque 1.x": "vieux" };
    const seen = {};
    for (const [where, library] of Object.entries(libraries)) {
      for (const there of ["absent", "présent"]) {
        for (const answer of there === "présent" ? [true, false] : [true]) {
          const named = library === "vieux" ? { library } : {};
          const s = usedElsewhere();
          const item = { id: "x1", batch: "b1", name: "T", library, raw: grid("ancien"), reason: "deleted", at: new Date().toISOString() };
          s.system.declutter_plus_trash = { version: 1, items: [item] };
          const templates = Object.assign({ U: tpl("U") }, there === "présent" ? { T: grid("récent") } : {});
          s.system.declutter_plus = { version: 1, templates };
          s.addDashboard("vieux", { views: [view([])], declutter_plus_templates: templates });
          s.addDashboard("troisième", { views: [view([DP("T", named)])] });
          s.dash.get("lovelace").config.views[0].sections[0].cards.push(DP("U", named));
          const c = await client(s);
          const u = await new User(c, ["views", 0, "sections", 0, "cards", s.dash.get("lovelace").config.views[0].sections[0].cards.length - 1]).open();
          await u.manage();
          c.answers.push(answer);
          await u.restore(0);
          const ok = answer ? "ancien" : "récent";
          seen[[where, there, answer].join(", ")] = [(await shows(s, "troisième")).join() === ok, brief(own(s, "lovelace").T), (await shows(s, "autre")).join(), c.confirms.length, s.trash().map((x) => brief(x.raw)).join(), /garde son propre/.test(u.notices.join())];
          c.close();
        }
      }
    }
    verdict("restaurer-a-cote", "Template supprimé d'une bibliothèque, restauré depuis un dashboard qui en a un du même nom et doit le garder : chacun retrouve le sien",
      Object.entries(seen).every(([id, x]) => x.join() === [true, "un+deux", "un+deux", /absent/.test(id) ? 0 : 1, /absent/.test(id) ? "" : /true/.test(id) ? "récent" : "ancien", !/false/.test(id)].join()), seen);
  }],
  ["seul-template", async () => {
    // supprimé puis restauré : le dashboard n'avait plus aucun template
    for (const [id, more] of [["seul", {}], ["avec-un-autre", { X: tpl("x") }]]) {
      const s = new Server({ system: lib({ M: tpl("m") }) })
        .addDashboard("lovelace", dashboard([DP("T", { library: "biblio" })]))
        .addDashboard("biblio", dashboard([DP("T")], Object.assign({ T: grid("un", "deux") }, more)));
      const u = await new User(await client(s)).open();
      await u.manage();
      await u.deleteTemplate("T");
      await u.restore(0);
      const seen = [...(await shows(s, "lovelace")), ...(await shows(s, "biblio"))];
      verdict("seul-template-" + id, "Template d'une bibliothèque 1.x (" + id.replace(/-/g, " ") + ") supprimé puis restauré : toutes ses cartes l'affichent de nouveau", seen.join() === "un+deux,un+deux", { affiche: seen, messages: u.notices });
    }
  }],
  ["bibliotheque-ailleurs", async () => {
    // la carte ouverte nomme la bibliothèque d'un autre dashboard, qui affiche un autre B
    const make = () => new Server({ system: Object.assign(lib({ M: tpl("m"), A_copy: tpl("autre copie") }), { declutter_plus_jardin: { version: 1, templates: { B: tpl("b (jardin)") } } }) })
      .addDashboard("lovelace", dashboard([DP("B", { library: "jardin" }), DP("M"), DP("A")], { A: tpl("a") }))
      .addDashboard("autre", dashboard([DP("A", { library: "lovelace" }), DP("B", { library: "lovelace" }), DP("B")], { B: grid("b", "bis") }));
    const at = (index) => ["views", 0, "sections", 0, "cards", index];
    const s = make();
    const u = await new User(await client(s, { urlPath: "autre" }), at(1)).open();
    await u.edit(0, () => md("b neuf"));
    verdict("bibliotheque-ailleurs-modifier", "B modifié depuis une carte « library: lovelace » : lovelace garde ses templates, et les cartes d'ici affichent la nouvelle version",
      (await shows(s, "lovelace")).join() === "b (jardin),m,a" && (await shows(s, "autre")).join() === "a,b neuf+bis,b neuf+bis" && Object.keys(own(s, "lovelace")).join() === "A", { lovelace: await shows(s, "lovelace"), autre: await shows(s, "autre"), messages: u.notices });
    const s2 = make();
    const u2 = await new User(await client(s2, { urlPath: "autre" }), at(0)).open();
    await u2.manage();
    await u2.unfold("B");
    await u2.click(/^Déplacer vers le stockage système/);
    const said = u2.notices;
    await u2.closeManage();
    await u2.save();
    verdict("bibliotheque-ailleurs-deplacer", "B déplacé depuis une telle carte : il va bien dans le stockage système, pas dans l'autre dashboard",
      !!s2.templates().B && Object.keys(own(s2, "lovelace")).join() === "A" && (await shows(s2, "lovelace")).join() === "b (jardin),m,a" && (await shows(s2, "autre")).join() === "a,b+bis,b+bis", { systeme: Object.keys(s2.templates()), lovelace: await shows(s2, "lovelace"), autre: await shows(s2, "autre"), messages: said });
    // importé dans cette bibliothèque, M y masquerait le M du stockage système
    const s3 = make();
    const c3 = await client(s3, { urlPath: "autre" });
    c3.answers.push(false);
    const u3 = await new User(c3, at(0)).open();
    await u3.manage();
    u3.editor._importText(JSON.stringify({ M: tpl("m importé") }));
    await u3.idle();
    verdict("bibliotheque-ailleurs-importer", "M importé depuis une telle carte, alors que lovelace affiche un autre M : la question est posée, et refuser garde les deux",
      c3.confirms.length === 1 && (await shows(s3, "lovelace")).join() === "b (jardin),m,a" && brief(own(s3, "lovelace").M_import) === "m importé", { questions: c3.confirms, lovelace: own(s3, "lovelace"), messages: u3.notices });
    await u3.duplicateTemplate("A");
    verdict("bibliotheque-ailleurs-dupliquer", "A dupliqué depuis une telle carte : la copie prend un nom libre aussi dans le stockage système", brief(own(s3, "lovelace").A_copy_2) === "a" && !own(s3, "lovelace").A_copy, { lovelace: Object.keys(own(s3, "lovelace")), systeme: Object.keys(s3.templates()) });
  }],
  ["pile", async () => {
    // deux cartes d'une même pile, de bibliothèques différentes, affichent le même template d'ici
    for (const [id, act] of [["modifier", async (u) => u.duplicate(0)], ["renommer", async (u) => { await u.manage(); await u.rename("T", "T9"); await u.closeManage(); }]]) {
      for (const cards of [[DP("T", { library: "x" }), DP("T")], [DP("T"), DP("T", { library: "x" })]]) {
        const s = new Server({ system: Object.assign(lib({ M: tpl("m") }), { declutter_plus_x: { version: 1, templates: { M: tpl("m") } } }) })
          .addDashboard("lovelace", dashboard([{ type: "vertical-stack", cards }], { T: grid("un", "deux") }));
        const u = await new User(await client(s)).open();
        await u.tab(0);
        await act(u);
        await u.dialog.change(Object.assign({}, u.dialog._cardConfig, { title: "x" }));
        await u.save();
        await s.idle(60);
        const page = await client(s, { userId: "lecteur", admin: false });
        const seen = [];
        for (const card of cardsOf(s, "lovelace")[0].cards) seen.push(page.text(await page.place(card)) || "affichée");
        verdict("pile-" + id + "-" + (cards[0].library || "principale"), "Pile de deux cartes de bibliothèques différentes, template 1.x " + (id === "modifier" ? "modifié" : "renommé") + " depuis la première : les deux l'affichent encore", seen.join() === "affichée,affichée", { affiche: seen, cartes: cardsOf(s, "lovelace")[0].cards });
      }
    }
  }],
  ["renommer-bibliotheque", async () => {
    // toutes les cartes de lovelace affichent son T, même celle qui nomme la bibliothèque x
    const s = new Server({ system: Object.assign(lib({ M: tpl("m") }), { declutter_plus_x: { version: 1, templates: { T: tpl("x") } } }) })
      .addDashboard("lovelace", dashboard([DP("T"), DP("T", { library: "x" })], { T: tpl("t") }))
      .addDashboard("autre", dashboard([DP("T", { library: "x" }), DP("T", { library: "lovelace" })]));
    const u = await new User(await client(s)).open();
    await u.manage();
    await u.rename("T", "T9");
    const seen = [...(await shows(s, "lovelace")), ...(await shows(s, "autre"))];
    verdict("renommer-bibliotheque", "Template 1.x utilisé aussi ailleurs renommé : toutes les cartes qui l'affichaient suivent, celles qui en affichent un autre non", seen.join() === "t,t,x,t", { affiche: seen, cartes: ["lovelace", "autre"].map((x) => cardsOf(s, x)), messages: u.notices });
  }],
  ["contenu-dans-un-partage", async () => {
    // B, partagé, contient T : sur ce dashboard il montre le sien, qui n'est pas celui du stockage système
    const start = (shared, isShown) => new Server({ system: lib({ T: shared, B: grid("b", DP("T")) }) })
      .addDashboard("lovelace", dashboard([DP("T")].concat(isShown ? [DP("B")] : []), { T: tpl("ici") }))
      .addDashboard("autre", dashboard([DP("B")]));
    const rename = async (s, answer) => {
      const c = await client(s);
      const u = await new User(c).open();
      c.answers.push(answer);
      await u.renameTemplate("T", "N");
      await u.save();
      return [(await shows(s, "lovelace")).join(), (await shows(s, "autre")).join(), c.confirms.length, /aussi contenu dans : B\. Sur ce dashboard, un autre template/.test(c.confirms[0])];
    };
    const seen = {
      accepté: await rename(start(tpl("système"), true), true),
      refusé: await rename(start(tpl("système"), true), false),
      "même contenu": await rename(start(Object.assign(tpl("ici"), { description: "x" }), true), true),
      "pas affiché": await rename(start(tpl("système"), false), true)
    };
    const want = {
      accepté: ["ici,b+système", "b+système", 1, true], refusé: ["ici,b+ici", "b+système", 1, true],
      "même contenu": ["ici,b+ici", "b+ici", 1, false], "pas affiché": ["ici", "b+système", 1, false]
    };
    verdict("contenu-dans-un-partage", "Template 1.x contenu dans un template partagé, renommé : la question annonce que celui-ci en montrera un autre, et rien d'autre ne change",
      JSON.stringify(seen) === JSON.stringify(want), seen);
  }],
  ["autre-onglet", async () => {
    // stockage 1.x : un autre onglet y ajoute un template pendant l'écriture (corbeille déjà écrite)
    const make = () => new Server().addDashboard("lovelace", dashboard([DP("T")])).addDashboard("declutter-plus", { views: [], [OWN]: { T: grid("un", "deux") } }, { show_in_sidebar: false });
    const elsewhere = (s, change) => {
      const config = clone(s.dash.get("declutter-plus").config);
      change(config[OWN]);
      s.dash.get("declutter-plus").config = config;
    };
    const s = make();
    const u = await new User(await client(s)).open();
    const handle = s._handle;
    s._handle = async (msg, user) => {
      const result = await handle.call(s, msg, user);
      if (msg.type === "frontend/set_system_data" && msg.key === "declutter_plus_trash") {
        s._handle = handle;
        elsewhere(s, (t) => { t.NEUF = tpl("ailleurs"); t.T.card.cards.push(md("trois")); });
      }
      return result;
    };
    await u.edit(0, () => md("un bis"));
    const stored = own(s, "declutter-plus");
    verdict("autre-onglet", "Stockage 1.x changé par un autre onglet pendant l'enregistrement : les deux modifications restent", brief(stored.T) === "un bis+deux+trois" && brief(stored.NEUF) === "ailleurs", { stockage: Object.fromEntries(Object.entries(stored).map(([k, v]) => [k, brief(v)])), messages: u.notices });

    // réponse perdue, et le même template changé ailleurs pendant la coupure : on ne peut pas savoir
    const s2 = make();
    const u2 = await new User(await client(s2)).open();
    const handle2 = s2._handle;
    s2._handle = async (msg, user) => {
      const result = await handle2.call(s2, msg, user);
      if (msg.type !== "lovelace/config/save") return result;
      s2._handle = handle2;
      elsewhere(s2, (t) => { t.T.card.cards.push(md("trois")); });
      throw LOST;
    };
    await u2.duplicate(0);
    const T = brief(own(s2, "declutter-plus").T);
    verdict("autre-onglet-reponse-perdue", "Réponse perdue, puis template changé ailleurs : rien n'est refait en double, et le message invite à vérifier", T === "un+un+deux+trois" && u2.notices.some((x) => /Vérifiez avant de recommencer/.test(x)), { template: T, messages: u2.notices });
  }],
  ["deplacer-stockage", async () => {
    const make = (hidden) => new Server().addDashboard("lovelace", dashboard([DP("T", hidden ? {} : { library: "mon-dash" })]))
      .addDashboard(hidden ? "declutter-plus" : "mon-dash", hidden ? { views: [], [OWN]: { T: tpl("t") } } : dashboard([DP("T")], { T: tpl("t") }), { show_in_sidebar: !hidden });
    const go = /^Déplacer vers le nouveau stockage/;
    // dernière réponse perdue : l'ancien stockage a bien été retiré
    for (const [id, hidden, rule, text] of [["cache", true, { type: "lovelace/dashboards/delete" }, /supprimé/], ["ordinaire", false, { type: "lovelace/config/save", url_path: "mon-dash" }, /ses vues sont conservées/]]) {
      const s = make(hidden);
      const u = await new User(await client(s)).open();
      await u.manage();
      s.lose(rule);
      await u.click(go);
      verdict("deplacer-stockage-" + id, "Stockage 1.x (" + (hidden ? "dashboard caché" : "dashboard ordinaire") + ") déplacé, dernière réponse perdue : le message dit ce qui a été fait", u.notices.some((x) => text.test(x)) && !failed(u.notices).length && (await shows(s, "lovelace")).join() === "t", { messages: u.notices });
    }
    // changé ailleurs entre la copie et la suppression de l'ancien stockage
    for (const hidden of [true, false]) {
      const path = hidden ? "declutter-plus" : "mon-dash";
      const s = make(hidden);
      const u = await new User(await client(s)).open();
      await u.manage();
      const handle = s._handle;
      s._handle = async (msg, user) => {
        const result = await handle.call(s, msg, user);
        if (msg.type === "frontend/set_system_data" && /^declutter_plus(_mon-dash)?$/.test(msg.key)) {
          s._handle = handle;
          const config = clone(s.dash.get(path).config);
          config[OWN].NEUF = tpl("ailleurs");
          s.dash.get(path).config = config;
        }
        return result;
      };
      await u.click(go);
      verdict("deplacer-stockage-change-ailleurs-" + (hidden ? "cache" : "ordinaire"), "Même stockage changé ailleurs pendant le déplacement : rien n'en est retiré, et c'est dit", s.dash.has(path) && !!own(s, path).NEUF && u.notices.some((x) => /Rien n'a été retiré/.test(x)), { messages: u.notices, reste: s.dash.has(path) && Object.keys(own(s, path)) });
      if (!s.dash.has(path)) continue;
      const later = await new User(await client(s)).open();
      await later.manage();
      await later.click(/^Terminer le déplacement/);
      verdict("deplacer-stockage-terminer-" + (hidden ? "cache" : "ordinaire"), "On peut le terminer ensuite : le template ajouté ailleurs est dans la corbeille", s.trash().some((x) => x.name === "NEUF") && (await shows(s, "lovelace")).join() === "t", { corbeille: s.trash().map((x) => x.name), messages: later.notices });
    }
    // déplacé pendant l'ajout d'une carte à ce dashboard : HA l'enregistre ensuite tel qu'il était à
    // l'ouverture du sélecteur
    const s = make(false);
    const u = await new User(await client(s, { urlPath: "mon-dash" })).newCard(DP("T", { library: "mon-dash" }));
    await u.manage();
    await u.click(go);
    await u.closeManage();
    await u.save();
    await s.idle(60);
    verdict("deplacer-stockage-ajout", "Stockage déplacé pendant l'ajout d'une carte : les templates ne reviennent pas dans le dashboard, ses cartes s'affichent", !Object.keys(own(s, "mon-dash")).length && (await shows(s, "mon-dash")).join() === "t,t", { dashboard: s.dash.get("mon-dash").config, affiche: await shows(s, "mon-dash") });
  }],
  ["comptes", async () => {
    // T, propre à ce dashboard, puis dans le stockage système : la carte de « autre » l'affiche alors
    const make = () => new Server().addDashboard("lovelace", dashboard([DP("T")], { T: grid("un", "deux", "trois", "quatre") })).addDashboard("autre", dashboard([DP("T")]));
    const asked = (u) => (u.c.confirms.join().match(/utilisé par (\d+) carte\(s\) sur (\d+) dashboard/) || []).slice(1).join(" sur ");
    const s = make();
    const u = await new User(await client(s)).open();
    await u.remove(3);
    const before = asked(u);
    u.c.confirms.length = 0;
    await u.remove(2);
    verdict("compte-question", "Template déplacé vers le stockage système par une modification : la question suivante compte aussi les cartes de l'autre dashboard", before === "1 sur 1" && asked(u) === "2 sur 2", { avant: before, apres: asked(u) });
    // carte enregistrée par Home Assistant entre deux boîtes d'édition
    u.c.confirms.length = 0;
    await u.save();
    await u.c.closed();
    const added = await new User(u.c).newCard(DP("T"));
    await added.save();
    await added.c.closed();
    await added.open();
    await added.remove(1);
    verdict("compte-carte-ajoutee", "Carte ajoutée au dashboard juste avant : la question la compte", asked(added) === "3 sur 2", { question: asked(added) });

    const count = (x) => (x.row("T").textContent.match(/utilisé par (\d+) carte/) || [])[1];
    const s2 = make();
    const u2 = await new User(await client(s2)).open();
    await u2.manage();
    const own1 = count(u2);
    await u2.unfold("T");
    await u2.click(/^Déplacer vers le stockage système/);
    await s2.idle(60);
    verdict("compte-gestion", "Même chose dans la liste des templates après « Déplacer vers le stockage système »", own1 === "1" && count(u2) === "2", { avant: own1, apres: count(u2) });

    // les cartes de ce dashboard affichent son template, quelle que soit la bibliothèque qu'elles nomment
    const own2 = [DP("T"), DP("T", { library: "foo" }), DP("T", { library: "lovelace" }), DP("T", { library: "foo" }), DP("X", { library: "foo" })];
    const s3 = new Server({ system: Object.assign(lib({}), { declutter_plus_foo: { version: 1, templates: { T: grid("foo") } } }) })
      .addDashboard("lovelace", dashboard(own2, { T: grid("un") }))
      .addDashboard("autre", dashboard([DP("T", { library: "foo" }), DP("T", { library: "lovelace" })]));
    const u3 = await new User(await client(s3)).open();
    await u3.manage();
    const listed = count(u3);
    await u3.rename("T", "T2");
    const [question] = u3.c.confirms;
    const told = u3.notices.join();
    verdict("compte-autre-bibliotheque", "Template d'un dashboard dont des cartes nomment une autre bibliothèque : elles sont comptées, comme elles sont renommées",
      listed === "5" && /par 5 carte\(s\) sur 2 /.test(question) && /5 carte\(s\) mise\(s\) à jour sur 2 /.test(told) && (await shows(s3, "autre")).join() === "foo,un", { liste: listed, question, message: told, autre: await shows(s3, "autre") });
  }],
  ["relu-a-la-reconnexion", async () => {
    // la page relit son dashboard à la reconnexion : une réponse partie avant notre enregistrement
    // ramène l'ancienne config, que HA enregistrerait ensuite avec la carte
    const make = (stored, mine) => {
      const s = new Server({ latency: (m) => (m.type === "lovelace/config/save" ? 40 : 5), system: stored ? lib(stored) : {} }).addDashboard("lovelace", dashboard([DP("T"), DP("T")], mine));
      const handle = s._handle;
      s._handle = (msg, user) => {
        if (msg.type === "lovelace/config/save") {
          s._handle = handle;
          s.pages.forEach((refresh) => refresh());
        }
        return handle.call(s, msg, user);
      };
      return s;
    };
    const change = async (s, u) => {
      await u.dialog.change(Object.assign(u.config, { variables: { n: "2" } }));
      await u.save();
      await s.idle(80);
    };
    const s = make(null, { T: tpl("un") });
    const u = await new User(await client(s)).open();
    await u.edit(0, () => md("un bis"));
    await change(s, u);
    verdict("relu-a-la-reconnexion", "Template 1.x modifié au moment où la page relit son dashboard : l'ancienne version ne revient pas", (await shows(s, "lovelace")).join() === "un bis,un bis" && !own(s, "lovelace").T, { affiche: await shows(s, "lovelace"), dashboard: own(s, "lovelace") });
    for (const [id, save] of [["annuler", false], ["enregistrer", true]]) {
      const s2 = make({ T: tpl("un") });
      const u2 = await new User(await client(s2)).open();
      await u2.manage();
      await u2.rename("T", "T2");
      await u2.closeManage();
      if (save) await change(s2, u2);
      else {
        await u2.cancel();
        // une autre carte du dashboard est modifiée ensuite, d'après ce que la page a en mémoire
        const page = u2.c.root.lovelace;
        await page.saveConfig(clone(page.config));
      }
      verdict("relu-a-la-reconnexion-renommage-" + id, "Même chose pour un template renommé (" + (save ? "Enregistrer" : "Annuler, puis autre modification du dashboard") + ") : les cartes suivent", (await shows(s2, "lovelace")).join() === "un,un" && cardsOf(s2, "lovelace").every((x) => x.template === "T2"), { cartes: cardsOf(s2, "lovelace") });
    }
  }]
]);
