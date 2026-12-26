"use strict";
// Mode code, et carte Declutter Plus dans une pile
const { DP, md, grid } = require("../../simulated/fixtures");

module.exports = {
  setup: () => ({
    templates: { T: Object.assign(grid("titre [[nom]]", "b"), { default: { nom: "défaut" } }) },
    cards: [DP(undefined, { paste: md("collée") }), { type: "vertical-stack", cards: [DP("T"), md("voisine")] }]
  }),
  async run(x, check) {
    const { p } = x;
    await x.ready();
    await check.step("code", async () => {
      await x.open(0);
      await x.codeMode();
      await p.click(`__one(".dp-add", __dlg())`);
      await p.until("!!__dlg()._cardConfig.template", 4000);
      await x.wait(600);
      const code = await p.js(`__one(".cm-content", __dlg()).textContent`);
      await x.save();
      await x.shut();
      await x.wait(400);
      const [card] = x.dash();
      check("code", "Mode code : « Enregistrer comme template » relie la carte, et le code affiché suit", /template: \w/.test(code) && !!card.template && !card.paste && !!x.templates()[card.template], { code, carte: card });
    });
    await x.close();
    await check.step("pile", async () => {
      await x.open(1);
      await p.until(`!!(${x.panel})`, 6000);
      await x.wait(500);
      await x.setValue("nom", "Salon");
      await x.edit(1);
      await x.editor(`c.type === "markdown"`);
      await x.write("b bis");
      await x.save();
      await x.editor(`c.type === "vertical-stack"`);
      await x.save();
      await x.shut();
      await x.wait(400);
      const card = x.dash()[1];
      check("pile", "Carte d'une pile : valeur changée, puis carte du template modifiée, tout est enregistré",
        card.type === "vertical-stack" && card.cards.length === 2 && card.cards[0].variables && card.cards[0].variables.nom === "Salon" && x.contents("T") === "titre [[nom]]+b bis", { carte: card, template: x.contents("T") });
    });
  }
};
