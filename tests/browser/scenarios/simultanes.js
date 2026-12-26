"use strict";
// Deux pages qui enregistrent le même dashboard, ou les mêmes templates : rien n'est effacé. Et le bouton
// Annuler (↶) de Home Assistant ne retire que ce qui vient d'être fait ici.
const { DP, md } = require("../../simulated/fixtures");
const { clone } = require("../../simulated/tools");

const HERE = "dash-test";
const OTHER = { id: "u2", is_admin: true };

module.exports = {
  setup: () => ({
    templates: { T: { card: md("[[mot]]"), default: [{ mot: "texte" }] } },
    cards: [DP("T"), DP("T"), md("m")]
  }),
  async run(x, check) {
    const { p, server } = x;
    const brief = (config) => config.views[0].sections[0].cards.map((c) => (c.template || "") + (c.variables ? "=" + c.variables.mot : c.content || "")).join();
    const stored = () => brief(server.dash.get(HERE).config);
    const page = async () => brief(await p.js(`return __one("hui-root").lovelace.config`));
    const change = async (n, word) => {
      await x.on(n, server.dash.get(HERE).config.views[0].sections[0].cards[n].template);
      await x.setValue("mot", word);
    };
    const saved = async (n, word) => {
      await change(n, word);
      await x.save();
      await x.shut();
      await x.wait(600);
    };
    const undo = async () => {
      await p.click(`__one("#button-undo")`);
      await x.wait(800);
    };
    // version lue avant, puis enregistrée par une autre page avec son propre changement
    const older = (act) => {
      const old = clone(server.dash.get(HERE).config);
      act(old.views[0].sections[0].cards);
      return old;
    };
    await x.ready();
    await check.step("annuler-reuni", async () => {
      server.write(HERE, older((cards) => { cards[2].content = "ailleurs"; }));
      await x.wait(500);
      await saved(0, "un");
      const both = [stored(), await page()];
      await undo();
      const after = [stored(), await page()];
      check("annuler-reuni", "Dashboard changé ailleurs, puis carte enregistrée ici : les deux sont gardés, et ↶ ne retire que la carte",
        both.every((v) => v === "T=un,T,ailleurs") && after.every((v) => v === "T,T,ailleurs"), { both, after });
    });
    await check.step("annuler-refus", async () => {
      await saved(0, "deux");
      await change(1, "refusée");
      server.fail({ type: "lovelace/config/save", error: { code: "error", message: "refus du serveur" } });
      await x.save();
      await x.wait(800);
      const told = (await x.toasts()).filter((m) => /refus du serveur/.test(m)).length;
      await x.close();
      const before = [stored(), await page()];
      await undo();
      const after = [stored(), await page()];
      check("annuler-refus", "Carte refusée par le serveur : un message le dit, et ↶ retire le geste d'avant",
        told === 1 && before.every((v) => v === "T=deux,T,ailleurs") && after.every((v) => v === "T,T,ailleurs"), { told, before, after });
    });
    await check.step("simultanes", async () => {
      const old = older((cards) => { cards[2].content = "autre"; });
      await saved(1, "trois");
      const first = stored();
      server.write(HERE, old);
      await x.wait(1500);
      const both = [stored(), await page()];
      await undo();
      check("simultanes", "Deux pages enregistrent au même moment : la carte est remise dans la version de l'autre, et ↶ la retire",
        first === "T,T=trois,ailleurs" && both.every((v) => v === "T,T=trois,autre") && stored() === "T,T,autre", { first, both, after: stored() });
    });
    await check.step("templates-simultanes", async () => {
      const old = clone(server.system.declutter_plus);
      await x.on(0, "T");
      await x.addText("ajoutée");
      await x.dp("T");
      await x.wait(500);
      const first = x.contents("T");
      old.templates.Autre = { card: md("autre") };
      await server.handle({ type: "frontend/set_system_data", key: "declutter_plus", value: Object.assign(old, { writes: (old.writes || []).concat("autre-page") }) }, OTHER);
      await x.wait(1500);
      check("templates-simultanes", "Deux pages modifient les templates au même moment : les deux modifications sont gardées",
        first === "[[mot]]+ajoutée" && x.contents("T") === first && x.contents("Autre") === "autre", { first, T: x.contents("T"), Autre: x.contents("Autre") });
      await x.close();
    });
    await check.step("annuler-renommage", async () => {
      await saved(0, "quatre");
      await x.on(1, "T");
      await x.manage();
      await x.rename("T", "2");
      await x.closeManage();
      await x.close();
      const before = [stored(), await page()];
      await undo();
      const after = [stored(), await page()];
      const lost = await x.shown(`(c) => __text(c)`);
      check("annuler-renommage", "Template renommé, puis ↶ : le geste d'avant est retiré, et les cartes affichent encore leur template",
        before.every((v) => v === "T2=quatre,T2,autre") && after.every((v) => v === "T2,T2,autre") && !lost.some((v) => /introuvable/.test(v)), { before, after, lost });
    });
    await check.step("renomme-ailleurs", async () => {
      await change(0, "cinq");
      const next = clone(server.system.declutter_plus);
      next.templates.T3 = next.templates.T2;
      delete next.templates.T2;
      await server.handle({ type: "frontend/set_system_data", key: "declutter_plus", value: Object.assign(next, { writes: next.writes.concat("autre-renommage"), renames: [{ id: "autre-renommage", from: "T2", to: "T3" }] }) }, OTHER);
      server.write(HERE, older((cards) => cards.filter((c) => c.template).forEach((c) => { c.template = "T3"; })));
      await x.wait(1000);
      const open = [(await x.config()).template, await p.js(`return __text(${x.panel})`)];
      const told = (await x.toasts()).length;
      await x.save();
      const shut = await x.shut();
      await x.wait(600);
      const news = (await x.toasts()).slice(told);
      check("renomme-ailleurs", "Template renommé dans un autre onglet pendant que sa carte est ouverte ici : elle le suit, et s'enregistre",
        open[0] === "T3" && !/introuvable/.test(open[1]) && !!shut && stored() === "T3=cinq,T3,autre" && (await page()) === stored() && news.every((m) => /^Enregistré/.test(m)), { open, shut, stored: stored(), page: await page(), news });
    });
  }
};
