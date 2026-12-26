"use strict";
// « Gérer les templates » : miniatures, renommage, et Échap qui ne ferme jamais l'éditeur
const { DP, md, grid } = require("../../simulated/fixtures");

const NATIVE = {
  bouton: { type: "button", entity: "light.salon" }, jauge: { type: "gauge", entity: "sensor.temp" }, texte: md("texte visible"), tuile: { type: "tile", entity: "light.salon" },
  entites: { type: "entities", entities: ["light.salon", "light.cuisine"] }, titre: { type: "heading", heading: "Mon titre" }, coup: { type: "glance", entities: ["light.salon", "light.cuisine"] }
};

module.exports = {
  setup: () => ({
    templates: Object.assign({ T: grid("a", DP("m_texte")) }, Object.fromEntries(Object.entries(NATIVE).map(([k, card]) => ["m_" + k, { card }]))),
    cards: [DP("T"), DP("m_bouton")]
  }),
  async run(x, check) {
    const { p } = x;
    const closed = async () => !(await p.js(`!!(${x.popup})`));
    await x.ready();
    await x.open(0);
    await x.dp();
    await x.manage();
    await check.step("miniatures", async () => {
      const rows = await p.js(`__q(".tpl-row", ${x.popup}).length`);
      for (let i = 0; i < rows; i++) {
        await p.js(`__q(".tpl-row", ${x.popup})[${i}].scrollIntoView({ block: "center" }); return true`);
        await x.wait(250);
      }
      await x.wait(1200);
      const empty = await p.js(`return __q(".tpl-row", ${x.popup}).filter((r) => {
        const card = (__q(".scale", r)[0] || {}).firstElementChild;
        const drawn = card ? __q("ha-card, ha-icon, ha-state-icon, svg, ha-gauge", card).filter((e) => e.getBoundingClientRect().width > 2).length : 0;
        return !card || (!__text(card) && drawn < 2);
      }).map((r) => __text(r).slice(0, 20))`);
      check("miniatures", "Toutes les cartes natives ont une miniature", rows === 8 && !empty.length, { lignes: rows, vides: empty });
      await p.js(`${x.popup}.scrollTop = 0; return true`);
    });
    await check.step("renommer", async () => {
      await x.rename("m_bouton", "_neuf");
      check("renommer", "Renommer : le template et les cartes du dashboard suivent", !!x.templates().m_bouton_neuf && !x.templates().m_bouton && x.dash()[1].template === "m_bouton_neuf", { templates: Object.keys(x.templates()), carte: x.dash()[1] });
    });
    const escapes = async (id, promise, prepare) => check.step(id, async () => {
      if (await closed()) await x.manage();
      await prepare();
      await x.wait(300);
      await x.escape();
      await x.wait(900);
      const s = await x.state();
      check(id, promise, (await closed()) && s.ouverte && s.template === "T", s);
      if (!s.ouverte) {
        await x.open(0);
        await x.dp();
      }
    });
    await escapes("echap", "Échap dans la gestion : elle se ferme, pas l'éditeur", async () => {});
    await escapes("echap-champ", "Même chose depuis un champ", async () => {
      await x.unfold("m_coup");
      await p.click(`__q(".tpl-row.open input.text", ${x.popup})[0]`);
    });
    await escapes("echap-texte", "Même chose après un clic sur du texte", () => p.click(`__one(".popup-head h2", ${x.popup})`));
    await check.step("echap-section", async () => {
      const chooser = `__q("dialog[open]").some((d) => d.firstElementChild && d.firstElementChild.shadowRoot && __one("button.item", d))`;
      await p.click(`__one(".dp-import", __dlg())`);
      await p.until(chooser, 3000);
      await x.escape();
      await x.wait(900);
      check("echap-section", "Échap dans « Importer une section » : même chose", !(await p.js(chooser)) && (await x.state()).ouverte, await x.state());
    });
    await check.step("croix", async () => {
      await x.manage();
      await p.click(`__one(".popup-close", ${x.popup})`);
      await x.wait(700);
      check("croix", "Croix de la gestion : même chose", (await closed()) && (await x.state()).ouverte, await x.state());
    });
  }
};
