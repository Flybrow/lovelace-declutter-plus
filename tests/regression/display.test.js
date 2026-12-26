"use strict";
const { idle, Server, client, User, look, wait, verdict, run, tpl, view, DP, lib, PLUGIN } = require("../simulated");
const all = (root, out) => {
  out = out || [];
  root.querySelectorAll("*").forEach((el) => {
    out.push(el);
    if (el.shadowRoot) all(el.shadowRoot, out);
  });
  return out;
};

run("Chargement, securite, affichage", [
  ["sans-template", async () => {
    const c = await client(new Server({ system: lib({ T: tpl("x") }) }).addDashboard("lovelace", { views: [view([DP("")])] }));
    const card = await c.place(DP(""));
    const u = await new User(c).open();
    const shown = [look(card._element), look(u.dialog.preview._element)];
    verdict("sans-template", "Carte sans template choisi : rien ne s'affiche, ni erreur ni bouton", !shown.flat().length && !u.preview.querySelector("button"), { dashboard: shown[0], apercu: shown[1] });
  }],
  ["coupure-chargement", async () => {
    const s = new Server({ system: lib({ T: tpl("x") }) }).addDashboard("lovelace", { views: [view([DP("T")])] });
    const c = await client(s, { real: true });
    c.link.when((m) => m.type === "frontend/get_system_data" && m.key === "declutter_plus", 500);
    const card = await c.place({ template: "T" });
    const during = c.text(card);
    await wait(1700);
    await idle();
    verdict("coupure-chargement", "Connexion coupee pendant le chargement (vraie bibliotheque WebSocket) : la carte se retablit seule", c.text(card) === null, { pendant: during, apres: c.text(card) });
    verdict("coupure-message", "Pendant la coupure, la carte ne dit pas que le template est introuvable", !/introuvable/i.test(during || ""), { message: during });
  }],
  ["coupure-editeur", async () => {
    const s = new Server({ system: lib({ T: tpl("x"), U: tpl("y") }) }).addDashboard("lovelace", { views: [view([DP("T"), DP("U")])] });
    const c = await client(s, { real: true });
    const a = await c.place({ template: "T" });
    const b = await c.place({ template: "U" });
    c.link.cut(500);
    const ed = await c.editor({ template: "T" });
    const during = [c.text(a), c.text(b)];
    await wait(1700);
    await idle();
    verdict("coupure-editeur", "Editeur ouvert hors connexion : les cartes deja affichees restent affichees", during.every((x) => x === null), { pendant: during, apres_reconnexion: [c.text(a), c.text(b)], message: ed._message });
    verdict("coupure-editeur-retour", "Et tout revient apres la reconnexion", c.text(a) === null && c.text(b) === null);
  }],
  ["coupure-corbeille", async () => {
    const items = [1, 2, 3, 4, 5].map((i) => ({ id: "s" + i, name: "x" + i, raw: tpl("x" + i), reason: "deleted", at: new Date(Date.now() - 7e6).toISOString() }));
    const s = new Server({ system: Object.assign(lib({ T: tpl("x") }), { declutter_plus_trash: { version: 1, items } }) }).addDashboard("lovelace", { views: [view([DP("T")])] });
    const c = await client(s, { real: true });
    const ed = await c.editor({ template: "T" });
    c.link.when((m) => m.type === "frontend/get_system_data" && m.key === "declutter_plus_trash", 500);
    ed._deleteByName("T");
    await wait(300);
    const said = ed._message && ed._message.text;
    await wait(1700);
    await idle();
    verdict("coupure-corbeille-contenu", "Coupure au moment d ecrire la corbeille : son contenu n est pas efface", s.trash().length >= 5, { elements: s.trash().length });
    verdict("coupure-corbeille-message", "Et si le template supprime n y est pas, l utilisateur est prevenu", s.trash().some((i) => i.name === "T") || (said && said !== "Template supprimé."), { supprime: !s.templates().T, dans_la_corbeille: s.trash().some((i) => i.name === "T"), message: said });
  }],
  ["changement-library", async () => {
    const s = new Server({ system: Object.assign(lib({ T: tpl("x") }), { declutter_plus_autre: { version: 1, templates: { T: tpl("y") } } }) }).addDashboard("lovelace", { views: [] });
    const c = await client(s);
    await c.place({ template: "T", library: "autre" });
    const card = await c.place({ template: "T" });
    card.config = { type: "custom:declutter-plus-card", template: "T", library: "autre" };
    await idle();
    const el = card._element;
    const listens = c.dp.libraryEntry("autre").listeners.has(el._onLibrary);
    card.remove();
    verdict("changement-library", "Changer `library` d'une carte : elle suit la nouvelle bibliotheque et ne laisse rien derriere elle", listens && !c.dp.libraryEntry("declutter-plus").listeners.has(el._onLibrary),
      { suit_la_nouvelle: listens, ecouteur_oublie: c.dp.libraryEntry("declutter-plus").listeners.has(el._onLibrary) });
  }],
  ["visibilite-mode-edition", async () => {
    const cond = { type: "tile", entity: "light.a", visibility: [{ condition: "state", ok: false }] };
    const s = new Server({ system: lib({ seule: { card: cond }, grille: { card: { type: "custom:declutter-plus-grid", cards: [cond, { type: "tile", entity: "light.b" }] } } }) }).addDashboard("lovelace", { views: [] });
    const c = await client(s);
    const one = await c.place({ template: "seule" }, true);
    const many = await c.place({ template: "grille" }, true);
    await idle();
    const single = one._element._children[0];
    const inGrid = many._element.shadowRoot.querySelector("declutter-plus-grid").shadowRoot.querySelector("hui-card");
    verdict("visibilite-mode-edition", "En mode edition, une carte masquee par ses conditions est traitee pareil seule ou dans une grille", single.hidden === inGrid.hidden, { template_une_carte: single.hidden ? "masquee" : "affichee", dans_une_grille: inGrid.hidden ? "masquee" : "affichee" });
  }],
  ["injection-html", async () => {
    const bad = '<img src=x onerror="window.__xss=1">';
    const s = new Server({ system: lib({ T: { description: bad, default: { v: bad }, fields: { v: { label: bad, description: bad } }, card: { type: "tile", name: "[[v]]" } } }) })
      .addDashboard("lovelace", { title: bad, views: [view([DP("T"), { type: "heading", heading: bad }], { title: bad })], decluttering_templates: { [bad]: tpl(bad) } }, { title: bad });
    const c = await client(s);
    await c.place({ template: "T" });
    await c.place({ template: bad });
    const ed = await c.editor({ template: "T" });
    for (const v of ["home", "pick", "create", null]) { ed._go(v); await idle(); }
    ed._go("manage"); ed._manageOpen = "T"; ed._renderManagePopup(); await idle();
    ed._previewAction("importSection", {});
    await idle();
    const imgs = all(c.doc).filter((el) => el.localName === "img");
    verdict("injection-html", "Du HTML dans un nom, une description, un titre ou une variable n'est jamais interprete (temoin)", imgs.length === 0 && !c.w.__xss, { elements_injectes: imgs.length, elements_verifies: all(c.doc).length });
  }],
  ["non-admin", async () => {
    const s = new Server({ system: lib({ T: tpl("x") }) }).addDashboard("lovelace", { views: [view([DP("T")])] });
    const c = await client(s, { admin: false });
    await c.place({ template: "T" });
    const ed = await c.editor({ template: "T" });
    ["add", "edit", "delete", "duplicate", "move", "paste", "importSection"].forEach((a) => ed._previewAction(a, { index: 0, to: 1 }));
    await idle();
    const writes = s.calls.filter((m) => /save|set_|delete/.test(m.type)).map((m) => m.type);
    verdict("non-admin", "Un utilisateur non administrateur n'ecrit rien et voit ses templates (temoin)", writes.length === 0 && s.templates().T.card.content === "x", { ecritures: writes, message: ed._message && ed._message.text });
  }],
  ["double-chargement", async () => {
    const s = new Server({ system: lib({}) }).addDashboard("lovelace", { views: [] });
    const c = await client(s);
    c.w.eval(require("fs").readFileSync(PLUGIN, "utf8"));
    const n = c.w.customCards.filter((x) => x.type === "declutter-plus-card").length;
    verdict("double-chargement", "Ressource declaree deux fois : une seule entree dans le selecteur de cartes", n === 1, { entrees: n });
  }],
  ["appels-ouverture", async () => {
    const s = new Server({ system: lib({ T: tpl("x") }) }).addDashboard("lovelace", { views: [view([DP("T")])] });
    for (let i = 1; i <= 15; i++) s.addDashboard("dash-" + i, { views: [view([])] });
    s.users.u1 = { declutter_plus_prefs: { skip_decluttering_import: true } };
    const c = await client(s);
    await c.place({ template: "T" });
    s.calls.length = 0;
    await c.editor({ template: "T" });
    await idle();
    const reads = s.calls.filter((m) => m.type === "lovelace/config").length;
    verdict("appels-ouverture", "« Ne plus demander » coche : ouvrir l'editeur ne relit pas tous les dashboards (16 ici)", reads === 0, { dashboards_relus: reads, appels_total: s.calls.length });
  }],
  ["migration-1x", async () => {
    const T = { T: tpl("ancien") };
    const own = { views: [{ title: "Declutter Plus", cards: [{ type: "markdown", content: "x" }, { type: "heading", heading: "T" }, DP("T")] }], declutter_plus_templates: T };
    const s = new Server().addDashboard("lovelace", { views: [view([DP("T")])] }).addDashboard("declutter-plus", own, { show_in_sidebar: false });
    const c = await client(s);
    const card = await c.place({ template: "T" });
    const shown = c.text(card) === null;
    const r = await c.dp.copyLegacyToSystem(c.hass, "declutter-plus");
    await idle();
    const s2 = new Server().addDashboard("lovelace", { views: [view([DP("T")])] }).addDashboard("mon-dash", { views: [view([{ type: "tile", entity: "light.a" }])], declutter_plus_templates: T });
    const c2 = await client(s2);
    await c2.place({ template: "T", library: "mon-dash" });
    const r2 = await c2.dp.copyLegacyToSystem(c2.hass, "mon-dash");
    const kept = s2.dash.get("mon-dash");
    verdict("migration-1x", "Migration 1.x : dashboard cree par la 1.x supprime, dashboard ordinaire garde avec ses vues (temoin de la 2.0.4)",
      shown && r.outcome === "deleted" && !s.dash.has("declutter-plus") && r2.outcome === "cleaned" && kept && kept.config.views.length === 1 && !kept.config.declutter_plus_templates, { stockage_1x: r.outcome, dashboard_ordinaire: r2.outcome });
    // migration relancee depuis un onglet reste sur l'ancien etat
    const r3 = await c2.dp.copyLegacyToSystem(c2.hass, "mon-dash");
    verdict("migration-relancee", "Relancer la migration depuis un onglet perime ne vide pas les templates deja migres", !!s2.templates("mon-dash").T, { resultat: r3, templates: Object.keys(s2.templates("mon-dash")) });
  }]
]);
