"use strict";
// Création d'un template interrompue : annulation, autre onglet de la boîte, clic trop tôt
const { DP, md, tpl } = require("../../simulated/fixtures");

module.exports = {
  setup: () => ({ templates: { salon: tpl("SALON") }, cards: [DP(""), DP(""), DP("", { paste: md("copiée") }), DP("perdu", { variables: { nom: "Anne" } }), md("un"), md("deux")] }),
  async run(x, check) {
    const { p } = x;
    const screen = async () => ({ ecran: await x.title(), champs: await x.fields(), message: await x.message(), carte: await x.config() });
    const open = async (n) => {
      await x.close();
      await x.open(n);
      await p.until(`!!(${x.panel})`, 8000);
      await x.wait(500);
    };
    await x.ready();
    await check.step("carte-annulee", async () => {
      await open(0);
      await x.create("abc", "Ma description");
      await x.add();
      await x.pick("/^Markdown/");
      await x.editor(`c.type === "markdown"`);
      await x.cancel();
      await x.leave(1000);
      await x.dp();
      const seen = await screen();
      check("carte-annulee", "Nouveau template, « Ajouter une carte », Annuler : retour à l'écran de création, avec le nom et la description", seen.ecran === "Nouveau template" && seen.champs.join() === "abc,Ma description" && !seen.message, seen);
    });
    await check.step("onglet", async () => {
      await open(1);
      const tab = (pattern) => p.click(`__q("ha-tab-group-tab, paper-tab, mwc-tab, ha-tab", __one("hui-card-element-editor", __dlg())).find((t) => __visible(t) && ${pattern}.test(__text(t)))`);
      const before = await x.saveState();
      await tab("/^Visibilité$/");
      await x.wait(600);
      await tab("/^Config/");
      await x.wait(600);
      const after = await x.saveState();
      check("accueil", "Écran d'accueil : Enregistrer est absent, il n'y a encore rien à enregistrer", before === "absent", before);
      check("accueil-onglet", "... et le reste après un passage par l'onglet Visibilité", after === "absent", after);
    });
    await check.step("collee", async () => {
      await open(2);
      await x.fill(0, "neuf");
      const known = await x.config();
      await x.menu(0, "/^Dupliquer$/");
      await x.wait(1000);
      const same = JSON.stringify(await x.config()) === JSON.stringify(known);
      const message = await x.message();
      check("collee", "Carte collée, nom saisi : Dupliquer fait quelque chose, ou un message dit pourquoi", !same || !/sera la première carte/.test(message) || !!x.templates().neuf, { message });
    });
    await check.step("template-disparu", async () => {
      await open(3);
      await x.press("/^Créer un template/");
      await x.wait(300);
      await x.press("/Retour/");
      await x.wait(300);
      const card = await x.config();
      check("template-disparu", "Carte dont le template a disparu, « Créer un template » puis Retour : la carte n'a pas changé", card.template === "perdu" && !!card.variables, card);
    });
    await check.step("trop-tot", async () => {
      await open(0);
      await x.create("importe");
      await p.click(`__one(".dp-import", __dlg())`);
      await p.until(`!!__one("dialog[open] button.item, button.item")`, 3000);
      x.server.latency = () => 1500; // connexion lente
      await p.js(`__one("button.item").click(); return true`);
      await x.wait(300);
      await x.save();
      await x.shut(15000);
      await x.server.idle(2000);
      x.server.latency = () => 1;
      check("trop-tot", "Section importée dans un nouveau template, Enregistrer cliqué avant la fin : les cartes importées restent", /un\+deux/.test(x.contents("importe") || ""), x.contents("importe"));
    });
  }
};
