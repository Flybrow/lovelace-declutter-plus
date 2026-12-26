"use strict";
// Création d'un template interrompue ou bousculée : annulation, autre onglet, mode code, clic
// trop tôt. Rien de ce qui est saisi n'est perdu, et aucune carte ne reste sans son template.
const { Server, client, User, run, verdict, until, wait, DP, tpl, grid, md, view, lib, brief } = require("../simulated");

const NAME = "abc";
const NOTE = "Ma description";
let latency = 1;
async function page(cards, templates, opts) {
  latency = 1;
  const s = new Server({ system: lib(templates || { salon: tpl("SALON") }), latency: () => latency }).addDashboard("lovelace", { views: [view(cards || [])] });
  const c = await client(s, opts);
  return { s, c, u: new User(c), cards: () => s.dash.get("lovelace").config.views[0].sections[0].cards };
}
// nouvelle carte Declutter Plus, écran « Nouveau template » rempli
async function creation(cards, opts) {
  const p = await page(cards, null, opts);
  await p.u.newCard();
  await p.u.create(NAME, NOTE);
  return p;
}
const screen = (u) => ({ ecran: u.title, champs: u.editor ? u.fields : null, message: u.message, carte: u.config });

run("Création interrompue", [
  ["carte-annulee", async () => {
    for (const profile of ["2026.6", "2026.12"]) {
      const { s, u } = await creation([], { profile });
      await u.add(md("x"), null, true);
      verdict("carte-annulee-" + profile, "Nouveau template, « Ajouter une carte », Annuler : retour à l'écran de création, avec le nom et la description",
        u.title === "Nouveau template" && u.fields.join() === NAME + "," + NOTE && !u.message, screen(u));
      await u.save();
      verdict("carte-annulee-enregistrer-" + profile, "... et Enregistrer crée quand même le template", s.templates()[NAME] && s.templates()[NAME].description === NOTE, s.templates()[NAME]);
    }
  }],
  ["annuler-vite", async () => {
    // ordinateur lent : la boîte rouverte n'est marquée « modifiée » (Enregistrer actif) qu'un peu
    // plus tard, et une autre carte est ajoutée puis annulée avant
    for (const [id, act] of [["annuler-vite", null], ["annuler-vite-modifiee", (u) => u.add(md("une"))]]) {
      const { s, c, u, cards } = await page([DP("")]);
      const every = c.w.setInterval;
      c.w.setInterval = (fn, ms, ...values) => every.call(c.w, fn, ms * 8, ...values);
      await u.open();
      await u.create(NAME, NOTE);
      if (act) await act(u);
      await u.add(md("x"), null, true);
      await u.add(md("y"), null, true);
      await wait(300);
      await u.save();
      await s.idle();
      verdict(id, "Template " + (act ? "créé avec une carte" : "nommé") + ", puis deux ajouts annulés à la suite : Enregistrer reste actif et enregistre tout", !!s.templates()[NAME] && cards()[0].template === NAME && brief(s.templates()[NAME]) === (act ? "une" : ""), { templates: Object.keys(s.templates()), carte: cards()[0] });
    }
  }],
  ["nom-refuse", async () => {
    // de retour sur l'écran de création, un nom refusé ne le fait pas quitter
    for (const [id, start] of [["nouvelle carte", []], ["template disparu", [DP("perdu")]]]) {
      const { u } = await page(start);
      await (start.length ? u.open() : u.newCard());
      await u.create(NAME, NOTE);
      await u.add(md("x"), null, true);
      await u.create("é è");
      const hidden = u.saveHidden;
      u.dialog.holder.tab("visibility");
      u.dialog.holder.tab(null);
      await u.idle();
      verdict("nom-refuse-" + id.replace(" ", "-"), "Annuler une carte puis saisir un nom refusé (" + id + ") : toujours l'écran de création, Enregistrer masqué, saisie gardée",
        hidden && u.title === "Nouveau template" && u.fields.join() === "é è," + NOTE, { masque: hidden, ecran: screen(u) });
    }
  }],
  ["selecteur-ferme", async () => {
    const { c, u } = await creation();
    u.preview.querySelector(".dp-add").click();
    await until(() => c.picker()._params, 3000);
    c.picker().closeDialog();
    await u.idle();
    verdict("selecteur-ferme", "Même chose quand le sélecteur de cartes est fermé sans choisir", u.title === "Nouveau template" && u.fields.join() === NAME + "," + NOTE, screen(u));
  }],
  ["deux-cartes", async () => {
    const { s, u, cards } = await creation();
    await u.add(md("un"));
    await u.add(md("deux"));
    const shown = screen(u);
    await u.save();
    verdict("deux-cartes", "Nouveau template, deux cartes ajoutées, Enregistrer : template et carte enregistrés",
      brief(s.templates()[NAME]) === "un+deux" && cards()[0].template === NAME && !shown.message, { ecran: shown, template: s.templates()[NAME], cartes: cards() });
  }],
  ["suggestion", async () => {
    const { s, c, u } = await creation();
    u.preview.querySelector(".dp-add").click();
    await until(() => c.picker()._params, 3000);
    await c.picker().suggest(md("suggérée"));
    await u.idle();
    verdict("suggestion", "Carte suggérée par Home Assistant, ajoutée sans éditeur : template créé, écran de la carte",
      brief(s.templates()[NAME]) === "suggérée" && s.templates()[NAME].description === NOTE && u.title !== "Nouveau template" && !u.message, { ecran: screen(u), template: s.templates()[NAME] });
  }],
  ["carte-declutter-plus", async () => {
    const first = await creation();
    let child;
    await first.u.add(DP(""), async () => {
      child = screen(first.u);
      if (first.u.fields.length) await first.u.create(NAME); // le même formulaire est affiché : nom ressaisi
    });
    verdict("accueil-imbriquee", "Carte Declutter Plus ajoutée pendant une création : elle montre son propre accueil", child.ecran === "Declutter Plus", child);
    verdict("imbriquee-en-elle-meme", "... et le nouveau template ne finit pas par se contenir lui-même", !JSON.stringify(first.s.templates()[NAME] || {}).includes('"template":"' + NAME), first.s.templates()[NAME]);

    const second = await creation();
    await second.u.add(DP(undefined, { paste: md("copiée") }));
    verdict("coller-imbriquee", "« Declutter Plus : coller la carte copiée » pendant une création : c'est la carte copiée qui est ajoutée",
      brief(second.s.templates()[NAME]) === "copiée", second.s.templates()[NAME]);

    const third = await creation();
    await third.u.add(DP(""), async () => {
      if (third.u.find(/Retour/)) await third.u.click(/Retour/);
    }, true);
    const shown = screen(third.u);
    await third.u.save();
    verdict("carte-sans-template", "... et l'éditeur de cette carte annulé, Enregistrer ne laisse pas une carte sans template",
      !!third.s.templates()[NAME] || !third.cards().length, { ecran: shown, templates: Object.keys(third.s.templates()), cartes: third.cards() });
  }],
  ["enregistrer-trop-tot", async () => {
    const results = [];
    for (const [ms, before] of [[60, 20], [120, 200], [250, 300]]) {
      const { s, c, u } = await creation([md("un"), md("deux"), md("trois")]);
      await u.openSections();
      latency = ms;
      u.sections.querySelector("button.item").click();
      await wait(before);
      await u.dialog.save();
      await c.closed(8000);
      await s.idle(ms + 100);
      results.push({ latence: ms, clic_apres: before, template: brief(s.templates()[NAME]) });
    }
    verdict("enregistrer-trop-tot", "Section importée dans un nouveau template, Enregistrer cliqué avant la fin : les cartes importées restent",
      results.every((x) => x.template === "un+deux+trois"), results);
  }],
  ["carte-collee", async () => {
    // chaque message du serveur échoue à son tour ; l'utilisateur recommence jusqu'à ce que la boîte se ferme
    const seen = {};
    const one = async (at) => {
      const { s, u, cards } = await page([]);
      await u.newCard(DP(undefined, { paste: md("collée") }));
      await u.create(NAME);
      const { handle } = s;
      let count = 0;
      s.handle = function (msg, user) {
        return count++ === at ? Promise.reject({ code: "unknown_error", message: "refusé" }) : handle.call(this, msg, user);
      };
      for (let i = 0; i < 3 && u.dialog._params; i++) {
        await u.save();
        await s.idle();
      }
      seen[at] = [JSON.stringify(cards()), brief(s.templates()[NAME]), Object.keys(s.templates()).join()];
      return count;
    };
    const total = await one(-1);
    await Promise.all(Array.from({ length: total }, (_, at) => one(at)));
    verdict("carte-collee", "Carte collée enregistrée comme template, un message du serveur refusé : un seul template, une seule carte, qui ne garde pas la carte collée",
      total > 5 && Object.values(seen).every((x) => x.join() === [JSON.stringify([DP(NAME)]), "collée", "salon," + NAME].join()), seen);
  }],
  ["import-autre-onglet", async () => {
    const { s, u } = await creation([md("un"), md("deux")]);
    u.dialog.holder.tab("visibility");
    await u.importSection(0);
    u.dialog.holder.tab(null);
    await u.idle();
    const shown = screen(u);
    if (u.fields.length) await u.create(NAME, NOTE); // le formulaire est encore là : saisie complétée
    verdict("import-autre-onglet", "Même chose depuis l'onglet Visibilité : de retour, la carte reste reliée au template créé",
      brief(s.templates()[NAME]) === "un+deux" && u.config.template === NAME, { template: s.templates()[NAME], ecran: shown, carte: u.config });
  }],
  ["template-disparu", async () => {
    const { u } = await page([DP("perdu", { variables: { nom: "Anne" } })]);
    await u.open();
    const before = JSON.stringify(u.config);
    await u.click(/^Créer un template/);
    await u.click(/Retour/);
    verdict("template-disparu", "Carte dont le template a disparu, « Créer un template » puis Retour : la carte n'a pas changé", JSON.stringify(u.config) === before, u.config);
  }],
  ["annuler-lent", async () => {
    const T = Object.assign(grid("Bonjour [[nom]]", "deux"), { default: { nom: "x" } });
    const { s, u } = await page([DP("T")], { T });
    await u.open();
    await u.setValue("nom", "Anne"); // réglage de cette carte, pas encore enregistré
    const parent = u.dialog._params;
    await u.menu(1, "ll-edit-card");
    await u.other(parent);
    const child = u.dialog._params;
    u.dialog.change(md("deux bis"));
    latency = 200;
    const saving = u.dialog.save();
    await wait(100);
    u.dialog.cancel();
    await u.other(child);
    await saving;
    await s.idle(400);
    verdict("annuler-lent", "Annuler pendant un enregistrement lent : la carte rouverte reste ouverte, avec ses réglages",
      !!u.dialog._params && u.config.variables && u.config.variables.nom === "Anne", { ouverte: !!u.dialog._params, carte: u.config });
  }],
  ["annuler-lent-puis-partir", async () => {
    const { s, c, u } = await page([DP("T")], { T: grid("un", "deux") });
    await u.open();
    const parent = u.dialog._params;
    await u.menu(1, "ll-edit-card");
    await u.other(parent);
    u.dialog.change(md("deux bis"));
    latency = 200;
    const saving = u.dialog.save();
    await wait(60);
    u.dialog.cancel();
    await wait(60);
    c.w.history.pushState({}, "", "/energy");
    await saving;
    await s.idle(400);
    verdict("annuler-lent-puis-partir", "Annuler pendant un enregistrement lent, puis changer de page : rien ne s'ouvre sur la nouvelle page", !u.dialog._params, { ouverte: u.dialog._params && u.config });
  }],
  ["recreer-introuvable", async () => {
    // la carte nomme déjà ce template, qui n'existe plus : sa config ne change pas
    const { s, u } = await page([DP("menu")], { autre: tpl("x") });
    await u.open();
    await u.create("menu");
    await u.save();
    verdict("recreer-introuvable", "Template introuvable recréé sous le même nom : le bouton Enregistrer de Home Assistant s'active, et le template est créé", !!s.templates().menu, { templates: Object.keys(s.templates()), bouton_actif: u.dialog.isDirtyState });
  }]
]);

