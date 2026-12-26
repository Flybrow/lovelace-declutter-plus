"use strict";
// Soupçons nés de la relecture : à vérifier avant de corriger
const { idle, until, Server, User, client, clone, wait, verdict, run, md, tpl, view, DP, lib, shows, mix, play, all, wrong } = require("../simulated");
run("Soupcons", [
  ["defaut-perdu", async () => {
    const c = await client(new Server({ system: lib({}) }).addDashboard("lovelace", { views: [view([])] }));
    const dp = c.dp;
    const T = { default: { e: "light.a" }, card: { type: "entities", title: "Lampe [[e]]", entities: ["[[e]]", "light.b"] } };
    const ed = dp.draftFromTemplate("T", { raw: clone(T), scope: "shared" }, {});
    const card = clone(dp.draftCards(ed)[0]);
    card.entities.splice(0, 1);
    dp.replaceDraftCard(ed, 0, card);
    const raw = clone(dp.draftToRaw(ed));
    const shown = clone(dp.renderTemplate(dp.normalizeTemplate(raw), {}).config);
    verdict("defaut-perdu", "Variable aussi citee dans un texte : retirer la ligne liee ne fait pas perdre sa valeur par defaut", shown.title === "Lampe light.a", { affiche: shown.title, defaut: raw.default || null });
  }],
  ["message-3", async () => {
    const s = new Server({ system: lib({ T: tpl("x") }) }).addDashboard("lovelace", { views: [view([DP("T")])] });
    const c = await client(s, { real: true });
    const ed = await c.editor({ template: "T" });
    c.link.cut(1500);
    ed._previewAction("duplicate", { index: 0 });
    await wait(700);
    const during = { message: ed._message && ed._message.text, inactif: ed.hasAttribute("inert"), cartes: (s.templates().T.card.cards || [1]).length };
    await until(() => ed._message, 6000);
    await idle();
    const count = (s.templates().T.card.cards || [1]).length;
    verdict("message-3", "Modification demandée pendant une coupure : faite une fois, au retour de la connexion", !during.message && during.inactif && during.cartes === 1 && count === 2 && ed._message.type === "ok", { pendant: during, cartes: count, message: ed._message });
  }],
  ["renommage-decluttering", async () => {
    const s = new Server({ system: lib({ T: tpl("x") }) }).addDashboard("lovelace", { views: [view([DP("T")])], decluttering_templates: { D: { card: DP("T") } } });
    const c = await client(s);
    const list = [{ url_path: "lovelace", title: "x" }];
    const before = JSON.stringify(s.dash.get("lovelace").config.decluttering_templates);
    const r = await c.dp.renameCardsEverywhere(c.hass, list, { path: "declutter-plus", scope: "shared", from: "T", to: "U" });
    await idle();
    const after = JSON.stringify(s.dash.get("lovelace").config.decluttering_templates);
    verdict("renommage-decluttering", "Renommer ne modifie jamais decluttering_templates", before === after, { avant: before, apres: after, resultat: r });
  }],
  ["ecraser-sans-trace", async () => {
    const s = new Server({ system: lib({ A: tpl("a"), B: tpl("b1") }) }).addDashboard("lovelace", { views: [view([DP("A")])] });
    const c = await client(s);
    const ed = await c.editor({ template: "A" });
    await c.dp.saveShared(c.hass, "declutter-plus", (l) => { l.B = tpl("b2"); });
    await idle();
    ed._go("manage"); ed._manageOpen = "A"; ed._renderManagePopup(); await idle();
    ed._manageEdit.ed.name = "B";
    ed._saveManageEdit();
    await idle();
    const kept = s.trash().map((i) => i.raw.card.content);
    verdict("ecraser-sans-trace", "Renommer A en B, deja pris, avec accord : la version de B remplacee est dans la corbeille", kept.includes("b2"), { B: s.templates().B.card.content, corbeille: kept, question: c.confirms[0] });
  }],
  ["editeur-library", async () => {
    const s = new Server({ system: Object.assign(lib({ T: tpl("x") }), { declutter_plus_autre: { version: 1, templates: { V: tpl("y") } } }) }).addDashboard("lovelace", { views: [] });
    const c = await client(s);
    const ed = await c.editor({ template: "T" });
    ed.setConfig({ type: "custom:declutter-plus-card", template: "V", library: "autre" });
    await idle();
    const known = !!ed._current();
    const listens = c.dp.libraryEntry("autre").listeners.has(ed._onLibrary);
    ed.remove();
    verdict("editeur-library", "Changer `library` pendant que l'editeur est ouvert : il lit et suit la nouvelle bibliotheque, sans rien laisser derriere lui", known && listens && !c.dp.libraryEntry("declutter-plus").listeners.has(ed._onLibrary), { template_trouve: known, suit: listens, ecouteur_oublie: c.dp.libraryEntry("declutter-plus").listeners.has(ed._onLibrary) });
  }],
  ["variable-grid-options", async () => {
    const s = new Server({ system: lib({ T: { grid_options: { columns: "[[largeur]]" }, card: { type: "tile", entity: "light.a" } } }) }).addDashboard("lovelace", { views: [] });
    const c = await client(s);
    const ed = await c.editor({ template: "T", variables: { largeur: 6 } });
    const names = ed._variableSchema(c.dp.normalizeTemplate(s.templates().T)).map((x) => x.name);
    ed._select("T");
    verdict("variable-grid-options", "Variable utilisee seulement dans la taille du template : reglable sur la carte, et gardee si on rechoisit le template", names.includes("largeur") && ed._config.variables && ed._config.variables.largeur === 6, { proposees: names, apres_choix: ed._config.variables || null });
  }],
  ["citee-par-une-carte", async () => {
    // la valeur que donne une carte cite une variable dont le template ne se sert plus
    const T = { default: { titre: "x", temp: "20" }, card: { type: "custom:declutter-plus-grid", cards: [md("[[titre]]"), Object.assign(md("Il fait"), { title: "[[temp]]" })] } };
    const acts = { "carte retirée": (u) => u.remove(1), "réglage effacé": (u) => u.edit(1, () => md("Il fait beau")) };
    const titles = { "la carte ouverte": ["Salon [[temp]]", "x"], "une autre carte": ["x", "Salon [[temp]]"], "aucune": ["x", "x"] };
    const seen = await play(mix(Object.keys(acts), Object.keys(titles)), async (act, who) => {
      const s = new Server({ system: lib({ T }) }).addDashboard("lovelace", { views: [view(titles[who].map((titre) => DP("T", { variables: { titre } })))] });
      const u = await new User(await client(s)).open();
      await acts[act](u);
      await wait(1300); // message donné un peu après celui de Home Assistant
      return [(await shows(s, "lovelace")).join().includes("Salon 20"), "temp" in s.templates().T.default, [...u.c.confirms, ...u.notices].some((x) => /etirée\(s\).*temp/.test(x))];
    });
    const want = (id) => (/aucune/.test(id) ? [false, false, true] : [true, true, false]);
    verdict("citee-par-une-carte", "Variable dont le template ne se sert plus, mais que cite encore la valeur d'une carte : elle garde son défaut, et rien n'annonce son retrait", all(seen, want), wrong(seen, want));
  }],
  ["citee-puis-autre-template", async () => {
    const T = { default: { titre: "x" }, card: md("[[titre]]") };
    const s = new Server({ system: lib({ T, V: clone(T) }) }).addDashboard("lovelace", { views: [view([DP("T", { variables: { titre: "Salon [[temp]]", temp: "25", vieille: "1" } })])] });
    const u = await new User(await client(s)).open();
    u.editor._select("V");
    await u.save();
    verdict("citee-puis-autre-template", "Carte dont une valeur en cite une autre, puis « Changer de template » : elle affiche toujours cette valeur", (await shows(s, "lovelace")).join() === "Salon 25" && !("vieille" in s.cards("lovelace")[0].variables), s.cards("lovelace"));
  }],
  ["valeur-propre", async () => {
    const T = { default: { e: "light.a" }, card: { type: "tile", entity: "[[e]]" } };
    const s = new Server({ system: lib({ T }) }).addDashboard("lovelace", { views: [view([DP("T", { variables: { e: "light.b" } })])] });
    const c = await client(s);
    const dlg = await c.openCard(["views", 0, "sections", 0, "cards", 0]);
    await until(() => dlg.editor._current(), 1500);
    dlg.editor._previewAction("edit", { index: 0 });
    await c.shown("tile");
    const shown = dlg._cardConfig.entity;
    dlg.change({ type: "tile", entity: "light.nouvelle" });
    await dlg.save();
    await c.shown("custom:declutter-plus-card", 2500);
    await wait(1500);
    verdict("valeur-propre", "Carte avec sa propre valeur : changer le reglage change le defaut, et c'est dit", c.toasts.length > 0, { valeur_dans_l_editeur: shown, defaut: s.templates().T.default, carte: dlg._cardConfig.variables, messages: c.toasts });
  }]
]);
