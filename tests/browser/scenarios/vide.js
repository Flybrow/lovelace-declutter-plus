"use strict";
// Aucun template (installation neuve, ou tous supprimés) : ce qui reste accessible
const { DP } = require("../../simulated/fixtures");

module.exports = {
  setup: () => ({ cards: [DP("")] }),
  async run(x, check) {
    await x.ready();
    await check.step("vide", async () => {
      await x.open(0);
      if (!(await x.dp(null, 8000))) throw new Error("éditeur non affiché : " + (await x.p.js("return __dlg() && __text(__dlg())")));
      await x.wait(1000);
      const text = await x.p.js(`__text(${x.panel})`);
      check("accueil-vide", "Aucun template : l'accueil propose d'en créer un", /Créer un template/.test(text), text);
      check("gestion-vide", "... et « Gérer les templates » (importer un fichier, corbeille) reste accessible", /Gérer les templates/.test(text), text);
    });
  }
};
