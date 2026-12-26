"use strict";
const { idle, Server, client, verdict, run, md, tpl, view } = require("../simulated");
const LIB = "declutter-plus";
const old = () => new Date(Date.now() - 11 * 60000).toISOString();
const content = (raw) => (raw.card.cards ? raw.card.cards.map((x) => x.content) : raw.card.content);
const base = (templates, extra) => new Server({ system: Object.assign({ declutter_plus: { version: 1, templates } }, extra) })
  .addDashboard("lovelace", { views: [view([{ type: "custom:declutter-plus-card", template: "T" }])] }, { title: "Maison" });

run("Donnees, corbeille, import", [
  ["restaurer-10min", async () => {
    const s = base({ T: tpl("v1") });
    const c = await client(s);
    const ed = await c.editor({ template: "T" });
    await c.dp.saveShared(c.hass, LIB, (lib) => { lib.T = tpl("v2"); });
    await idle();
    ed._restoreFromTrash(s.trash()[0]);
    await idle();
    verdict("restaurer-10min", "Restaurer : « la version actuelle va dans la corbeille » (modifiee il y a moins de 10 min)",
      s.trash().some((i) => content(i.raw) === "v2"), { template: content(s.templates().T), corbeille: s.trash().map((i) => content(i.raw)), message: c.confirms[0] });
  }],
  ["restaurer-temoin", async () => {
    const s = base({ T: tpl("v2") }, { declutter_plus_trash: { version: 1, items: [{ id: "a", name: "T", raw: tpl("v1"), reason: "modified", at: old() }] } });
    const c = await client(s);
    const ed = await c.editor({ template: "T" });
    ed._restoreFromTrash(s.trash()[0]);
    await idle();
    verdict("restaurer-temoin", "Meme chose apres 10 min (temoin)", s.trash().some((i) => content(i.raw) === "v2"), { corbeille: s.trash().map((i) => content(i.raw)) });
  }],
  ["import-10min", async () => {
    const s = base({ T: tpl("v1") });
    const c = await client(s);
    const ed = await c.editor({ template: "T" });
    await c.dp.saveShared(c.hass, LIB, (lib) => { lib.T = tpl("v2"); });
    await idle();
    ed._importText(JSON.stringify({ templates: { T: tpl("v3") } }));
    await idle();
    verdict("import-10min", "Import « les versions actuelles vont dans la corbeille » (moins de 10 min)",
      s.trash().some((i) => content(i.raw) === "v2"), { template: content(s.templates().T), corbeille: s.trash().map((i) => content(i.raw)) });
  }],
  ["import-25", async () => {
    const templates = {}, incoming = {};
    for (let i = 1; i <= 25; i++) { templates["t" + i] = tpl("avant" + i); incoming["t" + i] = tpl("apres" + i); }
    const items = [1, 2, 3].map((i) => ({ id: "s" + i, name: "supprime" + i, raw: tpl("supprime" + i), reason: "deleted", at: old() }));
    const s = base(templates, { declutter_plus_trash: { version: 1, items } });
    const c = await client(s);
    const ed = await c.editor({ template: "t1" });
    ed._importText(JSON.stringify({ templates: incoming }));
    await idle();
    const kept = s.trash().map((i) => content(i.raw));
    verdict("import-25", "Import qui remplace 25 templates : toutes les versions remplacees sont dans la corbeille",
      kept.filter((x) => /^avant/.test(x)).length === 25,
      { gardees: kept.filter((x) => /^avant/.test(x)).length, perdues: 25 - kept.filter((x) => /^avant/.test(x)).length, anciens_supprimes_restants: kept.filter((x) => /^supprime/.test(x)).length });
  }],
  ["corbeille-lecture", async () => {
    const items = [1, 2, 3, 4, 5].map((i) => ({ id: "s" + i, name: "x" + i, raw: tpl("x" + i), reason: "deleted", at: old() }));
    const s = base({ T: tpl("v1") }, { declutter_plus_trash: { version: 1, items } });
    const c = await client(s);
    await c.editor({ template: "T" });
    s.fail({ type: "frontend/get_system_data", key: "declutter_plus_trash" });
    const failure = await c.dp.saveShared(c.hass, LIB, (lib) => { lib.T = tpl("v2"); }).then(() => null, (e) => e);
    await idle();
    verdict("corbeille-lecture", "Une lecture ratee de la corbeille ne l'efface pas (5 elements avant)", s.trash().length >= 5 && (!failure || content(s.templates().T) === "v1"), { apres: s.trash().map((i) => i.name), refus: failure && failure.message, template: content(s.templates().T) });
  }],
  ["corbeille-ecriture", async () => {
    const s = base({ T: tpl("v1") });
    const c = await client(s);
    const ed = await c.editor({ template: "T" });
    s.fail({ type: "frontend/set_system_data", key: "declutter_plus_trash" });
    ed._deleteByName("T");
    await idle();
    const text = ed._message ? ed._message.text : null;
    verdict("corbeille-ecriture", "Suppression : si la mise en corbeille echoue, l'utilisateur est prevenu",
      s.trash().length > 0 || (text && text !== "Template supprimé."), { template_supprime: !s.templates().T, corbeille: s.trash().length, message: text, console: c.logs.filter((l) => /trash/.test(l[1])).length + " avertissement(s) console" });
  }],
  ["deux-admins", async () => {
    const two = { card: { type: "custom:declutter-plus-grid", cards: [md("carte1"), md("carte2")] } };
    const s = base({ T: two });
    const a = await client(s, { userId: "a", profile: "2026.10" });
    const b = await client(s, { userId: "b" });
    await b.editor({ template: "T" });
    const dlg = await a.openCard(["views", 0, "sections", 0, "cards", 0]);
    dlg.editor._previewAction("edit", { index: 0 });
    await idle();
    // B modifie la carte 2 pendant que A a l'editeur ouvert
    await b.dp.saveShared(b.hass, LIB, (lib) => { lib.T.card.cards[1] = md("carte2 modifiee par B"); });
    await idle();
    dlg.change(md("carte1 modifiee par A"));
    await dlg.save();
    await idle();
    const now = content(s.templates().T);
    verdict("deux-admins", "Deux editions en meme temps (deux onglets ou admins) : aucune modification perdue sans trace",
      now.includes("carte2 modifiee par B") || s.trash().some((i) => JSON.stringify(i.raw).includes("modifiee par B")), { template: now, corbeille: s.trash().map((i) => content(i.raw)) });
  }],
  ["corbeille-library", async () => {
    const s = base({}, { declutter_plus_autre: { version: 1, templates: { T: tpl("de la bibliotheque autre") } } });
    const c = await client(s);
    const ed = await c.editor({ template: "T", library: "autre" });
    ed._deleteByName("T");
    await idle();
    const main = await c.editor({ template: "X" });
    main._restoreFromTrash(s.trash()[0]);
    await idle();
    verdict("corbeille-library", "Avec `library`, un template restaure revient dans sa bibliotheque", !!s.templates("autre").T, { autre: Object.keys(s.templates("autre")), principale: Object.keys(s.templates()) });
  }],
  ["local-et-systeme", async () => {
    const s = new Server({ system: { declutter_plus: { version: 1, templates: { T: tpl("version systeme") } } } })
      .addDashboard("lovelace", { views: [view([{ type: "custom:declutter-plus-card", template: "T" }])], declutter_plus_templates: { T: tpl("version locale affichee") } }, { title: "Maison" });
    const c = await client(s);
    const ed = await c.editor({ template: "T" });
    const shown = content(ed._templates().T.raw);
    ed._deleteByName("T");
    await idle();
    verdict("local-et-systeme", "Meme nom en local (1.x) et en systeme : la version affichee et supprimee est restaurable",
      s.trash().some((i) => content(i.raw) === shown), { affichee: shown, systeme_supprime_aussi: !s.templates().T, corbeille: s.trash().map((i) => content(i.raw)), confirmation: c.confirms[0].split("\n")[2] });
  }],
  ["import-gestion-ouverte", async () => {
    const s = base({ T: tpl("avant import") }, { declutter_plus_trash: { version: 1, items: [] } });
    const c = await client(s);
    const ed = await c.editor({ template: "T" });
    ed._go("manage");
    ed._manageOpen = "T";
    ed._renderManagePopup();
    await idle();
    ed._importText(JSON.stringify({ templates: { T: tpl("apres import") } }));
    await idle();
    const afterImport = content(s.templates().T);
    const inputs = ed._manage.root.querySelectorAll(".tpl-row.open input.text");
    inputs[1].value = "ma description";
    inputs[1].dispatchEvent(new c.w.Event("input"));
    ed._manage.root.querySelector(".tpl-row.open button.action.primary").click();
    await idle();
    verdict("import-gestion-ouverte", "Importer puis changer la description d'un template deplie ne defait pas l'import",
      content(s.templates().T) === "apres import", { juste_apres_import: afterImport, apres_description: content(s.templates().T) });
  }],
  ["exports-relus", async () => {
    const s = base({ T: tpl("v1") });
    const c = await client(s);
    const ed = await c.editor({ template: "T" });
    c.answers = [false];
    ed._importText(JSON.stringify({ format: "declutter-plus", version: 1, templates: { T: tpl("autre"), "pas un template": { texte: "x" }, U: tpl("nouveau") } }));
    await idle();
    verdict("import-renomme", "Import sans remplacement : suffixe _import, original garde, entree invalide signalee (temoin)",
      content(s.templates().T) === "v1" && content(s.templates().T_import) === "autre" && !!s.templates().U && /1 entrée/.test(ed._message.text), { noms: Object.keys(s.templates()), message: ed._message.text });
  }]
]);
