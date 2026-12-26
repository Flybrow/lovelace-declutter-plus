"use strict";
// Dashboard changé ailleurs (autre onglet ou autre administrateur) : Home Assistant l'annonce, mais pas ce qui
// est enregistré ici. Et son bouton Annuler (↶), après l'enregistrement d'une carte.
const { DP, md } = require("../../simulated/fixtures");
const { clone } = require("../../simulated/tools");

const HERE = "dash-test";
const OLD = "ancien-dash";

module.exports = {
  setup: () => ({
    templates: { T: { card: md("[[mot]]"), default: [{ mot: "texte" }] } },
    cards: [DP("T"), DP("T"), md("m")],
    // dashboard écrit comme dans les anciennes versions : badge en texte, section avec un titre
    others: { [OLD]: { dash: { views: [{ title: "Accueil", path: "accueil", type: "sections", badges: ["light.salon"], sections: [{ type: "grid", title: "Ancien titre", cards: [DP("T")] }] }] } } }
  }),
  async run(x, check) {
    const { p, server } = x;
    const config = (urlPath) => server.dash.get(urlPath).config;
    const told = async () => (await x.toasts()).filter((m) => /mis à jour dans une autre session/.test(m)).length;
    const elsewhere = async (change) => {
      const next = clone(config(HERE));
      change(next.views[0].sections[0].cards);
      server.write(HERE, next);
      await x.wait(500);
    };
    const words = (urlPath) => x.dash(urlPath).map((c) => (c.variables ? c.variables.mot : c.template || c.content)).join();
    const change = async (n, word) => {
      await x.open(n);
      await x.dp("T");
      await x.setValue("mot", word);
    };
    await x.ready();
    await check.step("ses-enregistrements", async () => {
      await change(0, "un");
      await x.save();
      await x.shut();
      await x.wait(800);
      check("ses-enregistrements", "Carte enregistrée ici : pas annoncée comme un changement fait ailleurs", words(HERE) === "un,T,m" && !(await told()), { cartes: words(HERE), messages: await x.toasts() });
    });
    await check.step("change-ailleurs", async () => {
      await elsewhere((cards) => { cards[2].content = "ailleurs"; });
      const first = await told();
      await change(1, "deux");
      await elsewhere((cards) => cards.splice(1, 1));
      const second = await told();
      p.answer = () => false;
      await x.save();
      await x.wait(800);
      p.answer = () => true;
      const refused = { messages: await x.toasts(), etat: await x.state(), cartes: words(HERE) };
      await x.close();
      check("carte-supprimee", "Carte ouverte ici, supprimée ailleurs : une question, et si on refuse, rien n'est écrit", p.dialogs.filter((d) => /n'est plus dans le dashboard/.test(d)).length === 1 && refused.etat.ouverte && refused.cartes === "un,ailleurs", refused);
      await elsewhere((cards) => { cards[1].content = "encore"; });
      check("change-ailleurs", "Chaque changement fait ailleurs est annoncé, même après ce refus", [first, second, await told()].join() === "1,2,3", [first, second, await told()]);
    });
    await check.step("annuler", async () => {
      await x.go(OLD);
      const [before, seen] = [JSON.stringify(await p.js(`return __one("hui-root").lovelace.config`)), await told()];
      await change(1, "trois");
      await x.save();
      await x.shut();
      await x.wait(800);
      const saved = JSON.stringify(config(OLD)).includes("trois");
      await p.click(`__one("#button-undo")`);
      await x.wait(800);
      const after = { serveur: JSON.stringify(config(OLD)).includes("trois"), page: JSON.stringify(await p.js(`return __one("hui-root").lovelace.config`)) === before, annonces: (await told()) - seen };
      check("annuler", "Bouton Annuler de Home Assistant : une seule pression retire la carte enregistrée, même sur un ancien dashboard", saved && !after.serveur && after.page && !after.annonces, { saved, after });
    });
  }
};
