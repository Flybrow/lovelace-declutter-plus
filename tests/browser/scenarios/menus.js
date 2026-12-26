"use strict";
// Menu à trois points d'une carte de l'aperçu : copier, couper, coller
const { DP, grid } = require("../../simulated/fixtures");

module.exports = {
  setup: () => ({ templates: { T: grid("a", "b", "c") }, cards: [DP("T")] }),
  async run(x, check) {
    const { p, version } = x;
    const copied = async () => (await p.js(`JSON.parse(sessionStorage.getItem("dashboardCardClipboard") || "{}")`)).content;
    const count = (n) => p.until(`__q("hui-card-edit-mode", __one("declutter-plus-card", __dlg())).length === ${n}`, 4000);
    await x.ready();
    await check.step("copier", async () => {
      await x.on(0, "T");
      await x.menu(0, "/^Copier$/");
      await p.until(`!!sessionStorage.getItem("dashboardCardClipboard")`, 3000);
      check("copier", "Copier : la carte est dans le presse-papiers", (await copied()) === "a", await copied());
    });
    await check.step("couper", async () => {
      await x.on(0, "T");
      await x.menu(1, "/^Couper$/");
      await count(2);
      await x.wait(400);
      check("couper", "Couper : la carte est dans le presse-papiers, et retirée du template", (await copied()) === "b" && x.contents("T") === "a+c", { copiee: await copied(), template: x.contents("T") });
    });
    // le menu de Home Assistant ne propose Coller que depuis 2026.11
    if (version === "2026.12" || version === "2027.1") {
      await check.step("coller", async () => {
        await x.on(0, "T");
        await x.menu(0, "/^Coller$/");
        await count(3);
        await x.wait(400);
        check("coller", "Coller : la carte arrive juste après celle visée", x.contents("T") === "a+b+c", x.contents("T"));
      });
    }
    await check.step("coller-dashboard", async () => {
      await x.close();
      await p.click(`__q(".add").find((b) => __visible(b) && b.getRootNode().host && b.getRootNode().host.localName === "hui-grid-section")`);
      await x.pickerOpen();
      await x.byCard();
      await x.wait(900);
      const known = await p.js(`const k = __picker(); const q = __one("hui-card-picker", k); const c = k._clipboard || (q && q._clipboard); return c ? c.content || c.type : null`);
      check("coller-dashboard", "La carte copiée est proposée par le sélecteur du dashboard, sans recharger la page", known === "b", known);
    });
  }
};
