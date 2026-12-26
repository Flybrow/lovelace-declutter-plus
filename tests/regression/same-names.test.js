"use strict";
// Un template créé, copié, importé ou restauré porte le nom d'un autre : un original
// decluttering-card qu'affiche un autre dashboard, ou la version d'une bibliothèque. Une question
// est posée quand des cartes afficheraient autre chose, et seulement dans ce cas ; un nom choisi par
// l'extension n'est jamais déjà pris.
const { Server, client, User, run, verdict, DP, GRID, CARD1, md, tpl, grid, view, lib, shows, brief, until } = require("../simulated");

const decl = (templates) => ({ decluttering_templates: templates });
const own = (templates) => ({ declutter_plus_templates: templates });
const SKIP = { declutter_plus_prefs: { skip_decluttering_import: true } }; // « Ne plus demander »
const names = (s) => Object.keys(s.templates()).sort().join();
const asksFor = (u, dashboard) => u.c.confirms.some((x) => x.startsWith("Des cartes affichent un autre template du même nom") && x.includes(dashboard));

run("Même nom qu'un autre template", [
  ["contenu", async () => {
    // « autre » affiche son original « tile » dans un template « boite », jamais directement
    const boite = { card: { type: GRID, cards: [md("boîte"), DP("tile")] } };
    for (const [place, system, extra] of [["1x", {}, own({ boite })], ["systeme", { boite }, {}]]) {
      const make = async (originals) => {
        const s = new Server({ system: lib(Object.assign({ A: tpl("A") }, system)) })
          .addDashboard("lovelace", Object.assign({ views: [view([DP("A")])] }, originals))
          .addDashboard("autre", Object.assign({ views: [view([DP("boite")])] }, decl({ tile: tpl("original") }), extra));
        return { s, u: await new User(await client(s)).open() };
      };
      const copied = await make(decl({ tile: tpl("d'ici") }));
      await copied.u.offer();
      await copied.u.click(/^Copier/);
      const after = await shows(copied.s, "autre");
      verdict("contenu-copier-" + place, "Proposition acceptée, un autre dashboard affiche un original du même nom dans un autre template (" + place + ") : il ne change pas, sans question à poser",
        after.join() === "boîte+original" && !copied.u.c.confirms.length, { autre: after, templates: names(copied.s), questions: copied.u.c.confirms });
      const seen = [];
      for (const answer of [true, false]) for (const way of ["importer", "créer"]) {
        const { s, u } = await make({});
        if (way === "importer") {
          await u.manage();
          u.c.answers.push(answer);
          await u.importFile({ tile: tpl("neuf") });
        } else {
          await u.cancel();
          await u.newCard();
          await u.create("tile");
          u.c.answers.push(answer);
          if (answer) await u.add(md("neuf"));
          else await u.dialog.save();
          await u.idle();
        }
        seen.push({ way, answer, question: asksFor(u, "autre"), autre: (await shows(s, "autre")).join(), cree: !!s.templates().tile });
      }
      verdict("contenu-question-" + place, "Même chose pour un template importé ou créé sous ce nom : la question est posée, et refuser ne change rien",
        seen.every((x) => x.question && x.cree === x.answer && x.autre === (x.answer ? "boîte+neuf" : "boîte+original")), seen);
    }
  }],
  ["nom-automatique", async () => {
    // « Enregistrer comme template » : le nom proposé vient du type de la carte
    const pasted = { type: "custom:declutter-plus-card", template: "", paste: { type: "tile", entity: "light.a" } };
    const seen = [];
    for (const skip of [false, true]) for (const place of ["seule", "onglet ouvert", "autre onglet"]) {
      const stack = place !== "seule";
      const s = new Server({ system: lib({ A: grid("A") }) })
        .addDashboard("lovelace", { views: [view([DP("A"), stack ? { type: "vertical-stack", cards: [DP("A"), pasted] } : pasted])] })
        .addDashboard("autre", Object.assign({ views: [view([DP("tile")])] }, decl({ tile: tpl("original") })));
      if (skip) s.users.u1 = SKIP;
      const u = await new User(await client(s), CARD1).open();
      if (stack) {
        await u.tab(place === "autre onglet" ? 0 : 1);
        u.at = 1;
      }
      (await until(() => [...u.preview.querySelectorAll("button")].find((x) => /Enregistrer comme template/.test(x.textContent)), 3000)).click();
      await u.idle();
      await s.idle(60);
      await u.save();
      seen.push({ skip, place, templates: names(s), autre: (await shows(s, "autre")).join(), questions: u.c.confirms.length });
    }
    verdict("nom-automatique-carte", "« Enregistrer comme template » : le nom choisi n'est pas celui d'un original d'un autre dashboard, avec ou sans « Ne plus demander »",
      seen.every((x) => x.templates === "A,tile_2" && x.autre === "original" && !x.questions), seen);

    // copie et import sous un nouveau nom
    const s = new Server({ system: lib({ T: tpl("t") }) })
      .addDashboard("lovelace", { views: [view([DP("T")])] })
      .addDashboard("autre", Object.assign({ views: [view([DP("T_copy"), DP("T_import")])] }, decl({ T_copy: tpl("copie d'origine"), T_import: tpl("import d'origine") })));
    s.users.u1 = SKIP;
    const u = await new User(await client(s)).open();
    await u.manage();
    await u.duplicateTemplate("T");
    u.c.answers.push(false);
    await u.importFile({ T: tpl("autre t") });
    const after = await shows(s, "autre");
    verdict("nom-automatique-copie", "Même chose pour un template dupliqué, ou importé sous un nouveau nom", after.join() === "copie d'origine,import d'origine" && names(s) === "T,T_copy_2,T_import_2", { autre: after, templates: names(s), questions: u.c.confirms });
  }],
  ["restaurer", async () => {
    const item = { id: "x1", batch: "b1", name: "tile", library: "declutter-plus", raw: tpl("ancien"), reason: "deleted", at: new Date().toISOString() };
    const seen = [];
    for (const answer of [true, false]) {
      const s = new Server({ system: Object.assign(lib({ A: tpl("A") }), { declutter_plus_trash: { version: 1, items: [item] } }) })
        .addDashboard("lovelace", { views: [view([DP("A")])] })
        .addDashboard("autre", Object.assign({ views: [view([DP("tile")])] }, decl({ tile: tpl("original") })));
      const u = await new User(await client(s)).open();
      await u.manage();
      u.c.answers.push(answer);
      await u.restore(0);
      seen.push({ answer, question: asksFor(u, "autre"), autre: (await shows(s, "autre")).join(), corbeille: s.trash().length, messages: u.notices });
    }
    verdict("restaurer", "Template restauré alors qu'un autre dashboard affiche un original du même nom : la question est posée ; refuser le laisse dans la corbeille",
      seen.every((x) => x.question && x.autre === (x.answer ? "ancien" : "original") && x.corbeille === (x.answer ? 0 : 1)), seen);
  }],
  ["bibliotheque-1x", async () => {
    // bibliothèque encore stockée dans le dashboard « ancien » : enregistré là, « tile » y prend la place de
    // celui que ses cartes affichent, quelle que soit la bibliothèque qu'elles nomment
    const cards = {
      "bibliothèque principale": [DP("tile"), "système"],
      "autre bibliothèque": [DP("tile", { library: "foo" }), "foo"],
      "dans un template": [DP("boite"), "boîte+foo"],
      "pas affiché": [DP("A"), "A"]
    };
    const seen = {};
    const wanted = {};
    for (const [where, [card, shown]] of Object.entries(cards)) for (const way of ["modifier l'original", "importer"]) for (const path of ["autre", "ancien"]) for (const answer of [true, false]) {
      const main = where === "bibliothèque principale";
      if (main && way === "importer") continue; // autre question : le remplacer ou l'importer sous un nouveau nom
      const boite = { card: { type: GRID, cards: [md("boîte"), DP("tile", { library: "foo" })] } };
      const system = lib(Object.assign({ A: tpl("A"), boite }, main ? { tile: tpl("système") } : {}));
      const s = new Server({ system: Object.assign(system, { declutter_plus_foo: { version: 1, templates: { tile: tpl("foo") } } }) });
      const opened = DP("Z", { library: "ancien" });
      const original = way === "importer" ? {} : decl({ tile: tpl("original") });
      s.addDashboard("ancien", Object.assign({ views: [view([opened, card])] }, own({ Z: tpl("z") }), path === "ancien" ? original : {}));
      s.addDashboard("autre", Object.assign({ views: [view([opened])] }, path === "autre" ? original : {}));
      s.users.u1 = SKIP;
      const u = await new User(await client(s, { urlPath: path })).open();
      await u.manage();
      u.c.answers.push(answer);
      if (way === "importer") await u.importFile({ tile: tpl("neuf") });
      else await u.rename("tile", "tile", "ma description");
      const id = [where, way, "depuis " + path, answer ? "oui" : "non"].join(", ");
      const asked = where !== "pas affiché";
      const now = way === "importer" ? "neuf" : "original";
      seen[id] = [asksFor(u, "ancien"), u.c.confirms.length, (await shows(s, "ancien")).join(), "tile" in s.own("ancien")];
      wanted[id] = [asked, asked ? 1 : 0, "z," + (asked && answer ? shown.replace(/système|foo/, now) : shown), answer || !asked];
    }
    verdict("bibliotheque-1x", "Template enregistré dans une bibliothèque 1.x, dont le dashboard affiche un autre template du même nom : la question est posée, et refuser ne change rien",
      JSON.stringify(seen) === JSON.stringify(wanted), Object.fromEntries(Object.keys(seen).filter((id) => String(seen[id]) !== String(wanted[id])).map((id) => [id, { vu: seen[id], voulu: wanted[id] }])));
  }],
  ["deplacer-ailleurs", async () => {
    // carte d'une bibliothèque 1.x stockée ailleurs : l'original de ce dashboard va dans la principale, qui en a
    // déjà un autre du même nom
    const seen = [];
    for (const answer of [true, false]) {
      const s = new Server({ system: lib({ tile: tpl("système") }) })
        .addDashboard("ancien", Object.assign({ views: [view([DP("Z")])] }, own({ Z: tpl("z") })))
        .addDashboard("autre", { views: [view([DP("tile")])] })
        .addDashboard("ici", Object.assign({ views: [view([DP("Z", { library: "ancien" })])] }, decl({ tile: tpl("original") })));
      s.users.u1 = SKIP;
      const u = await new User(await client(s, { urlPath: "ici" })).open();
      await u.manage();
      await u.unfold("tile");
      u.c.answers.push(answer);
      await u.click(/^Déplacer vers le stockage/);
      seen.push([u.c.confirms.map((x) => /^Un autre template nommé « tile » existe déjà/.test(x)).join(), (await shows(s, "autre")).join(), s.trash().map((x) => brief(x.raw)).join()]);
    }
    verdict("deplacer-ailleurs", "Original déplacé dans une bibliothèque qui a déjà un autre template du même nom : la question dit qu'il existe déjà, et l'ancien va dans la corbeille",
      JSON.stringify(seen) === JSON.stringify([["true", "original", "système"], ["true", "système", ""]]), seen);
  }],
  ["lecture-ratee", async () => {
    // « autre » n'a pas pu être lu à l'ouverture ; il peut l'être au moment du renommage
    const s = new Server({ system: lib({ A: grid("A") }) })
      .addDashboard("lovelace", { views: [view([DP("A")])] })
      .addDashboard("autre", Object.assign({ views: [view([DP("tile")])] }, decl({ tile: tpl("original") })));
    const c = await client(s);
    s.fail({ type: "lovelace/config", url_path: "autre", times: 1 });
    const u = await new User(c).open();
    await u.manage();
    c.answers.push(true, false); // renommer : oui ; remplacer dans l'autre dashboard : non
    await u.rename("A", "tile");
    verdict("lecture-ratee", "Template renommé comme un original d'un dashboard illisible à l'ouverture : il est relu, et la question est posée", asksFor(u, "autre") && names(s) === "A" && (await shows(s, "autre")).join() === "original", { questions: c.confirms, templates: names(s) });
  }],
  ["questions-inutiles", async () => {
    // T reste dans « ici » (1.x utilisé ailleurs) : l'original de « autre » n'est pas concerné
    const s = new Server({ system: lib({}) })
      .addDashboard("ici", Object.assign({ views: [view([DP("T")])] }, own({ T: tpl("à moi") })))
      .addDashboard("tiers", { views: [view([DP("T", { library: "ici" })])] })
      .addDashboard("autre", Object.assign({ views: [view([DP("T")])] }, decl({ T: tpl("original") })));
    const u = await new User(await client(s, { urlPath: "ici" })).open();
    await u.manage();
    await u.importFile({ T: tpl("importé") });
    verdict("questions-inutiles-import", "Import qui remplace un template 1.x resté dans son dashboard : pas de question sur l'original d'un autre dashboard, qui ne change pas",
      u.c.confirms.length === 1 && !asksFor(u, "autre") && (await shows(s, "autre")).join() === "original" && (await shows(s, "tiers")).join() === "importé", { questions: u.c.confirms, messages: u.notices });
    // originaux identiques sur les deux dashboards, avec une variable sans défaut
    const original = () => decl({ tile: { card: { type: "tile", entity: "[[entity]]", name: "[[nom]]" }, default: [{ nom: "Lampe" }] } });
    const seen = [];
    for (const act of ["déplacer", "décrire"]) {
      const s2 = new Server({ system: lib({}) })
        .addDashboard("lovelace", Object.assign({ views: [view([DP("tile", { variables: { entity: "light.a" } })])] }, original()))
        .addDashboard("autre", Object.assign({ views: [view([DP("tile", { variables: { entity: "light.b" } })])] }, original()));
      s2.users.u1 = SKIP;
      const u2 = await new User(await client(s2)).open();
      await u2.manage();
      if (act === "décrire") await u2.rename("tile", "tile", "ma description");
      else {
        await u2.unfold("tile");
        await u2.click(/^Déplacer/);
      }
      seen.push({ act, questions: u2.c.confirms, templates: names(s2) });
    }
    verdict("questions-inutiles-identiques", "Original à variables, identique sur un autre dashboard, déplacé ou décrit : rien n'y changera, pas de question", seen.every((x) => !x.questions.length && x.templates === "tile"), seen);
  }],
  ["import-identique", async () => {
    // le T du fichier est celui de ce dashboard (1.x), mais pas celui du stockage système
    const seen = [];
    for (const answer of [true, false]) {
      const s = new Server({ system: lib({ T: tpl("système") }) })
        .addDashboard("ici", Object.assign({ views: [view([DP("T")])] }, own({ T: tpl("à moi") })))
        .addDashboard("autre", { views: [view([DP("T")])] });
      const u = await new User(await client(s, { urlPath: "ici" })).open();
      await u.manage();
      u.c.answers.push(answer);
      await u.importFile({ T: tpl("à moi") });
      seen.push({ answer, questions: u.c.confirms.length, ici: (await shows(s, "ici")).join(), autre: (await shows(s, "autre")).join(), corbeille: s.trash().map((x) => brief(x.raw)).join() });
    }
    const wanted = [["à moi", "à moi", "système"], ["à moi", "système", ""]];
    verdict("import-identique", "Fichier identique au template 1.x de ce dashboard, mais qui remplacerait celui du stockage système : la question est posée, et sa version va dans la corbeille",
      seen.every((x, i) => x.questions === 1 && [x.ici, x.autre, x.corbeille].join() === wanted[i].join()), seen);
  }]
]);
