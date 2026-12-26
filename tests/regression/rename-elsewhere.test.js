"use strict";
// Renommer un template : les cartes qui l'utilisent suivent, et elles seules
const { Server, client, User, run, verdict, until, DP, md, tpl, grid, view, lib, look, brief } = require("../simulated");

const dash = (cards, extra) => Object.assign({ views: [view(cards)] }, extra);
const used = (s, url) => s.dash.get(url).config.views[0].sections[0].cards.flatMap((x) => (x.cards ? x.cards : [x])).map((x) => x.template || x.type);
// contenu affiché par la première carte d'un dashboard, page rechargée
const shown = async (s, urlPath) => {
  const c = await client(s, { urlPath });
  const card = await c.place(s.dash.get(urlPath).config.views[0].sections[0].cards[0]);
  return look(card._element).map((x) => (x.config ? x.config.content : x)).join();
};
async function rename(s, options, name, next) {
  const u = await new User(await client(s, options)).open();
  await u.manage();
  await u.rename(name, next);
  return u;
}

run("Renommage", [
  ["homonymes", async () => {
    // « maison » utilise le T du système, « ancien » a son propre T (1.x)
    const make = () => new Server({ system: lib({ T: tpl("système") }) })
      .addDashboard("maison", dash([DP("T")]))
      .addDashboard("ancien", dash([DP("T")], { declutter_plus_templates: { T: tpl("ancien") } }));
    const s = make();
    await rename(s, { urlPath: "maison" }, "T", "T2");
    const old = await shown(s, "ancien");
    verdict("homonyme-local", "Renommer le T du système ne change pas les cartes d'un dashboard qui a son propre T", old === "ancien", { affiche: old });
    const s2 = make();
    await rename(s2, { urlPath: "ancien" }, "T", "T2");
    const home = await shown(s2, "maison");
    verdict("homonyme-systeme", "Renommer un T propre à un dashboard ne change pas les cartes des autres, qui utilisent celui du système", home === "système", { affiche: home });
    const s3 = new Server({ system: lib({ x: tpl("x") }) })
      .addDashboard("maison", dash([DP("T")], { decluttering_templates: { T: tpl("maison") } }))
      .addDashboard("etage", dash([DP("T")], { decluttering_templates: { T: tpl("étage") } }));
    await rename(s3, { urlPath: "maison" }, "T", "T2");
    const floor = await shown(s3, "etage");
    verdict("homonyme-decluttering", "Deux dashboards ont chacun leur template decluttering-card T : renommer l'un laisse l'autre", floor === "étage", { affiche: floor });
    const s4 = new Server({ system: lib({ T: tpl("système") }) })
      .addDashboard("maison", dash([DP("T")]))
      .addDashboard("ancien", dash([DP("T")], { declutter_plus_templates: { T2: tpl("autre") } }));
    const u4 = await rename(s4, { urlPath: "maison" }, "T", "T2");
    const same = await shown(s4, "ancien");
    verdict("nom-pris-ailleurs", "Nouveau nom déjà utilisé par un template propre à un autre dashboard : ses cartes gardent leur contenu", same === "système", { affiche: same });
    verdict("nom-pris-message", "C'est refusé avant toute écriture, avec le nom de ce dashboard", Object.keys(s4.templates()).join() === "T" && !s4.trash().length && !u4.c.confirms.length && u4.notices.some((x) => /ancien/.test(x) && /T2/.test(x)), { messages: u4.notices, templates: Object.keys(s4.templates()) });
    // nombre d'utilisations annoncé pour chacun des deux T
    const count = async (urlPath) => {
      const u = await new User(await client(make(), { urlPath })).open();
      await u.manage();
      return /utilisé par (\d+) carte/.exec(u.row("T").querySelector(".tpl-sub").textContent)[1];
    };
    const counts = [await count("maison"), await count("ancien")];
    verdict("homonymes-comptés", "Deux templates du même nom : chacun annonce ses propres cartes", counts.join() === "1,1", { maison: counts[0], ancien: counts[1] });
  }],
  ["dashboard-de-ce-nom", async () => {
    // dashboard « declutter-plus » de l'utilisateur (ce n'est pas l'ancien stockage) : ses cartes comptent
    const s = new Server({ system: lib({ T: tpl("x") }) }).addDashboard("lovelace", dash([DP("T")])).addDashboard("declutter-plus", dash([DP("T"), md("à moi")]));
    const u = await new User(await client(s)).open();
    await u.manage();
    const text = u.row("T").querySelector(".tpl-sub").textContent;
    await u.rename("T", "T2");
    verdict("dashboard-de-ce-nom", "Cartes d'un dashboard nommé declutter-plus qui n'est pas l'ancien stockage : comptées et renommées", /utilisé par 2 carte/.test(text) && used(s, "declutter-plus")[0] === "T2", { annonce: text, cartes: used(s, "declutter-plus") });
  }],
  ["pile-ouverte", async () => {
    const stack = { type: "vertical-stack", cards: [DP("T"), DP("T"), DP("T")] };
    const s = new Server({ system: lib({ T: tpl("x") }) }).addDashboard("lovelace", dash([stack]));
    const u = await new User(await client(s)).open();
    await u.manage();
    await u.rename("T", "T2");
    await u.closeManage();
    const renamed = used(s, "lovelace").join();
    await u.save();
    await u.c.closed();
    verdict("pile-ouverte", "Renommer depuis une carte d'une pile, puis Enregistrer : toutes les cartes de la pile suivent", used(s, "lovelace").join() === "T2,T2,T2", { après_renommage: renamed, après_enregistrer: used(s, "lovelace") });
  }],
  ["nouvelle-carte", async () => {
    // renommage pendant l'ajout d'une nouvelle carte : Home Assistant enregistre ensuite la
    // config du dashboard qu'il avait à l'ouverture
    const s = new Server({ system: lib({ T: tpl("x") }) }).addDashboard("lovelace", dash([DP("T"), DP("T")]));
    const c = await client(s);
    c.fire(c.view, "show-dialog", { dialogTag: "hui-dialog-create-card", dialogImport: () => Promise.resolve(), dialogParams: { lovelaceConfig: c.root.lovelace.config, saveConfig: c.root.lovelace.saveConfig, path: ["views", 0, "sections", 0, "cards"] } });
    await until(() => c.picker() && c.picker()._params);
    c.picker().pick(DP("T"));
    await c.shown((x) => x.template === "T");
    const u = new User(c);
    await u.idle();
    await u.manage();
    await u.rename("T", "T2");
    await u.closeManage();
    const renamed = used(s, "lovelace").join();
    await u.save();
    await c.closed();
    verdict("nouvelle-carte", "Renommer pendant l'ajout d'une carte, puis Enregistrer : les autres cartes gardent le nouveau nom", used(s, "lovelace").join() === "T2,T2,T2", { après_renommage: renamed, après_enregistrer: used(s, "lovelace") });
  }],
  ["ancien-nom-repris", async () => {
    // pendant l'ajout d'une carte : T devient T2, puis la carte crée un nouveau template T
    const s = new Server({ system: lib({ T: tpl("ancien") }) }).addDashboard("lovelace", dash([DP("T"), DP("T")]));
    const u = await new User(await client(s)).newCard();
    await u.manage();
    await u.rename("T", "T2");
    await u.closeManage();
    await u.create("T");
    await u.add(md("nouveau"));
    await u.save();
    await u.c.closed();
    const cards = used(s, "lovelace");
    verdict("ancien-nom-repris", "Ancien nom repris ensuite par la carte ajoutée : elle le garde, les autres ont le nouveau nom", cards.join() === "T2,T2,T" && brief(s.templates().T) === "nouveau" && brief(s.templates().T2) === "ancien", { cartes: cards, templates: s.templates() });
  }],
  ["reponse-perdue", async () => {
    const s = new Server({ system: lib({ T: tpl("x") }) }).addDashboard("lovelace", dash([DP("T"), DP("T")])).addDashboard("autre", dash([DP("T")]));
    const u = await new User(await client(s)).open();
    await u.manage();
    s.lose({ type: "frontend/set_system_data", key: "declutter_plus" });
    await u.rename("T", "T2");
    const retry = u.find(/^Enregistrer/);
    if (retry) {
      retry.click();
      await u.idle();
      await s.idle();
    }
    verdict("reponse-perdue", "Renommage écrit, réponse perdue : les cartes suivent, au besoin après un nouvel essai", used(s, "lovelace").concat(used(s, "autre")).join() === "T2,T2,T2", { cartes: used(s, "lovelace").concat(used(s, "autre")), templates: Object.keys(s.templates()), bouton_enregistrer: !!retry, messages: u.notices });
  }],
  ["coupure-longue", async () => {
    const s = new Server({ system: lib({ T: tpl("x") }) }).addDashboard("lovelace", dash([DP("T"), DP("T")])).addDashboard("autre", dash([DP("T")]));
    const u = await new User(await client(s)).open();
    await u.manage();
    s.lose({ type: "frontend/set_system_data", key: "declutter_plus", cut: true });
    await u.rename("T", "T2");
    await until(() => u.notices.some((x) => /Connexion coupée pendant le renommage/.test(x)), 3000);
    const told = u.notices.some((x) => /Connexion coupée pendant le renommage/.test(x));
    const cards = () => used(s, "lovelace").concat(used(s, "autre")).join();
    const before = cards();
    s.online();
    await u.idle();
    const save = u.row("T2") && u.find(/^Enregistrer$/, u.row("T2"));
    if (save) {
      save.click();
      await u.idle();
      await s.idle(60);
    }
    verdict("coupure-longue", "Connexion coupée plus longtemps : c'est dit, et Enregistrer finit le renommage", told && before === "T,T,T" && !!save && cards() === "T2,T2,T2" && Object.keys(s.templates()).join() === "T2" && u.c.confirms.length <= 2, { avant: before, après: cards(), bouton: !!save, messages: u.notices, questions: u.c.confirms });
  }],
  ["imbrique-deplace", async () => {
    // template 1.x N contenu dans O : déplacé vers le système depuis l'éditeur de la carte imbriquée
    const s = new Server({ system: lib({ x: tpl("x") }) }).addDashboard("lovelace", dash([DP("O")], { declutter_plus_templates: { N: tpl("n"), O: grid(DP("N"), "fin") } }));
    const u = await new User(await client(s)).open();
    await u.child(() => u.menu(0, "ll-edit-card"), async () => {
      await u.manage();
      await u.unfold("O");
      await u.click(/^Déplacer vers le stockage système/);
      await u.closeManage();
      u.c.confirms.length = 0;
    });
    const own = s.dash.get("lovelace").config.declutter_plus_templates || {};
    verdict("imbrique-deplace", "Template déplacé vers le stockage système depuis l'éditeur d'une carte qu'il contient, puis Enregistrer : pas de question, un seul exemplaire", brief(s.templates().O) === "N+fin" && !own.O && !u.c.confirms.length, { système: s.templates(), dashboard: own, questions: u.c.confirms, messages: u.notices });
  }],
  ["imbrique-ouvert", async () => {
    const make = () => new Server({ system: lib({ N: tpl("n"), O: { card: { type: "custom:declutter-plus-grid", cards: [DP("N"), md("fin")] } } }) }).addDashboard("lovelace", dash([DP("O")]));
    const s = make();
    const u = await new User(await client(s)).open();
    await u.child(() => u.menu(0, "ll-edit-card"), async () => {
      await u.manage();
      await u.rename("N", "N2");
      await u.closeManage();
      u.c.confirms.length = 0;
    });
    verdict("imbrique-ouvert", "Template imbriqué renommé depuis son éditeur, puis Enregistrer : pas de question de conflit", brief(s.templates().O) === "N2+fin" && !u.c.confirms.length, { O: brief(s.templates().O), questions: u.c.confirms });
    const s2 = make();
    const u2 = await new User(await client(s2)).open();
    await u2.child(() => u2.menu(0, "ll-edit-card"), async () => {
      await u2.manage();
      await u2.rename("O", "O2");
      await u2.closeManage();
    }, true);
    verdict("exterieur-ouvert", "Template renommé depuis l'éditeur d'une carte qu'il contient, puis Annuler : la carte rouverte suit", u2.config.template === "O2", { carte: u2.config, messages: u2.notices });
  }],
  ["autre-bibliotheque", async () => {
    // T (bibliothèque principale) est contenu dans des templates de la bibliothèque « jardin »
    const make = () => new Server({ system: Object.assign(lib({ T: tpl("x"), Z: { card: DP("G", { library: "jardin" }) } }), { declutter_plus_jardin: { version: 1, templates: { T: { card: DP("T") }, G: grid(DP("T"), "fin"), H: tpl("h") } } }) })
      .addDashboard("lovelace", dash([DP("T"), DP("H", { library: "jardin" })]))
      .addDashboard("autre", dash([DP("G", { library: "jardin" })]));
    const garden = (s) => s.system.declutter_plus_jardin.templates;
    const content = "case : span 12,x,case : span 12,fin"; // affiché par le dashboard « autre »
    const list = await new User(await client(make())).open();
    await list.manage();
    await list.unfold("T");
    const listed = list.row("T").textContent;
    const s = make();
    const u = await rename(s, {}, "T", "T2");
    const after = await shown(s, "autre");
    verdict("autre-bibliotheque", "Template contenu dans ceux d'une autre bibliothèque : renommé, ils suivent", after === content && brief(garden(s).T) === "T2" && Object.keys(garden(s)).join() === "T,G,H", { affiche: after, jardin: garden(s) });
    verdict("autre-bibliotheque-dite", "Ils sont nommés avec leur bibliothèque, dans la liste et dans la question", /« G » \(bibliothèque jardin\)/.test(listed) && /2 autre\(s\) template\(s\) : T \(bibliothèque jardin\), G \(bibliothèque jardin\)/.test(u.c.confirms[0]), { liste: listed, question: u.c.confirms[0] });
    verdict("autre-bibliotheque-corbeille", "Rien dans la corbeille : leur contenu n'a pas changé", !s.trash().length, { corbeille: s.trash() });
    // l'inverse : template de « jardin » contenu dans un template de la bibliothèque principale
    const s2 = make();
    await rename(s2, { urlPath: "autre" }, "G", "G2");
    verdict("autre-bibliotheque-inverse", "Template d'une autre bibliothèque contenu dans la principale : il suit aussi", JSON.stringify(s2.templates().Z.card) === JSON.stringify(DP("G2", { library: "jardin" })) && (await shown(s2, "autre")) === content, { Z: s2.templates().Z });
    // écriture refusée dans l'autre bibliothèque
    const s3 = make();
    s3.fail({ type: "frontend/set_system_data", key: "declutter_plus_jardin", times: 50 });
    const u3 = await rename(s3, {}, "T", "T2");
    verdict("autre-bibliotheque-refusee", "Autre bibliothèque impossible à mettre à jour : elle est nommée", u3.notices.some((x) => /bibliothèque jardin/.test(x)) && !!s3.templates().T2, { messages: u3.notices });
  }],
  ["import-renomme", async () => {
    // « piece » contient « tuile » ; « tuile » existe déjà ici : l'utilisateur garde les deux
    const s = new Server({ system: lib({ tuile: tpl("d'ici") }) }).addDashboard("lovelace", dash([DP("tuile")]));
    const u = await new User(await client(s)).open();
    await u.manage();
    u.c.answers = [false];
    u.editor._importText(JSON.stringify({ templates: { piece: grid(DP("tuile")), tuile: tpl("du fichier") } }));
    await u.idle();
    const inner = brief(s.templates().piece);
    verdict("import-renomme", "Template importé sous un autre nom : ceux du fichier qui le contiennent suivent", brief(s.templates()[inner]) === "du fichier", { templates: Object.keys(s.templates()), piece_utilise: inner });
  }],
  ["temoin", async () => {
    const s = new Server({ system: lib({ T: tpl("x"), Z: grid(DP("T")) }) }).addDashboard("lovelace", dash([DP("T"), DP("T")])).addDashboard("autre", dash([DP("T")]));
    await rename(s, {}, "T", "T2");
    verdict("temoin", "Renommage ordinaire : toutes les cartes et les templates qui le contiennent suivent", used(s, "lovelace").concat(used(s, "autre")).join() === "T2,T2,T2" && brief(s.templates().Z) === "T2", { cartes: used(s, "lovelace"), Z: s.templates().Z });
  }]
]);
