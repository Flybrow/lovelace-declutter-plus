"use strict";
// Autre carte, ou autre dashboard, ouverts pendant qu'une modification se termine (serveur lent), et
// template 1.x supprimé pendant l'ajout d'une carte
const { DP, DP_TYPE, tpl } = require("../../simulated/fixtures");

const HERE = "dash-test";
const OTHER = "autre-dash";

module.exports = {
  setup: () => ({
    templates: { T: tpl("[[mot]]", { mot: "texte" }), U: tpl("autre") },
    cards: [DP("T"), DP("U"), DP("ICI")],
    dash: { declutter_plus_templates: { ICI: tpl("ici"), ANCIEN: tpl("ancien") } },
    others: { [OTHER]: { cards: [DP("T"), DP("VOISIN")], dash: { declutter_plus_templates: { VOISIN: tpl("voisin") } } } }
  }),
  async run(x, check) {
    const { p, server } = x;
    const names = (urlPath) => x.dash(urlPath).map((c) => c.template).join();
    const own = (urlPath) => Object.keys(server.dash.get(urlPath).config.declutter_plus_templates || {}).join();
    // la suite se passe pendant que le serveur répond lentement
    const slowly = async (gestures) => {
      server.latency = () => 1200;
      try {
        await gestures();
        await server.idle(2500);
      } finally {
        server.latency = () => 1;
      }
      await x.wait(1000);
    };
    await x.ready();
    await check.step("ajout-ancien", async () => {
      await p.click(`__one("button.add", __one("hui-grid-section"))`);
      await x.pickerOpen();
      await x.pick("/^Declutter Plus$/");
      await x.editor(`c.type === "${DP_TYPE}"`);
      await x.press("/^Utiliser un template existant/");
      await x.wait(800);
      await p.click(`__q(".tile .name", ${x.panel}).find((n) => n.firstChild.textContent === "T")`);
      await x.dp("T");
      await x.manage();
      await x.unfold("ANCIEN");
      await p.click(`__q("button", ${x.row("ANCIEN")}).find((b) => /^Supprimer$/.test(__text(b)))`);
      await p.until(`/supprimé/i.test(__text(${x.popup}))`, 5000);
      await x.closeManage();
      const before = own(HERE);
      await x.save();
      await x.shut();
      await x.wait(1000);
      check("ajout-ancien", "Template 1.x supprimé pendant l'ajout d'une carte, puis Enregistrer : il ne revient pas", before === "ICI" && own(HERE) === "ICI" && names(HERE) === "T,U,ICI,T", { avant: before, apres: own(HERE), cartes: names(HERE) });
    });
    await check.step("autre-carte", async () => {
      await x.open(0);
      await x.dp("T");
      await x.setValue("mot", "ma valeur");
      await slowly(async () => {
        await x.menu(0, "/^Dupliquer$/");
        await x.save();
        await x.wait(300);
        await x.cancel();
        await x.leave(600);
        await x.shut();
        await x.open(1);
        await x.dp("U");
      });
      const shown = await x.config();
      const saved = x.dash()[0].variables;
      check("autre-carte", "Autre carte ouverte pendant un enregistrement : sa boîte reste ouverte, et tout est enregistré", !!shown && shown.template === "U" && x.contents("T") === "[[mot]]+[[mot]]" && names(HERE) === "T,U,ICI,T" && !!saved && saved.mot === "ma valeur", { boite: shown, template: x.contents("T"), cartes: names(HERE), valeur: saved });
      await x.close();
    });
    await check.step("autre-dashboard", async () => {
      await x.open(0);
      await x.dp("T");
      await slowly(async () => {
        await x.menu(0, "/^Dupliquer$/");
        await x.wait(300);
        await x.cancel();
        await x.shut();
        await x.go(OTHER);
      });
      await x.open(1);
      await x.dp("VOISIN");
      await x.manage();
      const rows = await p.js(`return __q(".tpl-row .current", ${x.popup}).map((n) => n.firstChild.textContent).sort().join()`);
      check("autre-dashboard", "Autre dashboard ouvert pendant ce temps : la modification est faite, rien n'y change", x.contents("T") === "[[mot]]+[[mot]]+[[mot]]" && names(OTHER) === "T,VOISIN" && own(OTHER) === "VOISIN" && own(HERE) === "ICI", { template: x.contents("T"), cartes: names(OTHER), ici: own(HERE), la: own(OTHER) });
      check("ses-templates", "... et l'éditeur n'y montre que ses propres templates", rows === "T,U,VOISIN", rows);
      await x.rename("VOISIN", "S");
      await x.closeManage();
      await x.close();
      check("renommer-la", "... où ils se renomment", names(OTHER) === "T,VOISINS" && names(HERE) === "T,U,ICI,T", { cartes: names(OTHER), ici: names(HERE) });
    });
    const errors = await x.shown("(c) => { const e = c.shadowRoot.querySelector('.dp-error'); return e && e.textContent; }");
    check("affichage", "Toutes les cartes s'affichent", errors.length === 2 && !errors.some(Boolean), errors);
  }
};