run("Carte collée", [
  ["barre", async () => {
    const pasted = async (named) => {
      const p = await page();
      await p.u.newCard(DP(undefined, { paste: md("copiée") }));
      if (named) await p.u.create(NAME);
      return p;
    };
    const buttons = { Modifier: "ll-edit-card", Dupliquer: "ll-duplicate-card", Supprimer: "ll-delete-card", Copier: "ll-copy-card" };
    const act = async (named, label) => {
      const { s, c, u } = await pasted(named);
      const parent = u.dialog._params;
      const before = JSON.stringify([u.config, s.templates()]);
      const known = u.notices;
      await u.menu(0, buttons[label]);
      return u.dialog._params !== parent || JSON.stringify([u.config, s.templates()]) !== before || u.notices.some((x) => !known.includes(x)) || !!c.clipboard;
    };
    for (const label of ["Modifier", "Supprimer", "Copier"]) verdict("collee-" + label, "Carte collée, sans nom de template : " + label + " fait quelque chose, ou un message dit pourquoi", await act(false, label));
    verdict("collee-Dupliquer", "Même chose pour Dupliquer", await act(false, "Dupliquer"));
    verdict("collee-nommee-Copier", "Une fois le nom saisi : Copier fait quelque chose", await act(true, "Copier"));
    for (const label of ["Modifier", "Dupliquer", "Supprimer"]) verdict("collee-nommee-" + label, "Une fois le nom saisi : même chose pour " + label, await act(true, label));
  }]
]);

