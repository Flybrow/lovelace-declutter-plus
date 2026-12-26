"use strict";
const { idle, Server, client, verdict, run, tpl, view, DP } = require("../simulated");
run("Complements", [
  ["migration-deux-onglets", async () => {
    // `library` 1.x sur un dashboard ordinaire, editeur ouvert dans deux onglets
    const s = new Server().addDashboard("lovelace", { views: [view([DP("T", { library: "mon-dash" })])] })
      .addDashboard("mon-dash", { views: [view([{ type: "tile", entity: "light.a" }])], declutter_plus_templates: { T: tpl("ancien"), U: tpl("autre") } });
    const a = await client(s, { userId: "a" });
    const b = await client(s, { userId: "b" });
    const find = (ed) => [...ed.shadowRoot.querySelectorAll("button")].filter((x) => /stockage système|Déplacer/i.test(x.textContent));
    const ea = await a.editor({ library: "mon-dash" });
    const eb = await b.editor({ library: "mon-dash" });
    const before = [find(ea).length, find(eb).length];
    if (before[0]) find(ea)[0].click();
    await idle();
    const migrated = Object.keys(s.templates("mon-dash"));
    const still = find(eb).length;
    if (still) find(eb)[0].click();
    await idle();
    verdict("migration-deux-onglets", "Migration 1.x cliquee dans un 2e onglet ouvert avant : les templates restent", Object.keys(s.templates("mon-dash")).length === migrated.length,
      { boutons: before, apres_1er_onglet: migrated, bouton_encore_visible: still, apres_2e_onglet: Object.keys(s.templates("mon-dash")), sauvegarde_utilisateur: Object.keys(((s.users.b || {})[Object.keys(s.users.b || {}).find((k) => /backup/.test(k))] || { templates: {} }).templates) });
  }],
  ["library-affichage", async () => {
    const s = new Server({ system: { declutter_plus: { version: 1, templates: { T: tpl("principale") } }, declutter_plus_autre: { version: 1, templates: { T: tpl("autre") } } } }).addDashboard("lovelace", { views: [] });
    const c = await client(s);
    await c.place({ template: "T", library: "autre" }); // bibliotheque deja chargee par une autre carte
    const card = await c.place({ template: "T" });
    const shown = () => JSON.stringify(card._element._rendered && card._element._rendered.config.content);
    card.config = DP("T", { library: "autre" });
    await idle();
    const first = shown();
    await c.dp.saveShared(c.hass, "autre", (lib) => { lib.T = tpl("autre modifiee"); });
    await idle();
    verdict("library-affichage", "Changer `library` d'une carte affiche la bonne bibliotheque, puis suit ses modifications en direct", first === '"autre"' && shown() === '"autre modifiee"', { apres_changement: first, apres_modification: shown() });
  }],
  ["cout-hass", async () => {
    const templates = {};
    for (let i = 0; i < 60; i++) templates["t" + i] = { default: { e: "light." + i }, card: { type: "custom:declutter-plus-grid", cards: [1, 2, 3, 4].map((n) => ({ type: "tile", entity: "[[e]]", name: "n" + n })) } };
    const s = new Server({ system: { declutter_plus: { version: 1, templates } } }).addDashboard("lovelace", { views: [] });
    const c = await client(s);
    for (let i = 0; i < 60; i++) {
      const card = c.doc.createElement("hui-card");
      card.hass = c.hass;
      card.config = DP("t" + i);
      c.view.appendChild(card);
    }
    await idle();
    const cards = [...c.view.querySelectorAll("hui-card")].map((x) => x._element);
    let builds = 0;
    cards.forEach((x) => { const b = x._build; x._build = function () { builds++; return b.apply(this, arguments); }; });
    s.calls.length = 0;
    const t0 = process.hrtime.bigint();
    for (let k = 0; k < 200; k++) cards.forEach((x) => { x.hass = Object.assign({}, c.hass); });
    const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 200;
    verdict("cout-hass", "Un changement d'etat (60 cartes, 240 sous-cartes) ne reconstruit rien et n'appelle pas le serveur", builds === 0 && s.calls.length === 0, { reconstructions: builds, appels: s.calls.length, ms_par_changement: Number(ms.toFixed(2)) });
  }],
  ["direct", async () => {
    const templates = { A: tpl("a"), B: tpl("b") };
    const s = new Server({ system: { declutter_plus: { version: 1, templates } } }).addDashboard("lovelace", { views: [] });
    const a = await client(s, { userId: "a" });
    const b = await client(s, { userId: "b", admin: false });
    const ca = await b.place({ template: "A" });
    const cb = await b.place({ template: "B" });
    const kept = cb._element._child;
    await a.dp.saveShared(a.hass, "declutter-plus", (lib) => { lib.A = tpl("a2"); });
    await idle();
    verdict("direct", "Un template modifie se met a jour en direct chez un autre utilisateur, sans toucher les autres cartes (temoin)", ca._element._rendered.config.content === "a2" && cb._element._child === kept, { affiche: ca._element._rendered.config.content });
  }]
]);
