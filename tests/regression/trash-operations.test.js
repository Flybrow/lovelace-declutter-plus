"use strict";
// Donnees : cas ajoutes apres les corrections (corbeille par operation, taille, 1.x local, lignes de liste)
const { until, idle, Server, client, clone, verdict, run, md, tpl, view, DP_TYPE, DP, CARD0 } = require("../simulated");
const LIB = "declutter-plus";
const old = (min) => new Date(Date.now() - (min || 11) * 60000).toISOString();
const content = (raw) => (raw.card.cards ? raw.card.cards.map((x) => x.content) : raw.card.content);
const base = (templates, extra) => new Server({ system: Object.assign({ declutter_plus: { version: 1, templates } }, extra) })
  .addDashboard("lovelace", { views: [view([DP("T")])] }, { title: "Maison" });
const entry = (name, text, extra) => Object.assign({ id: "i" + name + text, name, raw: tpl(text), reason: "deleted", at: old() }, extra);

const TESTS = {
  "corbeille-20": async () => {
    const items = [];
    for (let i = 1; i <= 20; i++) items.push(entry("x" + i, "x" + i));
    const s = base({ T: tpl("v1") }, { declutter_plus_trash: { version: 1, items } });
    const c = await client(s);
    await c.editor({ template: "T" });
    await c.dp.saveShared(c.hass, LIB, (lib) => { delete lib.T; });
    await idle();
    const names = s.trash().map((x) => x.name);
    verdict("corbeille-20", "Corbeille : au plus 20 operations, la plus ancienne sort", names.length === 20 && names[0] === "T" && !names.includes("x20") && names.includes("x19"), { nombre: names.length, premier: names[0], dernier: names[names.length - 1] });
  },
  "corbeille-taille": async () => {
    const big = "x".repeat(400000);
    const s = base({ T: tpl("v1" + big) }, { declutter_plus_trash: { version: 1, items: [entry("a", big), entry("b", big), entry("c", "petit")] } });
    const c = await client(s);
    await c.editor({ template: "T" });
    await c.dp.saveShared(c.hass, LIB, (lib) => { delete lib.T; });
    await idle();
    const size = JSON.stringify(s.system.declutter_plus_trash).length;
    verdict("corbeille-taille", "Corbeille : taille limitee, l'operation en cours toujours gardee", s.trash()[0].name === "T" && size < 1200000, { noms: s.trash().map((x) => x.name), taille: size });
  },
  "apres-restauration": async () => {
    const s = base({ T: tpl("v1") });
    const c = await client(s);
    const ed = await c.editor({ template: "T" });
    await c.dp.saveShared(c.hass, LIB, (lib) => { lib.T = tpl("v2"); });
    await idle();
    ed._restoreFromTrash(s.trash()[0]);
    await until(() => content(s.templates().T) === "v1", 2000);
    await idle();
    await c.dp.saveShared(c.hass, LIB, (lib) => { lib.T = tpl("v3"); });
    await idle();
    const kept = s.trash().map((i) => content(i.raw));
    verdict("apres-restauration", "Restaurer v1 puis modifier aussitot : v2 et v1 restent toutes deux restaurables", kept.includes("v2") && kept.includes("v1"), { corbeille: kept, template: content(s.templates().T) });
  },
  "session-edition": async () => {
    const s = base({ T: tpl("v1") });
    const c = await client(s);
    await c.editor({ template: "T" });
    for (const v of ["v2", "v3", "v4"]) { await c.dp.saveShared(c.hass, LIB, (lib) => { lib.T = tpl(v); }); await idle(30); }
    verdict("session-edition", "Plusieurs modifications a la suite : une seule version gardee, celle du depart (temoin)", s.trash().length === 1 && content(s.trash()[0].raw) === "v1", { corbeille: s.trash().map((i) => content(i.raw)) });
  },
  "libelle-library": async () => {
    const s = base({ T: tpl("v1") }, { declutter_plus_trash: { version: 1, items: [entry("Z", "z", { library: "autre" }), entry("Y", "y", { library: LIB }), entry("X", "x")] } });
    const c = await client(s);
    const ed = await c.editor({ template: "T" });
    ed._go("manage");
    ed._manageTab = "trash";
    ed._renderManagePopup();
    await idle();
    const text = ed._manage.root.textContent;
    verdict("libelle-library", "Corbeille : la bibliotheque d'origine est indiquee quand elle differe", /autre/.test(text), { extrait: (text.match(/.{0,60}autre.{0,40}/) || [""])[0] });
  },
  "local-modifie": async () => {
    const s = new Server({ system: { declutter_plus: { version: 1, templates: {} } } })
      .addDashboard("lovelace", { views: [view([DP("T")])], declutter_plus_templates: { T: { card: { type: "custom:declutter-plus-grid", cards: [md("a"), md("b")] } } } }, { title: "Maison" });
    const c = await client(s);
    const dlg = await c.openCard(CARD0);
    await until(() => dlg.editor._current(), 1500);
    dlg.editor._previewAction("edit", { index: 1 });
    await c.shown("markdown");
    dlg.change(md("b modifiee"));
    await dlg.save();
    await c.shown(DP_TYPE, 2500);
    await idle();
    const dash = s.dash.get("lovelace").config;
    verdict("local-modifie", "Template 1.x du dashboard modifie : deplace vers le systeme, version d'avant dans la corbeille",
      !!s.templates().T && content(s.templates().T).join() === "a,b modifiee" && !(dash.declutter_plus_templates || {}).T && s.trash().some((i) => content(i.raw).join() === "a,b"),
      { systeme: s.templates().T && content(s.templates().T), local: Object.keys(dash.declutter_plus_templates || {}), corbeille: s.trash().map((i) => content(i.raw)) });
  },
  "ligne-interface": async () => {
    const T = { card: { type: "entities", entities: ["light.a", { entity: "[[e]]", name: "Lampe" }, "light.c"] }, default: [{ e: "light.b" }] };
    const s = base({ T });
    const c = await client(s);
    const dlg = await c.openCard(CARD0);
    await until(() => dlg.editor._current(), 1500);
    const step = async (rows) => {
      dlg.editor._previewAction("edit", { index: 0 });
      await c.shown("entities");
      const shown = clone(dlg._cardConfig.entities);
      dlg.change({ type: "entities", entities: rows(shown) });
      await dlg.save();
      await c.shown(DP_TYPE, 2500);
      await until(() => dlg.editor._current(), 1500);
      await idle();
      const card = s.templates().T.card;
      return (card.cards ? card.cards[0] : card).entities;
    };
    const moved = await step((r) => [r[1], r[0], r[2]]); // ligne montee en tete
    const removed = await step((r) => r.slice(1)); // ligne de la variable retiree
    await until(() => c.toasts.length, 2500);
    verdict("ligne-interface", "Lignes d'une liste : la variable suit sa ligne ; si la ligne est retiree, la variable part avec elle et c'est dit",
      moved[0].entity === "[[e]]" && moved[1] === "light.a" && JSON.stringify(removed) === JSON.stringify(["light.a", "light.c"]) && c.toasts.some((x) => /\be\b/.test(x)),
      { deplacee: moved, retiree: removed, message: c.toasts, defauts: s.templates().T.default });
  },
  "ligne-objet": async () => {
    const T = { card: { type: "entities", entities: ["light.a", "[[e]]", "light.c"] }, default: [{ e: "light.b" }] };
    const s = base({ T });
    const c = await client(s);
    const dlg = await c.openCard(CARD0);
    await until(() => dlg.editor._current(), 1500);
    dlg.editor._previewAction("edit", { index: 0 });
    await c.shown("entities");
    dlg.change({ type: "entities", entities: ["light.a", { entity: "light.b", name: "Salon" }, "light.c"] }); // HA passe la ligne en objet
    await dlg.save();
    await c.shown(DP_TYPE, 2500);
    await idle();
    const card = s.templates().T.card;
    const rows = (card.cards ? card.cards[0] : card).entities;
    verdict("ligne-objet", "Donner un nom a une ligne liee a une variable garde le lien (texte devenu objet)", rows[1] && rows[1].entity === "[[e]]" && rows[1].name === "Salon", { lignes: rows });
  },
  "message-coupure": async () => {
    const s = base({ T: tpl("v1") });
    const c = await client(s, { real: true });
    const ed = await c.editor({ template: "T" });
    c.link.when((m) => m.type === "frontend/get_system_data" && m.key === "declutter_plus", 400);
    ed._deleteByName("T");
    await until(() => ed._message, 4000);
    const text = ed._message && ed._message.text;
    verdict("message-coupure", "Vraie coupure pendant une ecriture : message lisible", !!text && !/\[object|undefined/.test(text), { message: text, template_garde: !!s.templates().T });
  }
};
const only = process.argv[2] ? process.argv[2].split(",") : Object.keys(TESTS);
run("Donnees, suite", only.map((id) => [id, TESTS[id]]));