run("Fenêtre de Home Assistant", [
  ["enregistrer-masque", async () => {
    const { s, u, cards } = await page();
    await u.newCard();
    const before = u.saveHidden;
    u.dialog.holder.tab("visibility");
    await u.idle();
    u.dialog.holder.tab(null);
    await u.idle();
    const after = u.saveHidden;
    await u.dialog.save();
    await s.idle(60);
    verdict("accueil", "Écran d'accueil d'une nouvelle carte : Enregistrer est masqué", before, before);
    verdict("accueil-onglet", "... et le reste après un passage par l'onglet Visibilité", after && !cards().length, { masque: after, cartes: cards() });
  }],
  ["mode-code", async () => {
    const { s, u } = await page([DP("salon"), md("autre")]);
    await u.open();
    u.dialog.toggleMode();
    s.fail({ type: "frontend/set_system_data", key: "declutter_plus" });
    await u.duplicate(0);
    verdict("mode-code-erreur", "Mode code : une modification refusée par le serveur affiche l'erreur, et ne change rien", u.c.toasts.length === 1 && brief(s.templates().salon) === "SALON", { messages: u.c.toasts, template: brief(s.templates().salon) });
    u.c.toasts.length = 0;
    await u.copy(0);
    verdict("mode-code-copier", "Mode code : Copier dans l'aperçu annonce la copie", u.c.toasts.length > 0, u.c.toasts);
    await u.importSection(0);
    verdict("mode-code-importer", "Mode code : « Importer une section » annonce le résultat", u.c.toasts.length > 0, u.c.toasts);
    u.dialog.change({ type: DP().type }); // ligne « template: » effacée
    await u.idle();
    u.dialog.change(md("carte native")); // puis une autre carte
    await u.idle();
    verdict("mode-code-autre-carte", "Mode code : carte Declutter Plus remplacée par une autre, Enregistrer est là", !u.saveHidden, u.config);
  }],
  ["section-retour", async () => {
    const { s, c, u } = await page([DP("salon"), md("un")]);
    await u.open();
    await u.openSections();
    u.dialog.back();
    await c.closed();
    await s.idle(60);
    const left = u.sections;
    if (left) left.querySelector("button.item").click();
    await s.idle(60);
    verdict("section-retour", "« Importer une section » ouvert, touche Retour du téléphone : la fenêtre se ferme aussi, rien n'est importé",
      !left && brief(s.templates().salon) === "SALON", { fenetre: !!left, template: brief(s.templates().salon) });
  }],
  ["gestion-retour", async () => {
    const { s, c, u } = await page([DP("salon")]);
    await u.open();
    await u.manage();
    const opened = !!u.popup;
    u.dialog.back();
    await c.closed();
    await s.idle(60);
    verdict("gestion-retour", "Même chose pour « Gérer les templates »", opened && !u.popup, { ouverte: opened, reste: !!u.popup });
  }]
]);

