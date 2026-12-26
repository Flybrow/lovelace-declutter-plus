"use strict";
const { idle, Server, client, wait, verdict, run, tpl, view, DP } = require("../simulated");
const left = (config, name) => (JSON.stringify(config).match(new RegExp('"template":"' + name + '"', "g")) || []).length;
const manage = async (ed, name) => {
  ed._go("manage");
  ed._manageOpen = name;
  ed._renderManagePopup();
  await idle();
};
const rename = async (ed, to) => {
  const input = ed._manage.root.querySelector(".tpl-row.open input.text");
  input.value = to;
  input.dispatchEvent(new ed.ownerDocument.defaultView.Event("input"));
  ed._manage.root.querySelector(".tpl-row.open button.action.primary").click();
  await idle();
};
const values = (node) => (node && typeof node === "object" ? 1 + Object.values(node).reduce((a, x) => a + values(x), 0) : 1);

run("Renommage et comptage", [
  ["compte-defaut", async () => {
    const s = new Server({ system: { declutter_plus: { version: 1, templates: { T: tpl("x") } } } })
      .addDashboard("lovelace", { views: [view([DP("T")])] }, { title: "Maison" })
      .addDashboard("mobile-dash", { views: [view([])] }, { title: "Mobile" });
    const c = await client(s);
    const ed = await c.editor({ template: "T" });
    await manage(ed, "T");
    const row = ed._manage.root.querySelector(".tpl-row.open");
    const places = [...row.querySelectorAll("ul.places li")].map((x) => x.textContent);
    verdict("compte-defaut", "Une seule carte sur le dashboard par defaut est comptee une fois", /utilisé par 1 carte/.test(row.textContent), { affiche: row.querySelector(".tpl-sub").textContent, lieux: places });
    await rename(ed, "T2");
    verdict("renommage-message", "Renommage : le message annonce 1 carte sur 1 dashboard", /1 carte\(s\) mise\(s\) à jour sur 1 /.test(ed._message.text),
      { message: ed._message.text, ecritures_dashboard: s.calls.filter((x) => x.type === "lovelace/config/save").length });
    verdict("renommage-simple", "Renommage : la carte suit et le template est renomme (temoin)", left(s.dash.get("lovelace").config, "T2") === 1 && !!s.templates().T2 && !s.templates().T);
  }],
  ["gros-dashboard", async () => {
    const views = [];
    for (let v = 0; v < 40; v++) {
      const cards = [DP("T")];
      for (let i = 0; i < 45; i++) cards.push({ type: "tile", entity: "light.lampe_" + v + "_" + i, name: "Lampe " + i, icon: "mdi:lamp", color: "amber", vertical: false, features_position: "bottom", tap_action: { action: "toggle" }, grid_options: { columns: 6, rows: 1 } });
      views.push(view(cards, { title: "Vue " + (v + 1), path: "vue-" + (v + 1) }));
    }
    const config = { views };
    const s = new Server({ system: { declutter_plus: { version: 1, templates: { T: tpl("x") } } } })
      .addDashboard("lovelace", { views: [view([])] }).addDashboard("gros-dash", config, { title: "Gros" });
    const c = await client(s);
    const ed = await c.editor({ template: "T" });
    await manage(ed, "T");
    await rename(ed, "T2");
    await idle();
    const rest = left(s.dash.get("gros-dash").config, "T");
    const missed = s.dash.get("gros-dash").config.views.filter((x) => left(x, "T")).map((x) => x.title);
    verdict("gros-dashboard", "Renommage sur un dashboard de " + values(config) + " valeurs (" + Math.round(JSON.stringify(config).length / 1024) + " Ko) : les 40 cartes suivent",
      rest === 0, { cartes_oubliees: rest, vues: missed.slice(0, 3).join(", ") + "…", message: ed._message.text, type: ed._message.type });
  }],
  ["template-imbrique", async () => {
    const s = new Server({ system: { declutter_plus: { version: 1, templates: { B: tpl("x"), A: { card: { type: "vertical-stack", cards: [DP("B")] } } } } } })
      .addDashboard("lovelace", { views: [view([DP("A")])] });
    const c = await client(s);
    const ed = await c.editor({ template: "A" });
    await manage(ed, "B");
    const row = ed._manage.root.querySelector(".tpl-row.open").textContent;
    ed._deleteByName("B");
    c.answers = [false];
    await idle();
    verdict("template-imbrique", "Un template utilise par un autre template n'est pas annonce comme inutilise", !/Utilisé sur aucun dashboard/.test(row), { gestion: /Utilisé sur aucun dashboard/.test(row) ? "Utilisé sur aucun dashboard." : "ok", confirmation: (c.confirms[0].match(/Il est actuellement[^\n]*/) || [""])[0] });
  }],
  ["renommage-interrompu", async () => {
    const s = new Server({ system: { declutter_plus: { version: 1, templates: { T: tpl("x") } } } })
      .addDashboard("lovelace", { views: [view([DP("T")])] }).addDashboard("autre-dash", { views: [view([DP("T"), DP("T")])] });
    const c = await client(s);
    const ed = await c.editor({ template: "T" });
    await manage(ed, "T");
    c.onConfirm = () => s.fail({ type: "lovelace/dashboards/list" });
    await rename(ed, "T2");
    const lost = left(s.dash.get("lovelace").config, "T") + left(s.dash.get("autre-dash").config, "T");
    verdict("renommage-interrompu", "Renommage interrompu (liste des dashboards illisible) : rien n'est casse, ou l'utilisateur sait que les cartes n'ont pas suivi",
      lost === 0 || /carte|introuvable/i.test(ed._message.text) || (!s.templates().T2 && !!s.templates().T && ed._message.type === "err"), { template_renomme: !!s.templates().T2, cartes_sur_ancien_nom: lost, message: ed._message.text });
  }],
  ["dashboard-illisible", async () => {
    const s = new Server({ system: { declutter_plus: { version: 1, templates: { T: tpl("x") } } } })
      .addDashboard("lovelace", { views: [view([DP("T")])] }).addDashboard("autre-dash", { views: [view([DP("T"), DP("T")])] });
    const c = await client(s);
    const ed = await c.editor({ template: "T" });
    await manage(ed, "T");
    c.onConfirm = () => s.fail({ type: "lovelace/config", url_path: "autre-dash" });
    await rename(ed, "T2");
    const lost = left(s.dash.get("autre-dash").config, "T");
    verdict("dashboard-illisible", "Renommage : un dashboard dont la lecture echoue est signale", lost === 0 || ed._message.type === "err", { cartes_oubliees: lost, message: ed._message.text, type: ed._message.type });
  }],
  ["renommage-coupure", async () => {
    const s = new Server({ system: { declutter_plus: { version: 1, templates: { T: tpl("x") } } } }).addDashboard("lovelace", { views: [view([DP("T")])] });
    for (let i = 1; i <= 6; i++) s.addDashboard("dash-" + i, { views: [view([DP("T")])] });
    const c = await client(s, { real: true });
    const ed = await c.editor({ template: "T" });
    await manage(ed, "T");
    c.onConfirm = () => c.link.when((m) => m.type === "lovelace/config" && m.url_path === "dash-6", 500);
    await rename(ed, "T2");
    await wait(1700);
    await idle();
    const lost = [...s.dash.values()].reduce((n, d) => n + left(d.config, "T"), 0);
    verdict("renommage-coupure", "Vraie coupure pendant un renommage (7 dashboards) : cartes mises a jour au retour de la connexion, ou signalees", lost === 0 || ed._message.type === "err", { template_renomme: !!s.templates().T2, cartes_sur_ancien_nom: lost, message: ed._message.text, type: ed._message.type });
  }],
  ["comptage-echoue", async () => {
    const s = new Server({ system: { declutter_plus: { version: 1, templates: { T: tpl("x") } } } })
      .addDashboard("lovelace", { views: [view([DP("T")])] });
    const c = await client(s);
    const ed = await c.editor({ template: "T" });
    s.fail({ type: "lovelace/dashboards/list", times: 1 });
    await manage(ed, "T");
    const first = ed._manage.root.querySelector(".tpl-row.open .tpl-sub").textContent;
    ed._renderManagePopup();
    const row = ed._manage.root.querySelector(".tpl-row.open");
    verdict("comptage-echoue", "Si le comptage echoue, la gestion ne dit pas « 0 carte »", !/par 0 carte/.test(row.textContent), { d_abord: first, ensuite: row.querySelector(".tpl-sub").textContent, lieux: /aucun dashboard/.test(row.textContent) ? "Utilisé sur aucun dashboard." : "" });
  }],
  ["dashboard-yaml", async () => {
    const s = new Server({ system: { declutter_plus: { version: 1, templates: { T: tpl("x") } } } })
      .addDashboard("lovelace", { views: [view([])] }).addDashboard("yaml-dash", { views: [view([DP("T")])] }, { mode: "yaml" });
    const c = await client(s);
    const ed = await c.editor({ template: "T" });
    await manage(ed, "T");
    await rename(ed, "T2");
    verdict("dashboard-yaml", "Dashboard YAML : l'echec est signale (temoin)", /1 dashboard\(s\) n'ont pas pu/.test(ed._message.text) && ed._message.type === "err", ed._message.text);
    // annoncé avant, dans la question ; le mode du dashboard par défaut n'est donné que par hass
    const seen = {};
    for (const path of ["yaml-dash", null, "autre"]) {
      const isYaml = path !== "autre";
      const s2 = new Server({ system: { declutter_plus: { version: 1, templates: { T: tpl("x") } } } })
        .addDashboard("mon-dash", { views: [view([DP("T")])] }).addDashboard(path, { views: [view([DP("T")])] }, { mode: isYaml ? "yaml" : "storage" });
      const c2 = await client(s2, { urlPath: "mon-dash" });
      if (path === null) c2.hass.panels = { lovelace: { config: { mode: "yaml" } } };
      const ed2 = await c2.editor({ template: "T" });
      await manage(ed2, "T");
      c2.answers.push(false);
      await rename(ed2, "T2");
      const [, names] = /en mode YAML et ne peuvent pas être mis à jour : (.*?)\. Leurs/.exec(c2.confirms[0]) || [];
      seen[path] = [names || null, Object.keys(s2.templates()).join()];
    }
    verdict("dashboard-yaml-annonce", "... et annoncé avant de renommer : rien ne change si l'utilisateur renonce",
      JSON.stringify(seen) === JSON.stringify({ "yaml-dash": ["yaml-dash", "T"], null: ["Aperçu", "T"], autre: [null, "T"] }), seen);
  }],
  ["nom-reserve", async () => {
    const s = new Server({ system: { declutter_plus: { version: 1, templates: { constructor: tpl("x"), T: tpl("y") } } } })
      .addDashboard("lovelace", { views: [view([DP("constructor"), DP("T")])] });
    const c = await client(s);
    let usage = null, error = null;
    try { usage = await c.dp.countAllTemplateUsages(c.hass, true); } catch (e) { error = e.message; }
    verdict("nom-reserve", "Un template nomme « constructor » ne casse pas le comptage des autres", !!usage && usage.byId["declutter-plus/T"].cards === 1 && usage.byId["declutter-plus/constructor"].cards === 1, { erreur: error, compte: usage && usage.byId });
  }]
]);
