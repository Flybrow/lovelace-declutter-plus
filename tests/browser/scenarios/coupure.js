"use strict";
// Dashboard affiché, hors mode édition : titre d'une pile, coupures de connexion, lecture ratée
const { DP, md, grid } = require("../../simulated/fixtures");

module.exports = {
  setup: () => ({
    edit: false,
    templates: { T: grid("a", "b"), Pile: { card: { type: "vertical-stack", title: "Titre de la pile", cards: [md("p1"), md("p2")] } } },
    cards: [DP("T"), DP("Pile")]
  }),
  async run(x, check) {
    const { p, ha, server } = x;
    const shown = async () => (await x.shown("__text")).join(" / ");
    const loaded = () => p.until(`__q("declutter-plus-card").length === 2 && /p1/.test(__text(document.documentElement))`, 30000);
    await loaded();
    await x.wait(600);
    const before = await shown();
    check("titre", "Le titre d'une pile s'affiche", /Titre de la pile/.test(before), before);
    await check.step("coupure", async () => {
      const during = [];
      ha.cut(2500);
      for (let i = 0; i < 8; i++) {
        await x.wait(400);
        during.push(await shown());
      }
      await p.until(`document.querySelector("home-assistant").hass.connected`, 20000);
      await x.wait(1500);
      const after = await shown();
      check("coupure", "Connexion coupée puis revenue : les cartes restent affichées telles quelles", during.concat(after).every((t) => t === before), { pendant: [...new Set(during)], apres: after });
      await server.handle({ type: "frontend/set_system_data", key: "declutter_plus", value: { version: 1, templates: Object.assign({}, server.templates(), { T: grid("a", "changée ailleurs") }) } }, { id: "u2", is_admin: true });
      await p.until(`/changée ailleurs/.test(__text(__one("declutter-plus-card")))`, 4000);
      check("direct", "... et suivent de nouveau, en direct, les modifications faites ailleurs", /changée ailleurs/.test(await shown()), await shown());
    });
    await check.step("lecture-ratee", async () => {
      server.fail({ type: "frontend/get_system_data", key: "declutter_plus", times: 2 });
      await p.send("Page.reload");
      await p.until(`__q("declutter-plus-card").length === 2`, 30000);
      await x.wait(1500);
      check("lecture-ratee", "Lecture des templates ratée à l'ouverture : pas de « Template introuvable »", !/introuvable/.test(await shown()), await shown());
    });
  }
};
