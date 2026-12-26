"use strict";
// Carte Declutter Plus dans un template, variables qui suivent leur ligne, glisser-déposer
const { DP, md, grid } = require("../../simulated/fixtures");

module.exports = {
  setup: () => ({
    templates: {
      L: { card: { type: "entities", entities: ["light.salon", "[[e]]", "light.chambre"] }, default: { e: "light.cuisine" } },
      T: grid("a", DP("U")), U: grid("u1", "u2"),
      P: { card: { type: "vertical-stack", title: "Titre", cards: [md("p1"), md("p2"), md("p3")] } },
      O: grid(DP("N", { variables: { nom: "[[titre]]" } }), "Titre : [[titre]]"), N: { default: { nom: "?", mot: "Bonjour" }, card: md("[[mot]] [[nom]]") }
    },
    cards: [DP("L"), DP("T"), DP("P"), DP("O", { variables: { titre: "Salon" } }), DP("O", { variables: { titre: "Cuisine" } })]
  }),
  async run(x, check) {
    const { p } = x;
    await x.ready();
    await check.step("ligne-retiree", async () => {
      await x.open(0);
      await x.dp("L");
      await x.edit(0);
      await x.editor(`c.type === "entities"`);
      await x.wait(500);
      await p.click(`__q(".remove-icon, ha-icon-button.remove", __dlg()).filter(__visible)[0]`);
      await x.wait(500);
      await x.save();
      await x.dp("L");
      const { card, default: vars } = x.templates().L;
      const rows = (card.cards ? card.cards[0] : card).entities.map((r) => r.entity || r).join();
      check("ligne-retiree", "Première ligne retirée d'une liste : la variable reste sur la sienne", rows === "[[e]],light.chambre" && JSON.stringify(vars).includes("light.cuisine"), { lignes: rows, defaut: vars });
    });
    await x.close();
    await check.step("apercu", async () => {
      await x.open(1);
      await x.dp("T");
      await x.wait(1500);
      const [outer, inner] = await p.js(`return __q("declutter-plus-card", __dlg()).map((c) => ({ largeur: Math.round(c.getBoundingClientRect().width), boutons: c.shadowRoot.querySelectorAll(".dp-add").length, barres: c.shadowRoot.querySelectorAll("hui-card-edit-mode").length }))`);
      const room = await p.js(`let e = __one("declutter-plus-card", __dlg()); while (e && !(e.classList && e.classList.contains("element-preview"))) e = e.parentNode || e.host; return e ? Math.round(e.getBoundingClientRect().width) : 0`);
      check("apercu-imbriquee", "Carte Declutter Plus contenue dans le template : sans boutons ni barres à elle", outer.boutons === 2 && outer.barres === 2 && inner.boutons === 0 && inner.barres === 0, { exterieure: outer, imbriquee: inner });
      check("apercu-largeur", "Aperçu d'un template à plusieurs cartes : pleine largeur", !!room && outer.largeur >= room * 0.8 && inner.largeur > outer.largeur * 0.9, { exterieure: outer.largeur, imbriquee: inner.largeur, place: room });
    });
    await x.close();
    await check.step("niveaux", async () => {
      await x.open(1);
      await x.dp("T");
      await x.edit(1);
      await x.dp("U");
      await x.edit(0);
      await x.editor(`c.type === "markdown"`);
      await x.write("u1 bis");
      await x.save();
      const inner = await x.dp("U");
      await x.cancel();
      await x.leave(1200);
      const outer = await x.dp("T");
      check("niveaux", "Template dans un template : retour à chaque niveau, seul celui modifié change", inner && outer && x.contents("U") === "u1 bis+u2" && x.contents("T") === "a+U", { U: x.contents("U"), T: x.contents("T"), etat: await x.state() });
    });
    await x.close();
    await check.step("glisser", async () => {
      await x.open(2);
      await x.dp("P");
      await x.wait(500);
      const box = (n) => p.js(`const r = ${x.bar(n)}.getBoundingClientRect(); return { x: r.x + 30, y: r.y + r.height / 2, h: r.height }`);
      const from = await box(2);
      const to = await box(0);
      const end = to.y - to.h * 0.3;
      await p.mouse("mouseMoved", from, 0);
      await p.mouse("mousePressed", from, 1);
      await x.wait(250);
      for (let i = 1; i <= 20; i++) {
        await p.mouse("mouseMoved", { x: from.x + 2, y: from.y + ((end - from.y) * i) / 20 }, 1);
        await x.wait(25);
      }
      await x.wait(250);
      await p.mouse("mouseReleased", { x: from.x + 2, y: end }, 0);
      await x.wait(1400);
      check("glisser", "Troisième carte glissée en tête : l'ordre change, le titre de la pile reste", x.contents("P") === "p3+p1+p2" && x.templates().P.card.title === "Titre", x.templates().P.card);
    });
    await x.close();
    await check.step("variable-exterieure", async () => {
      await x.open(3);
      await x.dp("O");
      await x.edit(0);
      await x.dp("N");
      await x.setValue("mot", "Bonsoir");
      await x.save();
      await x.dp("O");
      const { nom, mot } = x.templates().O.card.cards[0].variables;
      check("valeur-imbriquee", "Valeur d'une carte imbriquée changée dans son panneau : elle est enregistrée", mot === "Bonsoir", x.templates().O.card.cards[0]);
      check("variable-exterieure", "... et la variable du template qui la contient, liée à une autre de ses valeurs, reste une variable", nom === "[[titre]]", x.templates().O.card.cards[0]);
    });
  }
};
