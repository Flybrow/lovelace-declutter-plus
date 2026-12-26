"use strict";
const { idle, until, Server, client, clone, wait, verdict, run, md, view, same, GRID } = require("../simulated");
const { spawnSync } = require("child_process");

if (process.argv[2] === "bombe") {
  // processus separe : memoire et duree limitees par le parent
  (async () => {
    const c = await client(new Server().addDashboard("lovelace", { views: [] }));
    const start = Date.now();
    try {
      c.dp.resolveVariables({ a: "[[a]] [[a]]" }, {});
      console.log("termine en " + (Date.now() - start) + " ms");
    } catch (e) {
      console.log("exception apres " + (Date.now() - start) + " ms : " + e.message);
    }
    process.exit(0);
  })();
} else {
  const s = new Server({ system: { declutter_plus: { version: 1, templates: {} } } }).addDashboard("lovelace", { views: [view([])] });
  let dp;
  const edit = (raw, given, index, change) => {
    const ed = dp.draftFromTemplate("T", { raw: clone(raw), scope: "shared" }, given);
    const card = clone(dp.draftCards(ed)[index]);
    change(card);
    dp.replaceDraftCard(ed, index, card);
    return clone(dp.draftToRaw(ed));
  };
  const render = (raw, given) => clone(dp.renderTemplate(dp.normalizeTemplate(raw), given || {}).config);

  run("Variables et cartes du template", [
    ["init", async () => { dp = (await client(s)).dp; }],
    ["temoins", async () => {
      const raw = { default: { entity: "light.a", name: "[[entity]]", n: 5 }, card: { type: "tile", entity: "[[entity]]", name: "[[name]] !", size: "[[n]]", opts: "[[obj]]" } };
      const out = render(raw, { entity: "light.b", obj: { x: [1] } });
      verdict("substitution", "Types gardes, defaut utilisant une autre variable, texte insere (temoin)", same(out, { type: "tile", entity: "light.b", name: "light.b !", size: 5, opts: { x: [1] } }), out);
      const kept = edit({ default: { e: "light.a" }, card: { type: "tile", entity: "[[e]]" } }, {}, 0, (x) => { x.name = "Salon"; });
      verdict("edition-simple", "Modifier un autre reglage garde la variable (temoin)", kept.card.entity === "[[e]]" && kept.default.e === "light.a" && kept.card.name === "Salon", kept);
    }],
    ["ligne-retiree", async () => {
      const raw = { card: { type: "entities", entities: ["[[lampe]]", "light.b", "light.c"] } };
      const out = edit(raw, { lampe: "light.a" }, 0, (x) => { x.entities.splice(0, 1); });
      const shown = render(out, { lampe: "light.a" }).entities;
      verdict("ligne-retiree", "Retirer la 1re ligne d'une liste (liee a une variable) affiche [light.b, light.c]", same(shown, ["light.b", "light.c"]), { affiche: shown, template: out.card.entities });
      const raw2 = { default: { lampe: "light.a" }, card: { type: "entities", entities: ["[[lampe]]", "light.b", "light.c"] } };
      const out2 = edit(raw2, {}, 0, (x) => { x.entities.push(x.entities.shift()); });
      const other = render(out2, { lampe: "light.cuisine" }).entities;
      verdict("ligne-deplacee", "Deplacer la 1re ligne a la fin : une autre carte (lampe = light.cuisine) affiche [light.b, light.c, light.cuisine]", same(other, ["light.b", "light.c", "light.cuisine"]), { affiche: other, template: out2.card.entities, defaut: out2.default });
    }],
    ["dupliquer-carte", async () => {
      const server = new Server({ system: { declutter_plus: { version: 1, templates: { T: { default: { e: "light.a" }, card: { type: GRID, cards: [{ type: "tile", entity: "[[e]]" }] } } } } } })
        .addDashboard("lovelace", { views: [view([{ type: "custom:declutter-plus-card", template: "T", variables: { e: "light.b" } }])] });
      const c = await client(server);
      const ed = await c.editor({ template: "T", variables: { e: "light.b" } });
      ed._previewAction("duplicate", { index: 0 });
      await idle();
      const raw = server.templates().T;
      verdict("dupliquer-carte", "Dupliquer une carte du template garde sa variable (carte avec e = light.b)", raw.card.cards[1].entity === "[[e]]",
        { template: raw.card.cards.map((x) => x.entity), affiche: render(raw, { e: "light.b" }).cards.map((x) => x.entity) });
    }],
    ["variable-deux-fois", async () => {
      const T = { default: { e: "light.a" }, card: { type: GRID, cards: [{ type: "tile", entity: "[[e]]" }, { type: "button", entity: "[[e]]" }] } };
      const through = async (raw, variables, index, entity, answers) => {
        const server = new Server({ system: { declutter_plus: { version: 1, templates: { T: clone(raw) } } } })
          .addDashboard("lovelace", { views: [view([Object.assign({ type: "custom:declutter-plus-card", template: "T" }, variables ? { variables } : null)])] });
        const c = await client(server);
        c.answers.push(...(answers || []));
        const dlg = await c.openCard(["views", 0, "sections", 0, "cards", 0]);
        await until(() => dlg.editor._current(), 1500);
        dlg.editor._previewAction("edit", { index });
        await c.shown((x) => x.type === "tile" || x.type === "button");
        dlg.change(Object.assign({}, dlg._cardConfig, { entity }));
        await dlg.save();
        await c.shown("custom:declutter-plus-card", 2500);
        await wait(1300);
        const card = clone(dlg._cardConfig);
        const raw2 = clone(server.templates().T);
        return { affiche: clone(render(raw2, card.variables).cards || [render(raw2, card.variables)]).map((x) => x.entity), template: raw2, carte: card.variables || null, questions: c.confirms, messages: c.toasts };
      };
      const X = { default: { e: "light.a" }, card: { type: GRID, cards: [{ type: "tile", entity: "[[e]]" }, { type: "button", name: "Lampe [[e]]" }] } };
      const Y = { default: { e: "light.a", n: "[[e]]" }, card: { type: "tile", entity: "[[e]]", name: "[[n]]" } };
      const Z = { default: { e: "light.a", f: "light.f" }, card: { type: GRID, cards: [{ type: "tile", entity: "[[e]]" }, { type: "button", entity: "[[f]]" }] } };
      const cas = {
        all: through(T, null, 1, "light.nouvelle", [true]),
        one: through(T, null, 1, "light.nouvelle", [false]),
        none: through({ card: { type: "tile", entity: "[[e]]" } }, { e: "light.a" }, 0, "light.nouvelle"),
        same2: through(T, null, 0, "light.a"),
        text: through(X, null, 0, "light.nouvelle", [true]),
        text2: through(X, null, 0, "light.nouvelle", [false]),
        viaDefaut: through(Y, null, 0, "light.nouvelle", [false]),
        typed: through(T, null, 1, "[[e]]"),
        other: through(Z, null, 1, "[[e]]"),
      };
      const all = await cas.all;
      verdict("variable-deux-fois", "Variable utilisee par 2 cartes : changer l'entite de la 2e carte, « partout »", all.affiche.join() === "light.nouvelle,light.nouvelle" && all.questions.length === 1 && all.template.default.e === "light.nouvelle", all);
      const one = await cas.one;
      verdict("variable-seulement-ici", "Meme chose, « seulement ce reglage » : la 1re carte garde la variable et sa valeur", one.affiche.join() === "light.a,light.nouvelle" && one.template.card.cards[0].entity === "[[e]]" && one.template.default.e === "light.a", one);
      const none = await cas.none;
      verdict("variable-sans-defaut", "Variable sans defaut : changer l'entite dans l'editeur change la valeur de cette carte, pas le template", none.affiche[0] === "light.nouvelle" && none.carte.e === "light.nouvelle" && !none.template.default && none.questions.length === 0, none);
      const same2 = await cas.same2;
      verdict("variable-inchangee", "Enregistrer sans rien changer : aucune question, template identique", same2.questions.length === 0 && JSON.stringify(same2.template.card) === JSON.stringify(T.card) && same2.template.default.e === "light.a", { questions: same2.questions, defaut: same2.template.default });

      // variable citee aussi dans un texte, ou par une autre variable
      const names = (r) => clone(render(r.template, r.carte || {})).cards.map((x) => x.name || x.entity);
      const text = await cas.text;
      verdict("variable-texte-partout", "Variable citee aussi dans un texte, « partout » : question posee, le texte suit", text.questions.length === 1 && names(text).join() === "light.nouvelle,Lampe light.nouvelle", { questions: text.questions.length, affiche: names(text) });
      const text2 = await cas.text2;
      verdict("variable-texte-ici", "Meme chose, « seulement ce reglage » : le texte garde son ancienne valeur", text2.questions.length === 1 && names(text2).join() === "light.nouvelle,Lampe light.a", { questions: text2.questions.length, affiche: names(text2), defaut: text2.template.default });
      const viaDefaut = await cas.viaDefaut;
      const shownY = render(viaDefaut.template, {});
      verdict("variable-par-defaut-ici", "Variable citee par la valeur par defaut d'une autre, « seulement ce reglage »", viaDefaut.questions.length === 1 && shownY.entity === "light.nouvelle" && shownY.name === "light.a", { questions: viaDefaut.questions.length, affiche: shownY });

      // [[variable]] saisie dans un reglage deja lie
      const typed = await cas.typed;
      verdict("variable-ressaisie", "Ressaisir [[e]] dans un reglage deja lie a e : template identique, aucune question", typed.questions.length === 0 && JSON.stringify(typed.template.card) === JSON.stringify(T.card) && typed.template.default.e === "light.a", { questions: typed.questions, template: typed.template });
      const other = await cas.other;
      verdict("variable-remplacee", "Saisir [[e]] dans un reglage lie a f : il suit e, f est retiree et nommee", other.questions.length === 0 && other.template.card.cards[1].entity === "[[e]]" && same(other.template.default, { e: "light.a" }) && other.affiche.join() === "light.a,light.a" && other.messages.some((m) => /: f\.$/.test(m)), { template: other.template, messages: other.messages });
    }],
    ["titre-stack", async () => {
      const raw = { card: { type: "vertical-stack", title: "Salon", cards: [md("a"), md("b")] } };
      const ed = dp.draftFromTemplate("T", { raw, scope: "legacy" }, {});
      dp.moveDraftCard(ed, 0, 1);
      const out = clone(dp.draftToRaw(ed));
      const c = await client(new Server({ system: { declutter_plus: { version: 1, templates: { T: out } } } }).addDashboard("lovelace", { views: [] }));
      const card = await c.place({ template: "T" });
      const grid = card._element.shadowRoot.querySelector("declutter-plus-grid");
      verdict("titre-stack", "Le titre d'un vertical-stack reste affiche apres conversion en grille", grid.shadowRoot.textContent.includes("Salon"), { type: out.card.type, titre_dans_config: out.card.title });
    }],
    ["grille-options", async () => {
      const raw = { fields: { largeur: { label: "Largeur", selector: { number: {} } } }, grid_options: { columns: "[[largeur]]" }, card: { type: "tile", entity: "light.a" } };
      const out = edit(raw, {}, 0, (x) => { x.name = "x"; });
      verdict("champ-grid-options", "Une variable utilisee seulement dans grid_options garde son champ apres modification", !!(out.fields && out.fields.largeur), { fields: out.fields || null });
    }],
    ["visibilite-collee", async () => {
      const server = new Server({ system: { declutter_plus: { version: 1, templates: {} } } }).addDashboard("lovelace", { views: [view([])] });
      const c = await client(server);
      const paste = { type: "tile", entity: "light.a", visibility: [{ condition: "state", entity: "sun.sun", state: "above_horizon" }] };
      const ed = await c.editor({ paste });
      ed._previewAction("paste", {});
      await idle();
      const viaBouton = Object.values(server.templates())[0];
      await ed._createFromDraft({ name: "par_nom", paste }, []);
      await idle();
      verdict("visibilite-collee", "« Enregistrer comme template » garde les conditions de visibilite, comme la creation par nom",
        !!viaBouton.card.visibility === !!server.templates().par_nom.card.cards[0].visibility, { bouton_aperçu: !!viaBouton.card.visibility, creation_par_nom: !!server.templates().par_nom.card.cards[0].visibility });
    }],
    ["bombe", async () => {
      const r = spawnSync(process.execPath, ["--max-old-space-size=600", __filename, "bombe"], { timeout: 20000, encoding: "utf8" });
      const out = (r.stdout || "").trim().split("\n").pop();
      const text = r.error ? "bloque plus de 20 s" : r.status !== 0 ? "processus arrete (memoire epuisee)" : out;
      verdict("variable-boucle", "Un defaut qui se cite deux fois (« [[a]] [[a]] ») ne bloque pas la page", /^termine/.test(out) && !r.error && r.status === 0, text);
    }]
  ]);
}
