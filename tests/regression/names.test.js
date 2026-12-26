"use strict";
// Noms de templates, de variables et de bibliothèques : accents, espaces, noms réservés
const { Server, client, User, run, verdict, DP, md, tpl, view, lib, look } = require("../simulated");

const dash = (cards, extra) => Object.assign({ views: [view(cards)] }, extra);
const names = (o) => Object.keys(o || {});
// fichier produit par « Tout exporter »
async function exported(u) {
  const { w } = u.c;
  let blob = null;
  w.URL.createObjectURL = (x) => { blob = x; return "blob:x"; };
  w.URL.revokeObjectURL = () => {};
  w.HTMLAnchorElement.prototype.click = () => {};
  await u.click(/^Tout exporter/);
  return new Promise((resolve) => {
    const reader = new w.FileReader();
    reader.onload = () => resolve(reader.result);
    reader.readAsText(blob);
  });
}

run("Noms", [
  ["decluttering", async () => {
    // decluttering-card accepte n'importe quel nom ; la copie proposée par le plugin le garde
    const old = { "Lampe salon": tpl("lampe"), "tuile.météo": tpl("météo"), simple: tpl("simple") };
    const s = new Server().addDashboard("lovelace", dash([DP("Lampe salon")], { decluttering_templates: old }));
    const u = await new User(await client(s)).open();
    await u.offer();
    await u.click(/^Copier/);
    const copied = names(s.templates());
    await u.manage();
    const file = await exported(u);
    await u.rename("Lampe salon", "Lampe salon", "ma description");
    verdict("nom-espace-decrire", "Template copié nommé « Lampe salon » : sa description se change", copied.length === 3 && s.templates()["Lampe salon"].description === "ma description", { messages: u.notices });
    const s2 = new Server({ system: lib({ autre: tpl("x") }) }).addDashboard("lovelace", dash([DP("autre")]));
    const u2 = await new User(await client(s2)).open();
    await u2.manage();
    u2.editor._importText(file);
    await u2.idle();
    verdict("nom-espace-importer", "« Tout exporter » puis « Importer un fichier » : tous les templates reviennent", names(s2.templates()).length === 4, { importés: names(s2.templates()), messages: u2.notices });
    // les noms dérivés gardent le nom d'origine ; un nouveau nom, lui, doit être simple
    await u2.duplicateTemplate("tuile.météo");
    u2.c.answers = [false];
    u2.editor._importText(JSON.stringify({ templates: { "Lampe salon": tpl("autre lampe") } }));
    await u2.idle();
    const derived = names(s2.templates()).filter((x) => /_copy|_import/.test(x));
    verdict("nom-derive", "Dupliquer ou importer en double garde les accents, les points et les espaces du nom", derived.sort().join() === "Lampe salon_import,tuile.météo_copy", derived);
    await u2.rename("simple", "avec espace");
    verdict("nom-choisi", "Un nouveau nom avec une espace est refusé, avec la règle", !!s2.templates().simple && !s2.templates()["avec espace"] && u2.notices.some((x) => /ne peut contenir que lettres/.test(x)), { messages: u2.notices, templates: names(s2.templates()) });
  }],
  ["variables-accentuees", async () => {
    // decluttering-card remplace toute variable, quel que soit son nom
    const T = (name) => ({ default: [{ [name]: "Salon" }], card: md("[[" + name + "]]") });
    const s = new Server().addDashboard("lovelace", dash([DP("a")], { decluttering_templates: { a: T("pièce"), b: T("nom long"), c: T("a.b"), d: T("nom_1-x") } }));
    const c = await client(s);
    const shown = {};
    for (const name of ["a", "b", "c", "d"]) shown[name] = look((await c.place(DP(name)))._element).map((x) => x.config && x.config.content).join();
    verdict("variables-simples", "Variable nommée avec lettres, chiffres, _ et - : remplacée", shown.d === "Salon", shown);
    verdict("variables-accentuees", "Variables decluttering-card nommées avec un accent, une espace ou un point : remplacées aussi", shown.a === "Salon" && shown.b === "Salon" && shown.c === "Salon", shown);
    // les crochets de JavaScript (button-card) ne sont pas des variables
    const js = "[[[ return states['light.a'].state; ]]]";
    const s2 = new Server({ system: lib({ B: { default: { "nom long": "Salon" }, card: md("[[nom long]] [[pièce]] " + js + " [[x[0]]]") } }) }).addDashboard("lovelace", dash([DP("B")]));
    const u = await new User(await client(s2)).open();
    const labels = [...u.panel.querySelectorAll("label.lbl")].map((x) => x.textContent).filter((x) => x !== "Template");
    await u.setValue("pièce", "cuisine");
    const text = () => u.preview.querySelector("fake-card").config.content;
    verdict("variables-javascript", "Le JavaScript de button-card reste tel quel et n'est pas proposé comme variable", labels.sort().join() === "nom long,pièce" && text() === "Salon cuisine " + js + " [[x[0]]]", { proposées: labels, texte: text() });
    await u.edit(0, (x) => Object.assign(x, { content: x.content.replace("[[pièce]]", "[[pièce]] !") }));
    verdict("variables-javascript-modifier", "... et n'est pas abîmé par une modification", s2.templates().B.card.content === "[[nom long]] [[pièce]] ! " + js + " [[x[0]]]" && s2.templates().B.default["nom long"] === "Salon", s2.templates().B);
  }],
  ["reserves", async () => {
    const item = { id: "a", batch: "a", name: "x", library: "declutter-plus", raw: tpl("x"), reason: "deleted", at: new Date().toISOString() };
    const s = new Server({ system: Object.assign(lib({ T: tpl("t") }), { declutter_plus_trash: { version: 1, items: [item] } }) }).addDashboard("lovelace", dash([DP("", { library: "trash" })]));
    const u = await new User(await client(s)).open();
    await u.click(/^Créer un template/);
    u.type(u.panel.querySelector("input.text"), "neuf");
    await u.save();
    verdict("library-reservee", "« library: trash » n'efface pas la corbeille", s.trash().length === 1, { corbeille: s.trash().length, données: names(s.system.declutter_plus_trash) });
    const s2 = new Server({ system: lib({ T: tpl("précieux"), U: tpl("u") }) }).addDashboard("lovelace", dash([DP("T")]));
    const u2 = await new User(await client(s2)).open();
    await u2.manage();
    await u2.rename("T", "__proto__");
    verdict("nom-proto", "Renommer un template en « __proto__ » ne le perd pas", names(s2.templates()).length === 2, { templates: names(s2.templates()), messages: u2.notices });
    const out = {};
    for (const name of ["constructor", "toString", "123"]) {
      const s3 = new Server({ system: lib({ T: tpl("t") }) }).addDashboard("lovelace", dash([DP("T")]));
      const u3 = await new User(await client(s3)).open();
      await u3.manage();
      await u3.rename("T", name);
      out[name] = names(s3.templates()).join() + " " + s3.dash.get("lovelace").config.views[0].sections[0].cards[0].template;
    }
    verdict("noms-javascript", "Noms « constructor », « toString », « 123 » : renommés comme les autres", names(out).every((x) => out[x] === x + " " + x), out);
  }]
]);
