"use strict";
// Fenetres : cas ajoutes apres les corrections (couper, coller, imbrications, Bubble Card, piles, YAML)
const { until, idle, Server, client, clone, wait, verdict, run, md, view, DP_TYPE, DP, CARD0, CARD1, GRID, grid } = require("../simulated");
const make = (templates, cards) => new Server({ system: { declutter_plus: { version: 1, templates } } }).addDashboard("lovelace", { views: [view(cards)] });
const contents = (raw) => (raw && raw.card ? (raw.card.cards || [raw.card]).map((x) => x.content || x.template || x.type) : null);
const saved = (s) => s.dash.get("lovelace").config.views[0].sections[0].cards;
const inner = (dlg) => dlg.editor.inner || dlg.editor;
const said = (c, ed) => [...c.toasts, ed && ed._message && ed._message.text].filter(Boolean);

const TESTS = {
  couper: async () => {
    const s = make({ T: grid("a", "b") }, [DP("T")]);
    const c = await client(s);
    const dlg = await c.openCard(CARD0);
    const frames = [...dlg.preview._element.shadowRoot.querySelectorAll("hui-card-edit-mode")];
    const second = frames[1] || frames[0];
    c.fire(second, "ll-cut-card", { path: [0, 0, 1] });
    await until(() => contents(s.templates().T).join() === "a", 2500);
    await idle();
    verdict("couper", "« Couper » : carte dans le presse-papiers de HA, retiree du template, version d'avant dans la corbeille",
      contents(s.templates().T).join() === "a" && !!c.clipboard && c.clipboard.content === "b" && s.trash().some((i) => contents(i.raw).join() === "a,b"),
      { template: contents(s.templates().T), presse_papiers: c.clipboard, corbeille: s.trash().map((i) => contents(i.raw)), dit: said(c, dlg.editor), confirmations: c.confirms.length });
  },
  coller: async () => {
    const s = make({ T: grid("a", "b") }, [DP("T")]);
    const c = await client(s);
    c.setClipboard(md("collee"));
    const dlg = await c.openCard(CARD0);
    c.fire(dlg.preview._element.shadowRoot.querySelectorAll("hui-card-edit-mode")[0], "ll-paste-card", { path: [0, 0, 0] });
    await until(() => contents(s.templates().T).length === 3, 2500);
    await idle();
    verdict("coller", "« Coller » : la carte du presse-papiers est inseree juste apres la carte visee", contents(s.templates().T).join() === "a,collee,b", { template: contents(s.templates().T), dit: said(c, dlg.editor) });
  },
  "coller-vide": async () => {
    const s = make({ T: grid("a", "b") }, [DP("T")]);
    const c = await client(s);
    const dlg = await c.openCard(CARD0);
    c.fire(dlg.preview._element.shadowRoot.querySelectorAll("hui-card-edit-mode")[0], "ll-paste-card", { path: [0, 0, 0] });
    await until(() => said(c, dlg.editor).length, 1500);
    verdict("coller-vide", "« Coller » sans rien dans le presse-papiers : un message, rien d'ecrit", said(c, dlg.editor).length > 0 && contents(s.templates().T).join() === "a,b", { dit: said(c, dlg.editor) });
  },
  "coller-soi-meme": async () => {
    const s = make({ T: grid("a", "b") }, [DP("T")]);
    const c = await client(s);
    c.setClipboard(DP("T"));
    const dlg = await c.openCard(CARD0);
    const before = c.doc.createElement;
    let created = 0;
    c.doc.createElement = function (tag) {
      if (tag === DP_TYPE.slice(7) && ++created > 400) throw new Error("trop de cartes");
      return before.apply(c.doc, arguments);
    };
    c.fire(dlg.preview._element.shadowRoot.querySelectorAll("hui-card-edit-mode")[0], "ll-paste-card", { path: [0, 0, 0] });
    await until(() => contents(s.templates().T).length === 3, 1500);
    await wait(600);
    const texts = [];
    const visit = (n) => { if (n.classList && n.classList.contains("dp-error")) texts.push(n.textContent); if (n.shadowRoot) [...n.shadowRoot.children].forEach(visit); [...n.children].forEach(visit); };
    visit(dlg.preview);
    verdict("coller-soi-meme", "Coller dans un template une carte qui utilise ce meme template ne bloque pas la page", created < 60, { cartes_creees: created, affiche: [...new Set(texts)] });
  },
  imbrique: async () => {
    const s = make({ T: grid("a", DP("U")), U: grid("u1", "u2") }, [DP("T")]);
    const c = await client(s);
    const dlg = await c.openCard(CARD0);
    dlg.editor._previewAction("edit", { index: 1 }); // carte Declutter Plus du template
    await c.shown((x) => x.template === "U");
    await wait(60);
    dlg.editor._previewAction("edit", { index: 0 }); // carte du template U
    await c.shown("markdown");
    dlg.change(md("u1 modifiee"));
    await dlg.save();
    await c.shown((x) => x.template === "U");
    await wait(80);
    const back1 = dlg._params && dlg._cardConfig.template;
    await dlg.save();
    await c.shown((x) => x.template === "T");
    await wait(80);
    const back2 = dlg._params && dlg._cardConfig.template;
    dlg.cancel();
    await until(() => !dlg._params, 1500);
    await wait(100);
    verdict("imbrique", "Template dans un template : chaque fermeture revient a l'editeur d'avant, dans l'ordre", back1 === "U" && back2 === "T" && !dlg._params && contents(s.templates().U).join() === "u1 modifiee,u2" && contents(s.templates().T).join() === "a,U",
      { apres_1: back1, apres_2: back2, ferme: !dlg._params, U: contents(s.templates().U), T: contents(s.templates().T) });
  },
  "imbrique-echap": async () => {
    const s = make({ T: grid("a", DP("U")), U: grid("u1", "u2") }, [DP("T")]);
    const c = await client(s);
    const dlg = await c.openCard(CARD0);
    dlg.editor._previewAction("edit", { index: 1 });
    await c.shown((x) => x.template === "U");
    await wait(60);
    dlg.editor._previewAction("edit", { index: 0 });
    await c.shown("markdown");
    dlg.dismiss();
    await c.shown((x) => x.template === "U", 1500);
    await wait(80);
    const back1 = dlg._params && dlg._cardConfig.template;
    dlg.dismiss();
    await c.shown((x) => x.template === "T", 1500);
    await wait(80);
    const back2 = dlg._params && dlg._cardConfig.template;
    verdict("imbrique-echap", "Meme chose avec Echap", back1 === "U" && back2 === "T", { apres_1: back1, apres_2: back2 });
  },
  bubble: async () => {
    // pop-up Bubble Card : closeDialog remplace sur l'element, reouvre l'editeur de la pop-up
    const popup = { type: "custom:bubble-card", card_type: "pop-up", hash: "#x", cards: [DP("T")] };
    const s = make({ T: grid("a", "b") }, [popup]);
    const c = await client(s);
    const dlg = await c.openCard(CARD0);
    const parent = Object.assign({}, dlg._params, { cardConfig: popup });
    const original = dlg.closeDialog;
    let returned = 0;
    dlg.closeDialog = function () {
      dlg.closeDialog = original;
      delete dlg.closeDialog;
      const ok = original.apply(dlg, arguments);
      if (ok !== false) { returned++; dlg.showDialog(parent); }
      return ok;
    };
    await dlg.showDialog(Object.assign({}, parent, { cardConfig: DP("T"), saveCardConfig: async () => {} }));
    await until(() => dlg.editor._current(), 1500); // templates charges
    dlg.editor._previewAction("edit", { index: 0 });
    await c.shown("markdown");
    dlg.cancel();
    await c.shown((x) => x.template === "T", 1500);
    await wait(80);
    const back = dlg._params && (dlg._cardConfig.template || dlg._cardConfig.card_type);
    const early = returned;
    dlg.cancel();
    await c.shown((x) => x.card_type === "pop-up", 1500);
    verdict("bubble", "Dans une pop-up Bubble Card : retour a la carte Declutter Plus, puis a la pop-up", back === "T" && early === 0 && !!dlg._params && dlg._cardConfig.card_type === "pop-up", { apres_la_carte: back, apres_declutter_plus: dlg._params ? dlg._cardConfig.card_type || dlg._cardConfig.type : "ferme" });
  },
  "page-quittee": async () => {
    const s = make({ T: grid("a", "b") }, [DP("T"), { type: "tile", entity: "light.autre" }]);
    const c = await client(s);
    const dlg = await c.openCard(CARD0);
    dlg.editor._previewAction("edit", { index: 0 });
    await c.shown("markdown");
    c.w.history.pushState({}, "", "/energy");
    dlg._dialogClosed();
    await wait(400);
    const reopened = !!dlg._params;
    c.w.history.pushState({}, "", "/lovelace/0");
    c.opened.length = 0;
    await c.openCard(CARD1);
    const other = dlg._cardConfig && dlg._cardConfig.type;
    dlg.cancel();
    await wait(300);
    verdict("page-quittee", "Page quittee pendant l'edition d'une carte du template : rien ne se rouvre ailleurs, et la suite est normale", !reopened && other === "tile" && !dlg._params, { rouvert_sur_une_autre_page: reopened, ensuite: other, ferme: !dlg._params });
  },
  "pile-variable": async () => {
    const T = { card: { type: GRID, cards: [md("titre [[nom]]"), md("b")] }, default: [{ nom: "defaut" }] };
    const stack = { type: "vertical-stack", cards: [DP("T"), md("voisine")] };
    const s = make({ T }, [stack]);
    const c = await client(s);
    const dlg = await c.openCard(CARD0);
    const ed = inner(dlg);
    ed._changed ? ed._changed(DP("T", { variables: { nom: "Salon" } })) : c.fire(ed, "config-changed", { config: DP("T", { variables: { nom: "Salon" } }) });
    await wait(80);
    const before = clone(dlg._cardConfig);
    ed._previewAction("edit", { index: 1 });
    await c.shown("markdown");
    dlg.change(md("b modifiee"));
    await dlg.save();
    await until(() => dlg._params && dlg._cardConfig.type !== "markdown", 2500);
    await wait(700);
    const after = clone(dlg._cardConfig);
    await dlg.save();
    await until(() => !dlg._params, 2500);
    await idle();
    const card = saved(s)[0];
    verdict("pile-variable", "Carte dans une pile, variable changee puis carte du template modifiee : la pile et la variable sont gardees",
      card.type === "vertical-stack" && card.cards.length === 2 && !!card.cards[0].variables && card.cards[0].variables.nom === "Salon" && contents(s.templates().T)[1] === "b modifiee",
      { avant: before.cards && before.cards[0], rouverte: after, enregistree: card });
  },
  "pile-creation": async () => {
    const stack = { type: "vertical-stack", cards: [DP("", { paste: md("collee") }), md("voisine")] };
    const s = make({}, [stack]);
    const c = await client(s, { profile: "2026.10" });
    const dlg = await c.openCard(CARD0, { isNew: true });
    const ed = inner(dlg);
    const input = ed.shadowRoot.querySelector("input.text");
    input.value = "menu";
    input.dispatchEvent(new c.w.Event("input"));
    await idle();
    await dlg.save();
    await until(() => !dlg._params, 2500);
    await idle();
    verdict("pile-creation", "Creation par nom dans une carte placee dans une pile : Enregistrer cree le template", !!s.templates().menu && saved(s)[0].cards[0].template === "menu" && !("paste" in saved(s)[0].cards[0]), { templates: Object.keys(s.templates()), carte: saved(s)[0].cards[0] });
  },
  "annuler-garde": async () => {
    const T = { card: { type: GRID, cards: [md("titre [[nom]]"), md("b")] }, default: [{ nom: "defaut" }] };
    const s = make({ T }, [DP("T")]);
    const c = await client(s);
    const dlg = await c.openCard(CARD0);
    const next = DP("T", { variables: { nom: "Salon" } });
    dlg.change(next);
    dlg.editor._previewAction("edit", { index: 1 });
    await c.shown("markdown");
    dlg.cancel(); // rien change dans la carte du template
    await c.shown(DP_TYPE, 2500);
    await wait(700);
    const active = dlg.isDirtyState;
    const vars = dlg._cardConfig && dlg._cardConfig.variables;
    await dlg.save();
    await until(() => !dlg._params, 2500);
    await idle();
    verdict("annuler-garde", "Variable changee, carte du template ouverte puis annulee : la variable reste et Enregistrer est actif", active && !!vars && vars.nom === "Salon" && !!saved(s)[0].variables, { enregistrer_actif: active, affichee: vars, enregistree: saved(s)[0] });
  },
  "suggestion": async () => {
    const s = make({ T: grid("a") }, [DP("T")]);
    const c = await client(s);
    const dlg = await c.openCard(CARD0);
    dlg.editor._previewAction("add", {});
    await until(() => c.picker() && c.picker()._open, 1500);
    if (!c.picker()) { verdict("suggestion", "Suggestion du selecteur", false, "selecteur absent"); return; }
    await c.picker().suggest(md("suggeree"));
    await until(() => !c.picker()._params, 1500);
    await wait(100);
    await c.shown(DP_TYPE, 2500);
    const first = contents(s.templates().T).join();
    dlg.editor._previewAction("add", {});
    await until(() => c.picker()._open, 1500);
    s.fail({ type: "frontend/set_system_data", key: "declutter_plus" });
    c.toasts.length = 0;
    await c.picker().suggest(md("ratee")).catch(() => {});
    await wait(100);
    const toast = c.toasts.join();
    verdict("suggestion", "Suggestion du selecteur : ajoutee ; en cas d'echec, l'erreur est affichee et rien n'est ajoute", first === "a,suggeree" && !!toast && contents(s.templates().T).join() === "a,suggeree", { template: contents(s.templates().T), message: toast });
  },
  "ajout-annule": async () => {
    const s = make({ T: grid("a") }, [DP("T"), { type: "tile", entity: "light.autre" }]);
    const c = await client(s);
    const dlg = await c.openCard(CARD0);
    dlg.editor._previewAction("add", {});
    await until(() => c.picker() && c.picker()._open, 1500);
    c.picker().closeDialog(); // selecteur ferme sans choisir
    await wait(120);
    const still = dlg._params && dlg._cardConfig.template;
    dlg.cancel();
    await until(() => !dlg._params, 1500);
    await wait(100);
    const closed = !dlg._params;
    await c.openCard(CARD1);
    verdict("ajout-annule", "Selecteur ferme sans choisir : la carte Declutter Plus reste, puis tout se ferme normalement", still === "T" && closed && dlg._cardConfig.type === "tile", { encore_ouverte: still, ferme: closed });
  },
  "yaml-pile": async () => {
    const stack = { type: "vertical-stack", cards: [DP(undefined, { paste: md("collee") }), md("voisine")] };
    delete stack.cards[0].template;
    const s = make({}, [stack]);
    const c = await client(s);
    const dlg = await c.openCard(CARD0);
    dlg.toggleMode();
    await wait(80);
    const dpCard = dlg.preview._element.children[0]._element;
    dpCard.shadowRoot.querySelector(".dp-add").click();
    await until(() => dlg._cardConfig.cards && dlg._cardConfig.cards[0].template, 2500);
    await wait(150);
    verdict("yaml-pile", "Mode YAML, carte dans une pile : « Enregistrer comme template » relie la bonne carte et met le code a jour",
      dlg._cardConfig.type === "vertical-stack" && !!dlg._cardConfig.cards[0].template && dlg._cardConfig.cards.length === 2 && !!dlg.yaml.shown.cards[0].template, { carte: dlg._cardConfig, code: dlg.yaml.shown });
  },
  "titre-apercu": async () => {
    const T = { card: { type: "vertical-stack", title: "Mon titre", cards: [md("a"), md("b"), md("c")] } };
    const s = make({ T }, [DP("T")]);
    const c = await client(s);
    const dlg = await c.openCard(CARD0);
    const root = dlg.preview._element.shadowRoot;
    const title = root.querySelector(".dp-title");
    dlg.editor._previewAction("move", { index: 2, to: 0 });
    await until(() => contents(s.templates().T).join() === "c,a,b", 2000);
    await idle();
    verdict("titre-apercu", "Titre d'une pile : affiche dans l'apercu, garde apres deplacement d'une carte (indices justes)", !!title && title.textContent === "Mon titre" && contents(s.templates().T).join() === "c,a,b" && s.templates().T.card.title === "Mon titre", { titre: title && title.textContent, ordre: contents(s.templates().T), titre_garde: s.templates().T.card.title });
  }
};
const only = process.argv[2] ? process.argv[2].split(",") : Object.keys(TESTS);
run("Fenetres, suite", only.map((id) => [id, TESTS[id]]));
