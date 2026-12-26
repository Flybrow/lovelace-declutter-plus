"use strict";
// Carte Declutter Plus dans une pop-up Bubble Card : l'éditeur de la pop-up, celui de la carte et
// ceux des cartes du template s'empilent, puis se referment un par un. Renommé depuis cette carte, le
// template l'est aussi dans la pop-up, dont Bubble Card garde une version en mémoire
const { DP, md, grid } = require("../../simulated/fixtures");
const { button } = require("../session");

const POPUP = { type: "custom:bubble-card", card_type: "pop-up", hash: "#test", name: "Ma pop-up", cards: [DP("T"), md("dans la pop-up"), DP("T")] };

module.exports = {
  setup: () => ({ extensions: ["bubble-card.js"], templates: { T: grid("a", "b") }, cards: [POPUP, { type: "tile", entity: "light.salon" }] }),
  async run(x, check) {
    const { p } = x;
    await p.until(`!!__one("hui-card-edit-mode") && !!__one("bubble-card")`, 30000);
    await x.wait(1500);
    const popup = (ms) => p.until(`const d = __dlg(); return d && d._params && d._cardConfig && d._cardConfig.card_type === "pop-up"`, ms);
    const openCard = async () => {
      await x.open(0);
      await x.wait(1300);
      await p.click(`(() => { let n = __one("declutter-plus-card", __dlg()); while (n && n.localName !== "hui-card-edit-mode") n = n.parentElement || (n.getRootNode() && n.getRootNode().host); return n; })()`);
    };
    await openCard();
    check("bubble-ouvrir", "Depuis l'éditeur de la pop-up, la carte Declutter Plus s'ouvre", await x.dp("T"), await x.state());
    await x.wait(600);
    const leave = { "Échap": () => x.escape(), Annuler: () => x.cancel() };
    for (const how of Object.keys(leave)) {
      await x.edit(0);
      await x.editor(`c.type === "markdown"`);
      await leave[how]();
      check("bubble-" + how, "Carte du template fermée par " + how + " : retour à la carte Declutter Plus", await x.dp("T"), await x.state());
      await x.wait(500);
    }
    await x.edit(1);
    await x.editor(`c.type === "markdown"`);
    await x.write("b bis");
    await x.save();
    check("bubble-enregistrer", "Carte du template enregistrée : même chose", (await x.dp("T")) && x.contents("T") === "a+b bis", { template: x.contents("T"), etat: await x.state() });
    await x.wait(500);
    await x.cancel();
    if (!(await popup(2500))) await x.leave();
    check("bubble-remonter", "Annuler dans la carte Declutter Plus : retour à l'éditeur de la pop-up", await popup(4000), await x.state());
    await x.wait(600);
    await x.close();
    await x.wait(1000);
    check("bubble-fermer", "Puis tout se ferme, et la pop-up du dashboard est intacte", !(await x.state()).ouverte && JSON.stringify(x.dash()[0]) === JSON.stringify(POPUP), { etat: await x.state(), carte: x.dash()[0] });

    await openCard();
    await x.dp("T");
    await x.wait(600);
    await x.manage();
    await x.rename("T", "bis");
    await x.closeManage();
    check("bubble-renommer", "Template renommé depuis la carte de la pop-up : elle a le nouveau nom", await x.dp("Tbis"), await x.state());
    await x.save();
    check("bubble-retour", "Carte enregistrée : retour à l'éditeur de la pop-up", await popup(4000), await x.state());
    await x.wait(600);
    const { cards } = (await x.config()) || {};
    await x.save();
    const isShut = await x.shut();
    await x.wait(500);
    const names = (list) => (list || []).map((c) => c.template || c.content).join();
    check("bubble-suivre", "Pop-up enregistrée : ses deux cartes ont le nouveau nom", isShut && names(x.dash()[0].cards) === "Tbis,dans la pop-up,Tbis",
      { ferme: isShut, montre: names(cards), carte: x.dash()[0], messages: await x.toasts() });
    // hors mode édition, la pop-up ouverte montre ses cartes
    await p.click(button(`document.querySelector("home-assistant")`, "/^Terminer$/"));
    await x.wait(1000);
    await p.js(`location.hash = "#test"; return true`);
    const texts = `__q("declutter-plus-card").filter(__visible).map((c) => __text(c).trim().replace(/\\s+/g, " "))`;
    const shown = await p.until(`const t = ${texts}; return t.length === 2 && t.every((c) => c === "a b bis")`, 8000);
    check("bubble-afficher", "Pop-up ouverte : ses deux cartes affichent le template", shown, { cartes: await p.js(`return ${texts}`) });
  }
};
