"use strict";
// Gestes courants : ajouter, modifier, abandonner une carte du template, puis tout refermer
const { DP, grid } = require("../../simulated/fixtures");

module.exports = {
  setup: () => ({ templates: { T: grid("a", "b") }, cards: [DP("T"), { type: "tile", entity: "light.salon" }] }),
  async run(x, check) {
    const { p } = x;
    await x.ready();
    await check.step("ajouter", async () => {
      await x.on(0, "T");
      await x.addText("ajoutée");
      const back = await x.dp();
      check("ajouter", "« Ajouter une carte » : ajoutée au template, retour à la carte Declutter Plus", back && x.contents("T") === "a+b+ajoutée", { template: x.contents("T"), etat: await x.state() });
    });
    await check.step("selecteur-ferme", async () => {
      await x.on(0, "T");
      await x.add();
      await x.wait(300);
      await x.escape();
      await p.until("!__picker()._params", 3000);
      check("selecteur-ferme", "Sélecteur fermé sans choisir : la carte Declutter Plus reste ouverte", (await x.dp()) && x.contents("T") === "a+b+ajoutée", await x.state());
    });
    await check.step("echap", async () => {
      await x.on(0, "T");
      await x.edit(0);
      await x.editor(`c.type === "markdown"`);
      await x.escape();
      check("echap", "Échap dans l'éditeur d'une carte du template : retour à la carte Declutter Plus", await x.dp(), await x.state());
    });
    await check.step("modifier", async () => {
      await x.on(0, "T");
      await x.edit(1);
      await x.editor(`c.type === "markdown"`);
      await x.write("b bis");
      await x.save();
      const back = await x.dp();
      check("modifier", "Carte du template modifiée puis enregistrée", back && x.contents("T") === "a+b bis+ajoutée", { template: x.contents("T"), etat: await x.state() });
    });
    await check.step("retour", async () => {
      await x.on(0, "T");
      await x.edit(1);
      await x.editor(`c.type === "markdown"`);
      await x.write("brouillon");
      await p.js("history.back()");
      const asked = await x.leave(3000);
      const back = await x.dp();
      check("retour", "Touche Retour avec des changements, puis Quitter : retour à la carte Declutter Plus, rien d'écrit", back && x.contents("T") === "a+b bis+ajoutée", { question: asked, etat: await x.state() });
    });
    await check.step("fermer", async () => {
      await x.close();
      await x.open(1);
      const other = await x.state();
      await x.cancel();
      const shut = await x.shut();
      await x.wait(1200);
      check("fermer", "Annuler ferme tout ; l'éditeur d'une autre carte s'ouvre et se ferme ensuite normalement", other.type === "tile" && shut && !(await x.state()).ouverte, { autre: other, ensuite: await x.state() });
    });
  }
};