run("Choix et propositions", [
  ["choisir", async () => {
    const { s, u } = await page([DP("salon")], { salon: grid("un", "deux"), autre: tpl("AUTRE") });
    await u.open();
    const seen = () => [u.saveHidden ? "sans Enregistrer" : "Enregistrer", u.preview.querySelectorAll(".dp-add").length + " boutons", u.bars.filter((x) => !x.hiddenOverlay).length + " barres"].join(", ");
    const before = seen();
    await u.click(/^Changer de template/);
    const picking = seen();
    await u.duplicate(0);
    await u.move(0, 1);
    const kept = brief(s.templates().salon);
    await u.click(/Retour/);
    verdict("choisir", "« Choisir un template » : ni Enregistrer ni boutons dans l'aperçu, rien ne se modifie ; tout revient avec Retour",
      picking === "sans Enregistrer, 0 boutons, 0 barres" && kept === "un+deux" && seen() === before && before === "Enregistrer, 2 boutons, 2 barres", { avant: before, choix: picking, template: kept, retour: seen() });
  }],
  ["plus-tard", async () => {
    const s = new Server({ system: lib({ salon: tpl("SALON") }) }).addDashboard("lovelace", { views: [view([DP("salon")])], decluttering_templates: { vieux: tpl("v") } });
    const c = await client(s);
    const u = await new User(c).open();
    const first = !!(await u.offer());
    await u.click(/^Plus tard/);
    const hidden = !(await u.offer());
    await u.edit(0, (x) => Object.assign(x, { content: "bis" }));
    const back = !(await u.offer());
    await u.save();
    await c.closed();
    await u.open();
    verdict("plus-tard", "« Plus tard » : proposition cachée, même après la modification d'une carte ; elle revient à l'ouverture suivante",
      first && hidden && back && !!(await u.offer()), { proposee: first, cachee: hidden, cachee_au_retour: back });
  }],
  ["galerie", async () => {
    const many = {};
    for (let i = 1; i <= 30; i++) many["t" + String(i).padStart(2, "0")] = tpl("carte " + i);
    const first = await page([], many);
    await first.u.newCard();
    await first.u.click(/^Utiliser un template/);
    const none = [...first.u.panel.querySelectorAll(".tile .none")].map((x) => x.textContent);
    verdict("miniatures", "30 templates : chacun a sa miniature, ou un message exact", !none.length, { sans_miniature: none.length, message: none[0] });

    // au-delà du nombre gardé en mémoire ; chaque miniature se construit quand elle est visible
    for (let i = 31; i <= 90; i++) many["t" + i] = tpl("carte " + i);
    const big = await page([DP("t01")], many);
    const observers = [];
    big.c.w.IntersectionObserver = class {
      constructor(seen) { observers.push(this); this.seen = seen; }
      observe(el) { this.el = el; }
      disconnect() { this.el = null; }
    };
    const look90 = async (root, selector) => {
      observers.forEach((o) => { if (o.el && o.el.isConnected) o.seen([{ isIntersecting: true, target: o.el }]); });
      await big.u.idle();
      const all = [...root.querySelectorAll(selector)];
      return { templates: all.length, vides: all.filter((x) => !x.querySelector(".scale").childElementCount).length };
    };
    await big.u.open();
    await big.u.manage();
    const managed = await look90(big.u.popup, ".tpl-row");
    await big.u.closeManage();
    await big.u.click(/^Changer de template/);
    const gallery = await look90(big.u.panel, ".tile");
    verdict("miniatures-90", "90 templates : aucune miniature vide, dans la galerie comme dans la gestion", gallery.templates === 90 && managed.templates === 90 && !gallery.vides && !managed.vides, { galerie: gallery, gestion: managed });

    const other = await page([DP("salon")], { salon: tpl("SALON"), elem: { element: { type: "state-icon", entity: "light.a" } } });
    await other.u.open();
    await other.u.click(/^Changer de template/);
    [...other.u.panel.querySelectorAll(".tile")].find((x) => /elem/.test(x.textContent)).click();
    await other.u.idle();
    const text = other.u.preview.textContent;
    verdict("autre-genre", "Template « element » choisi pour une carte : l'aperçu le dit, sans proposer d'y ajouter une carte", /est de type element/.test(text) && !other.u.preview.querySelector(".dp-add"), text);
  }],
  ["decluttering", async () => {
    const offered = async () => {
      const s = new Server({ system: lib({ salon: tpl("SALON") }) }).addDashboard("lovelace", { views: [view([DP("salon")])], decluttering_templates: { vieux: tpl("v") } });
      const u = await new User(await client(s)).open();
      await u.offer();
      return { s, u };
    };
    const a = await offered();
    a.s.fail({ type: "frontend/set_system_data", key: "declutter_plus" });
    await a.u.click(/^Copier/);
    verdict("copie-ratee", "Copie des templates decluttering-card ratée : la proposition reste, pour réessayer", a.u.notices.length > 0 && !!(await a.u.offer()), { messages: a.u.notices, proposition: await a.u.offer() });
    const b = await offered();
    b.s.fail({ type: "frontend/set_user_data", times: 5 });
    b.u.panel.querySelector("#decl-never").checked = true;
    await b.u.click(/^Plus tard/);
    verdict("ne-plus-demander-rate", "« Ne plus demander » non enregistré : un message le dit", b.u.notices.length > 0, b.u.notices);
    const d = await offered();
    await d.u.click(/^Copier/);
    verdict("copie", "Copie réussie : template ajouté et message", !!d.s.templates().vieux && d.u.notices.length > 0, { templates: Object.keys(d.s.templates()), messages: d.u.notices });
  }]
]);
