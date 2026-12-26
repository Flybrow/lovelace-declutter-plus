"use strict";
// Sélecteur de Home Assistant, onglet « Par entité » : la carte suggérée est enregistrée sans éditeur
const { DP, grid } = require("../../simulated/fixtures");

module.exports = {
  setup: () => ({ templates: { T: grid("a", "b") }, cards: [DP("T")] }),
  async run(x, check) {
    const { p } = x;
    await x.ready();
    await x.open(0);
    await x.dp();
    await x.add();
    await x.wait(500);
    for (const text of ["Entités", "light", "Chambre"]) {
      await p.click(`__q("*", __picker()).filter((t) => __visible(t) && [...t.childNodes].some((n) => n.nodeType === 3 && n.data.trim() === "${text}")).pop()`);
      await x.wait(500);
    }
    const choose = async () => {
      await p.click(`__one("hui-suggestion-card", __picker())`, { fy: 0.3 });
      await x.wait(1200);
    };
    x.server.fail({ type: "frontend/set_system_data", key: "declutter_plus" });
    check.allowError(/Connection lost/); // Home Assistant ne rattrape pas l'échec d'une suggestion
    await choose();
    const messages = await x.toasts();
    check("suggestion-echec", "Suggestion refusée par le serveur : l'erreur est affichée", x.contents("T") === "a+b" && messages.length > 0, { template: x.contents("T"), messages });
    if (await p.js("!!__picker()._params")) await choose();
    const back = await x.dp();
    check("suggestion", "Suggestion choisie : ajoutée au template, pas au dashboard", back && x.contents("T") === "a+b+light.chambre" && x.dash().length === 1, { template: x.contents("T"), dashboard: x.dash() });
  }
};
