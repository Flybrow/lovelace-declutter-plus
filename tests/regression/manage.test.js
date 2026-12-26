"use strict";
// Comportements ajoutés ou changés : stockage 1.x, noms pris, variables, taille, saisie, utilisations
const { idle, until, Server, client, User, clone, wait, verdict, run, md, tpl, view, DP_TYPE, DP, CARD0, lib } = require("../simulated");
const text = (raw) => raw && raw.card && (raw.card.content || (raw.card.cards || []).map((x) => x.content || x.type).join("+"));
const trash = (s) => s.trash().map((i) => i.name + ":" + text(i.raw));
const local = (s) => s.dash.get("lovelace").config.declutter_plus_templates || {};
const manage = async (ed, name) => {
  ed._go("manage");
  ed._manageOpen = name || null;
  ed._renderManagePopup();
  await idle();
};

run("Comportements ajoutes ou changes", [
  ["elements-temporaires", async () => {
    for (const profile of ["2026.6", "2026.12"]) {
      const c = await client(new Server({ system: lib({ T: tpl("a") }) }).addDashboard("lovelace", { views: [view([DP("T")])] }), { profile });
      const u = await new User(c).open();
      await u.copy(0);
      await u.add(md("b"), null, true); // choisie, puis annulée
      await wait(50);
      const left = [...c.ha.shadowRoot.children, ...c.doc.body.children].map((x) => x.localName).filter((x) => !/^(home-assistant|ha-panel-lovelace|hui-dialog-.*)$/.test(x));
      verdict("elements-temporaires-" + profile, "« Copier » et « Ajouter une carte » ne laissent aucun élément caché dans la page", !left.length, left);
    }
  }],
  ["memoire", async () => {
    const c = await client(new Server({ system: lib({ T: tpl("a") }) }).addDashboard("lovelace", { views: [view([DP("T")])] }));
    const u = await new User(c).open();
    // écouteurs posés sur la page elle-même : ils gardent en mémoire tout ce qu'ils utilisent
    const page = [c.w, c.doc, c.doc.documentElement, c.doc.body, c.ha];
    const left = [];
    const proto = c.w.EventTarget.prototype;
    const { addEventListener: add, removeEventListener: remove } = proto;
    proto.addEventListener = function (type, fn, opts) {
      if (page.includes(this)) left.push([type, fn]);
      return add.call(this, type, fn, opts);
    };
    proto.removeEventListener = function (type, fn, opts) {
      const i = left.findIndex((x) => x[0] === type && x[1] === fn);
      if (page.includes(this) && i !== -1) left.splice(i, 1);
      return remove.call(this, type, fn, opts);
    };
    for (let i = 0; i < 3; i++) {
      await u.manage();
      await u.closeManage();
    }
    verdict("gestion-memoire", "« Gérer les templates » ouvert et fermé trois fois : rien n'en reste en mémoire", !left.length, { ecouteurs_restants: left.map((x) => x[0]) });
  }],
  ["restaurer-sur-local", async () => {
    const s = new Server({ system: Object.assign(lib({}), { declutter_plus_trash: { version: 1, items: [{ id: "x", batch: "x", name: "L", library: "declutter-plus", raw: tpl("ancienne"), reason: "deleted", at: "2026-01-01T00:00:00Z" }] } }) })
      .addDashboard("lovelace", { views: [view([DP("L")])], declutter_plus_templates: { L: tpl("locale"), M: tpl("autre locale") } });
    const c = await client(s);
    const ed = await c.editor({ template: "L" });
    await manage(ed);
    ed._restoreFromTrash(s.trash()[0]);
    await idle();
    verdict("restaurer-sur-local", "Restaurer un template qui existe aussi en 1.x dans ce dashboard : la version restauree est celle qui s'affiche, l'autre va dans la corbeille",
      text(ed._current().found.raw) === "ancienne" && !local(s).L && !!local(s).M && trash(s).join() === "L:locale", { affichee: text(ed._current().found.raw), local: Object.keys(local(s)), corbeille: trash(s), question: c.confirms.length });
  }],
  ["import-sur-local", async () => {
    const s = new Server({ system: lib({}) }).addDashboard("lovelace", { views: [view([DP("L")])], declutter_plus_templates: { L: tpl("locale"), I: tpl("identique") } });
    const c = await client(s);
    const ed = await c.editor({ template: "L" });
    ed._importText(JSON.stringify({ templates: { L: tpl("importee"), I: tpl("identique") } }));
    await idle();
    verdict("import-sur-local", "Importer un template qui existe aussi en 1.x dans ce dashboard, « remplacer » : la version importee s'affiche",
      text(ed._current().found.raw) === "importee" && !Object.keys(local(s)).length && trash(s).join() === "L:locale", { affichee: text(ed._current().found.raw), local: Object.keys(local(s)), corbeille: trash(s) });
    const s2 = new Server({ system: lib({}) }).addDashboard("lovelace", { views: [view([DP("L")])], declutter_plus_templates: { L: tpl("locale") } });
    const c2 = await client(s2);
    c2.answers.push(false);
    const ed2 = await c2.editor({ template: "L" });
    ed2._importText(JSON.stringify({ templates: { L: tpl("importee") } }));
    await idle();
    verdict("import-sans-remplacer", "Meme chose sans remplacer : la version 1.x reste, l'autre arrive sous un nouveau nom", text(local(s2).L) === "locale" && text(s2.templates().L_import) === "importee" && !s2.templates().L, { local: Object.keys(local(s2)), systeme: Object.keys(s2.templates()) });
  }],
  ["nom-auto-pris", async () => {
    const s = new Server({ system: lib({}) }).addDashboard("lovelace", { views: [view([{ type: DP_TYPE, paste: md("collee"), template: "" }])] });
    const c = await client(s);
    const ed = await c.editor({ template: "", paste: md("collee") });
    s.system.declutter_plus = { version: 1, templates: { markdown: tpl("creee ailleurs a l'instant") } };
    ed._previewAction("paste", {});
    await idle();
    verdict("nom-auto-pris", "Nom choisi par le plugin pris ailleurs a l'instant : un autre nom, rien d'ecrase", text(s.templates().markdown) === "creee ailleurs a l'instant" && text(s.templates().markdown_2) === "collee" && ed._config.template === "markdown_2", { templates: Object.keys(s.templates()), carte: ed._config.template });
  }],
  ["nom-tape-pris", async () => {
    const s = new Server({ system: lib({}) }).addDashboard("lovelace", { views: [view([DP("")])] });
    const c = await client(s);
    const dlg = await c.openCard(CARD0);
    await until(() => dlg.editor && dlg.editor._built, 1500);
    dlg.editor._go("create");
    const input = dlg.editor.shadowRoot.querySelector("input.text");
    input.value = "menu";
    input.dispatchEvent(new c.w.Event("input", { bubbles: true }));
    await idle();
    s.system.declutter_plus = { version: 1, templates: { menu: tpl("creee ailleurs a l'instant") } };
    await dlg.save();
    await idle();
    verdict("nom-tape-pris", "Nom saisi pris ailleurs a l'instant : refus explique, rien d'ecrase", text(s.templates().menu) === "creee ailleurs a l'instant" && /existe déjà/.test(c.toasts[0] || ""), { message: c.toasts, menu: text(s.templates().menu) });
  }],
  ["deplacer-existant", async () => {
    const s = new Server({ system: lib({ L: tpl("systeme") }) }).addDashboard("lovelace", { views: [view([DP("L")])], declutter_plus_templates: { L: tpl("locale") } });
    const c = await client(s);
    c.answers.push(false);
    const ed = await c.editor({ template: "L" });
    ed._move("L");
    await idle();
    const refused = { systeme: text(s.templates().L), local: text(local(s).L), message: ed._message.text };
    ed._move("L");
    await idle();
    verdict("deplacer-existant", "Deplacer un template 1.x vers le systeme ou son nom existe deja : question ; refus sans effet, accord avec corbeille",
      refused.systeme === "systeme" && refused.local === "locale" && refused.message === "Rien n'a été enregistré." && text(s.templates().L) === "locale" && !local(s).L && trash(s).includes("L:systeme"), { refus: refused, systeme: text(s.templates().L), corbeille: trash(s), question: c.confirms[0] });
  }],
  ["modifier-local-existant", async () => {
    // jusqu'à la 2.0.5, modifier la version 1.x remplaçait sans rien demander celle du système
    const s = new Server({ system: lib({ L: tpl("systeme") }) }).addDashboard("lovelace", { views: [view([DP("L")])], declutter_plus_templates: { L: tpl("locale") } });
    const c = await client(s);
    const ed = await c.editor({ template: "L" });
    ed._previewAction("duplicate", { index: 0 });
    await idle();
    verdict("modifier-local-existant", "Modifier un template 1.x dont le nom existe dans le systeme : question avant de remplacer", c.confirms.length === 1 && /existe déjà/.test(c.confirms[0]) && s.templates().L.card.cards.map((x) => x.content).join() === "locale,locale" && trash(s).includes("L:systeme"), { question: c.confirms[0], corbeille: trash(s) });
  }],
  ["renommer-sur-existant", async () => {
    const s = new Server({ system: lib({ A: tpl("a"), B: tpl("b") }) }).addDashboard("lovelace", { views: [view([DP("A"), DP("B")])] });
    const c = await client(s);
    c.answers.push(true, false);
    const ed = await c.editor({ template: "A" });
    await manage(ed, "A");
    ed._manageEdit.ed.name = "B";
    ed._saveManageEdit();
    await idle();
    const refused = { noms: Object.keys(s.templates()), message: ed._message.text, cartes: s.dash.get("lovelace").config.views[0].sections[0].cards.map((x) => x.template) };
    ed._saveManageEdit();
    await idle();
    verdict("renommer-sur-existant", "Renommer A en B, deja pris : refus sans effet ; accord : B remplace, dans la corbeille, cartes a jour",
      refused.noms.join() === "A,B" && refused.cartes.join() === "A,B" && Object.keys(s.templates()).join() === "B" && text(s.templates().B) === "a" && trash(s).join() === "B:b", { refus: refused, corbeille: trash(s), questions: c.confirms.map((x) => x.slice(0, 60)) });
  }],
  ["renommer-sur-decluttering", async () => {
    const s = new Server({ system: lib({ A: tpl("a") }) }).addDashboard("lovelace", { views: [view([DP("A")])], decluttering_templates: { B: tpl("original") } });
    const c = await client(s);
    const ed = await c.editor({ template: "A" });
    await manage(ed, "A");
    ed._manageEdit.ed.name = "B";
    ed._saveManageEdit();
    await idle();
    const asked = c.confirms.find((x) => /existe déjà/.test(x)) || "";
    verdict("renommer-sur-decluttering", "Renommer vers le nom d'un template decluttering-card : question sans promettre la corbeille, original intact",
      !!asked && !/corbeille/.test(asked) && text(s.dash.get("lovelace").config.decluttering_templates.B) === "original" && text(s.templates().B) === "a", { question: asked });
  }],
  ["dupliquer-nom-pris", async () => {
    const s = new Server({ system: lib({ A: tpl("a") }) }).addDashboard("lovelace", { views: [view([DP("A")])] });
    const c = await client(s);
    const ed = await c.editor({ template: "A" });
    await manage(ed);
    s.system.declutter_plus.templates.A_copy = tpl("creee ailleurs a l'instant");
    ed._duplicateTemplate("A");
    await idle();
    verdict("dupliquer-nom-pris", "Dupliquer un template alors que <nom>_copy vient d'etre cree ailleurs : rien d'ecrase, nom annonce juste", text(s.templates().A_copy) === "creee ailleurs a l'instant" && text(s.templates().A_copy_2) === "a" && /A_copy_2/.test(ed._message.text), { noms: Object.keys(s.templates()), message: ed._message.text });
  }],
  ["taille-carte-seule", async () => {
    const T = { grid_options: { columns: 6, rows: 2 }, card: { type: "tile", entity: "light.a" } };
    const s = new Server({ system: lib({ T }) }).addDashboard("lovelace", { views: [view([DP("T")])] });
    const c = await client(s);
    const dlg = await c.openCard(CARD0);
    await until(() => dlg.editor._current(), 1500);
    const step = async (change) => {
      dlg.editor._previewAction("edit", { index: 0 });
      await c.shown("tile");
      const shown = clone(dlg._cardConfig);
      dlg.change(change(shown));
      await dlg.save();
      await c.shown(DP_TYPE, 2500);
      return shown;
    };
    const first = await step((x) => Object.assign({}, x, { grid_options: { columns: 9, rows: 2 } }));
    const changed = clone(s.templates().T);
    await step((x) => { const y = Object.assign({}, x); delete y.grid_options; return y; });
    const reset = clone(s.templates().T);
    verdict("taille-carte-seule", "Template a une carte : l'onglet Mise en page montre sa taille, la change et la remet par defaut",
      first.grid_options && first.grid_options.columns === 6 && changed.grid_options.columns === 9 && !changed.card.grid_options && !reset.grid_options, { montree: first.grid_options, apres_changement: changed.grid_options, apres_remise: reset.grid_options || null });
    const V = { default: { large: 6 }, grid_options: { columns: "[[large]]" }, card: { type: "tile", entity: "light.a" } };
    const s2 = new Server({ system: lib({ T: V }) }).addDashboard("lovelace", { views: [view([DP("T")])] });
    const c2 = await client(s2);
    const d2 = await c2.openCard(CARD0);
    await until(() => d2.editor._current(), 1500);
    d2.editor._previewAction("edit", { index: 0 });
    await c2.shown("tile");
    d2.change(Object.assign({}, d2._cardConfig, { name: "Salon" }));
    await d2.save();
    await c2.shown(DP_TYPE, 2500);
    verdict("taille-variable", "Taille liee a une variable : gardee quand on modifie la carte", s2.templates().T.grid_options.columns === "[[large]]" && s2.templates().T.default.large === 6 && s2.templates().T.card.name === "Salon", s2.templates().T);
  }],
  ["copier-taille", async () => {
    const T = { default: { large: 6 }, grid_options: { columns: "[[large]]", rows: 2 }, card: { type: "tile", entity: "light.a" } };
    const s = new Server({ system: lib({ T, constructor: tpl("x") }) }).addDashboard("lovelace", { views: [view([DP("T")])] });
    const c = await client(s);
    const ed = await c.editor({ template: "T" });
    ed._previewAction("copy", { index: 0 });
    await until(() => c.clipboard, 1500);
    ed._importText(JSON.stringify({ templates: { constructor: tpl("x"), valueOf: tpl("y") } }));
    await idle();
    verdict("copier-taille", "Copier la carte d'un template a une carte garde sa taille ; importer « constructor » et « valueOf » ne demande rien", c.clipboard && c.clipboard.grid_options.columns === 6 && !c.confirms.length && text(s.templates().valueOf) === "y", { copiee: c.clipboard, questions: c.confirms });
  }],
  ["utilisations", async () => {
    const s = new Server({ system: lib({ T: tpl("t"), A: { card: { type: "vertical-stack", cards: [DP("T"), DP("T")] } }, Z: tpl("z") }) })
      .addDashboard("lovelace", { views: [view([DP("T"), DP("T", { library: "autre" })])], decluttering_templates: { D: { card: DP("T") } } })
      .addDashboard("strat", { strategy: { type: "custom:x", card: DP("T") }, declutter_plus_templates: { L: { card: DP("T") } } }, { title: "Strategie" });
    const c = await client(s);
    const ed = await c.editor({ template: "T" });
    await manage(ed, "T");
    const row = ed._manage.root.querySelector(".tpl-row.open");
    const seen = { ligne: row.querySelector(".tpl-sub").textContent, lieux: [...row.querySelectorAll("ul.places li")].map((x) => x.textContent) };
    const none = [...ed._manage.root.querySelectorAll(".tpl-row")].map((x) => x.querySelector(".tpl-sub").textContent);
    verdict("utilisations", "Gestion : cartes des dashboards, autre bibliotheque exclue, strategies, et templates qui contiennent le template",
      /utilisé par 2 carte\(s\) · dans 3 autre\(s\) template\(s\)/.test(seen.ligne) && seen.lieux.length === 5, { vu: seen, autres_lignes: none });
  }],
  ["saisie-gardee", async () => {
    const s = new Server({ system: lib({ T: tpl("t"), U: tpl("u") }), latency: (m) => (m.type === "lovelace/config" ? 250 : 1) }).addDashboard("lovelace", { views: [view([DP("T")])] });
    const c = await client(s);
    const ed = await c.editor({ template: "T" });
    ed._go("manage");
    ed._manageOpen = "T";
    ed._renderManagePopup();
    const root = ed._manage.root;
    const field = root.querySelectorAll(".tpl-row.open input.text")[1];
    field.focus();
    field.value = "ma descr";
    field.setSelectionRange(3, 3);
    field.dispatchEvent(new c.w.Event("input", { bubbles: true }));
    const before = root.querySelector(".tpl-row.open .tpl-sub").textContent;
    await idle(300);
    const now = root.activeElement;
    verdict("saisie-gardee", "Gestion : le comptage qui arrive pendant la frappe ne coupe pas la saisie", now && now !== field && now.value === "ma descr" && now.selectionStart === 3 && root.querySelector(".tpl-row.open .tpl-sub").textContent !== before, { avant: before, apres: root.querySelector(".tpl-row.open .tpl-sub").textContent, champ: now && now.value, curseur: now && now.selectionStart });
  }],
  ["offre-a-part", async () => {
    const s = new Server({ system: lib({ T: tpl("t") }), latency: (m) => (m.type === "lovelace/config" ? 200 : 1) }).addDashboard("lovelace", { views: [view([DP("")])], decluttering_templates: { D: tpl("d") } });
    const c = await client(s);
    const ed = await c.editor({ template: "" });
    ed._go("create");
    const field = ed.shadowRoot.querySelector("input.text");
    await until(() => ed.shadowRoot.querySelector(".offer"), 3000);
    const same = ed.shadowRoot.querySelector("input.text") === field;
    const offered = ed.shadowRoot.querySelectorAll(".offer").length;
    [...ed.shadowRoot.querySelectorAll(".offer button")].find((b) => /tard/.test(b.textContent)).click();
    verdict("offre-a-part", "La proposition de copie decluttering-card arrive sans redessiner l'ecran, et se ferme", offered === 1 && same && !ed.shadowRoot.querySelector(".offer"), { proposee: offered, champ_garde: same, fermee: !ed.shadowRoot.querySelector(".offer") });
  }],
  ["enregistrer-nouvel-essai", async () => {
    const s = new Server({ system: lib({}) }).addDashboard("lovelace", { views: [view([{ type: DP_TYPE, template: "", paste: md("collee") }])] });
    const c = await client(s);
    const dlg = await c.openCard(CARD0);
    await until(() => dlg.editor && dlg.editor._built, 1500);
    dlg.editor._go("create");
    const input = dlg.editor.shadowRoot.querySelector("input.text");
    input.value = "menu";
    input.dispatchEvent(new c.w.Event("input", { bubbles: true }));
    await idle();
    s.fail({ type: "lovelace/config/save" }); // le template est cree, puis HA n'enregistre pas la carte
    await dlg.save();
    await idle();
    await dlg.save();
    await until(() => !dlg._params, 2000);
    await idle();
    const card = s.dash.get("lovelace").config.views[0].sections[0].cards[0];
    verdict("enregistrer-nouvel-essai", "Template cree mais carte non enregistree par HA, puis nouvel essai : carte propre, une seule carte collee", card.template === "menu" && !card.paste && text(s.templates().menu) === "collee", { carte: card, template: text(s.templates().menu), messages: c.toasts });
  }],
  ["masquee-seule", async () => {
    const hidden = { type: "markdown", content: "x", visibility: [{ condition: "state", entity: "sensor.a", state: "on" }] };
    const s = new Server({ system: lib({ T: { card: hidden }, U: tpl("normale"), P: { card: { type: "custom:bubble-card", card_type: "pop-up", hash: "#a" } } }) }).addDashboard("lovelace", { views: [view([DP("T")])] });
    const c = await client(s);
    const read = (card) => {
      const root = card._element.shadowRoot;
      const note = root.querySelector(".dp-hidden");
      const inner = root.querySelector("hui-card");
      return { mention: note && !note.hidden ? note.textContent : null, carte_affichee: !!inner && inner.style.display !== "none", apercu: inner && inner.preview };
    };
    const edit = await c.place({ template: "T" }, true);
    const normal = await c.place({ template: "U" }, true);
    const popup = await c.place({ template: "P" }, true);
    const out = await c.place({ template: "T" }, false);
    const seen = { edition: read(edit), normale: read(normal), popup: read(popup), hors_edition: read(out) };
    await c.setState("sensor.a", "on");
    seen.condition_remplie = read(edit);
    verdict("masquee-seule", "Mode edition, template a une carte masquee par ses conditions : « +1 », qui disparait quand la condition est remplie",
      /^\+1 /.test(seen.edition.mention) && !seen.edition.carte_affichee && !seen.normale.mention && seen.normale.apercu === true && /^\+1 /.test(seen.popup.mention) && !seen.hors_edition.mention && !seen.condition_remplie.mention && seen.condition_remplie.carte_affichee, seen);
  }],
  ["sauvegarde-a-jour", async () => {
    const s = new Server({ system: lib({ T: tpl("un") }) }).addDashboard("lovelace", { views: [view([DP("T")])] });
    const KEY = "declutter_plus_backup_declutter-plus";
    const writes = () => s.calls.filter((m) => m.type === "frontend/set_user_data" && m.key === KEY).length;
    const saved = () => text(((s.users.u1 || {})[KEY] || { templates: {} }).templates.T);
    const open = async (o) => { const c = await client(s, o); const n = writes(); await c.dp.loadLibrary(c.hass, "declutter-plus"); await idle(); return { c, ecrites: writes() - n }; };
    const first = await open();
    const second = await open();
    let n = writes();
    await second.c.dp.saveShared(second.c.hass, "declutter-plus", (l) => { l.T = tpl("deux"); });
    await idle();
    const change = { ecrites: writes() - n, contenu: saved() };
    s.system.declutter_plus.templates.T = tpl("trois (autre administrateur)");
    const third = await open();
    const after = { ecrites: third.ecrites, contenu: saved() };
    // templates modifies pendant que la page lit sa sauvegarde : la plus recente gagne
    s.latency = (m) => (m.type === "frontend/get_user_data" ? 250 : 1);
    s.system.declutter_plus.templates.T = tpl("quatre");
    const c = await client(s);
    await c.dp.loadLibrary(c.hass, "declutter-plus");
    await c.dp.saveShared(c.hass, "declutter-plus", (l) => { l.T = tpl("cinq"); });
    await wait(400);
    await idle();
    const race = saved();
    s.latency = () => 1;
    // illisible, elle n'est pas remplacée : elle contient peut-être des templates perdus
    s.system.declutter_plus.templates.T = tpl("six");
    s.fail({ type: "frontend/get_user_data", key: KEY });
    const unread = { ecrites: (await open()).ecrites, ensuite: (await open()).ecrites, contenu: saved() };
    const guest = await open({ admin: false, userId: "u9" });
    verdict("sauvegarde-a-jour", "Sauvegarde automatique : ecrite seulement si elle a change, jamais remplacee par une version plus ancienne",
      first.ecrites === 1 && second.ecrites === 0 && change.ecrites === 1 && change.contenu === "deux" && after.ecrites === 1 && /^trois/.test(after.contenu) && race === "cinq" && guest.ecrites === 0,
      { premiere_page: first.ecrites, page_suivante: second.ecrites, modification: change, modifie_ailleurs: after, pendant_la_lecture: race, non_admin: guest.ecrites });
    verdict("sauvegarde-illisible", "Sauvegarde illisible à l'ouverture : laissée telle quelle, puis mise à jour à la page suivante", unread.ecrites === 0 && unread.ensuite === 1 && unread.contenu === "six", unread);
  }],
  ["double-clic", async () => {
    // le nombre d'utilisations est recompté avant la question : on peut cliquer deux fois
    const seen = {};
    for (const act of ["renommer", "supprimer", "restaurer"]) {
      const s = new Server({ system: lib({ T: tpl("a"), U: tpl("u") }) }).addDashboard("lovelace", { views: [view([DP("U")])] }).addDashboard("autre", { views: [view([DP("T")])] });
      const u = await new User(await client(s)).open();
      await u.manage();
      if (act === "restaurer") await u.deleteTemplate("T");
      if (act === "renommer") {
        await u.unfold("T");
        u.type(u.row("T").querySelector("input.text"), "T2");
      }
      u.c.confirms.length = 0;
      s.calls.length = 0;
      s.latency = () => 40;
      const later = Date.now() + 40000; // plus de 30 s après le comptage précédent
      u.c.w.Date.now = () => later;
      const click = {
        "renommer": () => u.row("T").querySelector(".actions .primary").click(),
        "supprimer": () => u.row("T") && u.row("T").querySelector(".tpl-actions .danger").click(),
        "restaurer": () => u.popup.querySelector(".trash-row button") && u.popup.querySelector(".trash-row button").click()
      }[act];
      click();
      await wait(20);
      click();
      await idle(120);
      seen[act] = { questions: u.c.confirms.length, ecritures: s.calls.filter((x) => x.type === "frontend/set_system_data" && x.key === "declutter_plus").length, inerte: u.editor.hasAttribute("inert"), message: u.message };
    }
    const wanted = { "renommer": 1, "supprimer": 1, "restaurer": 0 };
    verdict("double-clic", "Double clic dans la gestion : une seule question, une seule écriture, et les boutons redeviennent actifs",
      Object.entries(seen).every(([act, x]) => x.questions === wanted[act] && x.ecritures === 1 && !x.inerte), seen);
  }],
  ["import-partiel", async () => {
    // A va dans le stockage système ; T reste dans ce dashboard, dont l'enregistrement échoue
    for (const what of ["corbeille", "dashboard"]) {
      const s = new Server({ system: lib({ A: tpl("a") }) })
        .addDashboard("lovelace", { views: [view([DP("T"), DP("A")])], declutter_plus_templates: { T: tpl("à moi") } })
        .addDashboard("autre", { views: [view([DP("T", { library: "lovelace" })])] });
      const u = await new User(await client(s)).open();
      await u.manage();
      const handle = s._handle.bind(s);
      let written = false;
      s._handle = async (msg, user) => {
        written = written || (msg.type === "frontend/set_system_data" && msg.key === "declutter_plus");
        const refused = what === "corbeille" ? msg.type === "frontend/set_system_data" && msg.key === "declutter_plus_trash" : msg.type === "lovelace/config/save";
        if (written && refused) throw { code: "unknown_error", message: "Refus du serveur" };
        return handle(msg, user);
      };
      await u.importFile({ A: tpl("a importé"), T: tpl("t importé") });
      const said = u.message;
      verdict("import-partiel-" + what, "Import dont la deuxième écriture est refusée (" + what + ") : le message dit ce qui a été importé et ce qui ne l'a pas été",
        text(s.templates().A) === "a importé" && text(local(s).T) === "à moi" && /^Import incomplet : 1 /.test(said) && /: T \(Refus du serveur\)/.test(said), { message: said, systeme: text(s.templates().A), dashboard: text(local(s).T) });
    }
  }],
  ["deux-valeurs", async () => {
    const T = { default: { e: "light.a" }, card: { type: "tile", entity: "[[e]]", tap: "[[e]]", hold: "[[e]]" } };
    const c = await client(new Server({ system: lib({}) }).addDashboard("lovelace", { views: [] }));
    const dp = c.dp;
    const go = (card, answer) => {
      const ed = dp.draftFromTemplate("T", { raw: clone(T), scope: "shared" }, {});
      const asked = [];
      dp.replaceDraftCard(ed, 0, card);
      const values = clone(dp.updateVarValues(ed, (n) => { asked.push(n); return answer; }));
      return { raw: clone(dp.draftToRaw(ed)), values, asked };
    };
    const two = go({ type: "tile", entity: "light.b", tap: "light.c", hold: "light.a" }, true);
    const all = go({ type: "tile", entity: "light.b", tap: "light.b", hold: "light.b" }, true);
    const here = go({ type: "tile", entity: "light.b", tap: "light.a", hold: "light.a" }, false);
    verdict("deux-valeurs", "Variable a plusieurs reglages d'une carte : valeurs differentes, toutes changees, ou un seul reglage",
      JSON.stringify(two.raw.card) === '{"type":"tile","entity":"[[e]]","tap":"light.c","hold":"[[e]]"}' && two.raw.default.e === "light.b" && all.raw.card.hold === "[[e]]" && all.raw.default.e === "light.b" && !all.asked.length
      && JSON.stringify(here.raw.card) === '{"type":"tile","entity":"light.b","tap":"[[e]]","hold":"[[e]]"}' && here.raw.default.e === "light.a", { deux: two, toutes: all, ici: here });
  }]
]);
