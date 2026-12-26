"use strict";
// « Ajouter une carte » du dashboard : à la fin, Home Assistant enregistre le dashboard tel qu'il
// était à l'ouverture du sélecteur, sans ce qui a changé entre-temps
const { DP, DP_TYPE, tpl } = require("../../simulated/fixtures");

module.exports = {
  setup: () => ({ templates: { T: tpl("texte"), U: tpl("autre") }, cards: [DP("T"), DP("T")] }),
  async run(x, check) {
    const { p } = x;
    await x.ready();
    await p.click(`__one("button.add", __one("hui-grid-section"))`);
    await x.pickerOpen();
    await x.pick("/^Declutter Plus$/");
    await x.editor(`c.type === "${DP_TYPE}"`);
    await x.press("/^Utiliser un template existant/");
    await x.wait(800);
    await p.click(`__q(".tile .name", ${x.panel}).find((n) => n.firstChild.textContent === "T")`);
    await x.dp("T");
    await x.manage();
    await x.rename("T", "2");
    await x.closeManage();
    const shown = (await x.config()).template;
    await x.save();
    await x.shut();
    await x.wait(1000);
    const cards = x.dash().map((c) => c.template);
    check("ajout-renommer", "Renommer pendant l'ajout d'une carte, puis Enregistrer : toutes les cartes ont le nouveau nom", shown === "T2" && cards.join() === "T2,T2,T2", { boite: shown, dashboard: cards });
    const errors = await x.shown("(c) => { const e = c.shadowRoot.querySelector('.dp-error'); return e && e.textContent; }");
    check("ajout-affichage", "... et la page les affiche", errors.length === 3 && !errors.some(Boolean), errors);
    // la version d'avant de Home Assistant n'a jamais été montrée : elle n'est pas dans ses étapes à annuler
    await p.click(`__one("#button-undo", __one("hui-root"))`);
    await x.wait(1500);
    check("ajout-annuler", "Annuler (↶) de Home Assistant : la nouvelle carte est retirée, les autres gardent le nouveau nom", x.dash().map((c) => c.template).join() === "T2,T2", x.dash());
  }
};
