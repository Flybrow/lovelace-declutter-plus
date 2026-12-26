"use strict";
// Deux cartes Declutter Plus dans une même pile : chaque geste porte sur la carte visée
const { DP, tpl } = require("../../simulated/fixtures");

const stack = (...cards) => ({ type: "vertical-stack", cards });

module.exports = {
  setup: () => ({
    templates: { salon: tpl("SALON"), cuisine: tpl("CUISINE") },
    cards: [stack(DP("salon"), DP("cuisine")), stack(DP(""), DP(""))]
  }),
  async run(x, check) {
    const { p } = x;
    const both = () => ({ salon: x.contents("salon"), cuisine: x.contents("cuisine") });
    // la pile, avec le panneau de sa 1re carte
    const open = async (n) => {
      await x.close();
      await x.open(n);
      await p.until(`!!(${x.panel}) && __q("declutter-plus-card", __dlg()).length === 2`, 8000);
      await x.wait(600);
    };
    await x.ready();
    await check.step("pile-modifier", async () => {
      await open(0);
      await x.edit(0, 1);
      await x.editor(`c.type === "markdown"`);
      const { content } = await x.config();
      check("pile-modifier", "Clic sur la carte du 2e template d'une pile : c'est elle qui s'ouvre", content === "CUISINE", { ouverte: content });
    });
    await check.step("pile-dupliquer", async () => {
      await open(0);
      await x.menu(0, "/^Dupliquer$/", 1);
      await x.wait(1500);
      check("pile-dupliquer", "Dupliquer sur la 2e carte d'une pile : son template, pas celui de la 1re", x.contents("cuisine") === "CUISINE+CUISINE" && x.contents("salon") === "SALON", both());
    });
    await check.step("pile-supprimer", async () => {
      await open(0);
      p.dialogs.length = 0;
      p.answer = () => false;
      await x.menu(0, "/^Supprimer$/", 1);
      await x.wait(1000);
      p.answer = () => true;
      const [question] = p.dialogs;
      check("pile-supprimer", "Supprimer sur la 2e carte d'une pile : la question nomme son template", /cuisine/.test(question || ""), { question });
    });
    await check.step("pile-renommer", async () => {
      await open(0);
      await x.manage();
      await x.rename("salon", "_neuf");
      await x.closeManage();
      const shown = (await x.config()).cards.map((c) => c.template);
      await x.save();
      await x.shut();
      await x.wait(500);
      const saved = x.dash()[0].cards.map((c) => c.template);
      check("pile-renommer", "Renommer depuis une carte d'une pile, puis Enregistrer : la pile garde le nouveau nom", [shown, saved].every((n) => n.join() === "salon_neuf,cuisine"), { boite: shown, dashboard: saved });
    });
    await check.step("deux-creations", async () => {
      await open(1);
      await x.create("un");
      await p.click(`__q("ha-tab-group-tab, paper-tab, mwc-tab, ha-tab", __one("hui-stack-card-editor", __dlg())).filter(__visible)[1]`);
      await x.wait(800);
      await x.create("deux");
      await x.save();
      await x.shut();
      await x.wait(500);
      const names = x.dash()[1].cards.map((c) => c.template);
      check("deux-creations", "Deux templates créés dans la même pile : les deux existent après Enregistrer", names.join() === "un,deux" && !!x.templates().un && !!x.templates().deux, { cartes: names, templates: Object.keys(x.templates()) });
    });
  }
};
