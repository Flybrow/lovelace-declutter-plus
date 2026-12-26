"use strict";
// Cartes Declutter Plus imbriquées dans un template, ou côte à côte dans une pile : chaque geste
// porte sur la carte visée, et seulement elle
const { Server, client, User, run, verdict, DP, GRID, tpl, md, view, lib, look, brief, clone } = require("../simulated");

const stack = (...cards) => ({ type: "vertical-stack", cards });
async function open(system, cards) {
  const s = new Server({ system }).addDashboard("lovelace", { views: [view(cards)] }).addDashboard("mon-dash", { views: [] });
  const c = await client(s);
  return { s, c, u: await new User(c).open() };
}
// O contient une carte de N
const outer = (nested) => ({
  O: { card: { type: GRID, cards: [Object.assign(DP("N"), nested), md("Titre : [[titre]]")] } },
  N: { default: { nom: "?" }, card: md("Bonjour [[nom]]") }
});
const wider = (card) => Object.assign(card, { grid_options: { columns: 6 } });

run("Cartes imbriquées", [
  ["variable-exterieure", async () => {
    const { s, c, u } = await open(lib(outer({ variables: { nom: "[[titre]]" } })), [DP("O", { variables: { titre: "Salon" } }), DP("O", { variables: { titre: "Cuisine" } })]);
    await u.edit(0, wider);
    const { cards } = s.templates().O.card;
    verdict("variable-exterieure", "Carte imbriquée élargie : la variable du template qui la contient reste une variable, pour toutes les cartes",
      cards[0].variables.nom === "[[titre]]" && cards[0].grid_options.columns === 6, { carte: cards[0], questions: c.confirms });
  }],
  ["autre-bibliotheque", async () => {
    const system = Object.assign(lib({ O: outer({ library: "mon-dash" }).O }), { "declutter_plus_mon-dash": { version: 1, templates: { N: tpl("n") } } });
    const { s, c, u } = await open(system, [DP("O", { variables: { titre: "x" } })]);
    await u.edit(0, wider);
    verdict("autre-bibliotheque", "Carte imbriquée d'une autre « library » élargie : modifiée dans son template, sans question ni copie ailleurs",
      !!s.templates().O.card.cards[0].grid_options && !s.templates("mon-dash").O && !c.confirms.length,
      { carte: s.templates().O.card.cards[0], mon_dash: Object.keys(s.templates("mon-dash")), questions: c.confirms });
  }],
  ["ajoutee", async () => {
    const { s, u } = await open(lib({ O: { card: { type: GRID, cards: [md("Titre : [[titre]]")] } }, N: tpl("n") }), [DP("O", { variables: { titre: "Salon" } })]);
    let home;
    await u.add(DP(""), async () => {
      home = u.title;
      await u.click(/^Utiliser un template/);
      u.panel.querySelector(".tile").click();
      await u.idle();
    });
    const { cards } = s.templates().O.card;
    verdict("ajoutee", "Carte Declutter Plus ajoutée à un template : elle montre son propre accueil, le template choisi est ajouté",
      home === "Declutter Plus" && cards[1].template === "N" && cards[0].content === "Titre : [[titre]]" && u.config.variables.titre === "Salon", { ecran: home, cartes: cards, carte: u.config });
  }],
  ["boutons", async () => {
    // aperçu d'un template qui contient une carte Declutter Plus à deux cartes
    const { c, u } = await open(lib({ O: { card: { type: GRID, cards: [DP("N"), stack(DP("N")), md("fin")] } }, N: { card: { type: GRID, cards: [md("un"), md("deux")] } } }), [DP("O")]);
    const deep = (root, selector) => [...root.querySelectorAll("*")].flatMap((x) => (x.matches(selector) ? [x] : []).concat(x.shadowRoot ? deep(x.shadowRoot, selector) : []));
    const inside = (selector) => deep(u.dialog.preview, selector).length;
    const texts = look(u.dialog.preview._element).filter((x) => x.config).map((x) => x.config.content).join();
    verdict("boutons", "Aperçu : une carte Declutter Plus contenue dans le template s'affiche sans boutons ni barres à elle",
      inside(".dp-add:not(.dp-import)") === 1 && inside(".dp-import") === 1 && inside("hui-card-edit-mode") === 3 && texts === "un,deux,un,deux,fin",
      { ajouter: inside(".dp-add:not(.dp-import)"), importer: inside(".dp-import"), barres: inside("hui-card-edit-mode"), affiche: texts, erreurs: c.errors });
  }],
  ["annulee", async () => {
    const { s, u } = await open(lib(outer({})), [DP("O", { variables: { titre: "Salon" } })]);
    const before = clone(s.templates());
    await u.edit(0, wider, true);
    verdict("annulee", "Éditeur d'une carte imbriquée annulé : retour à la carte qui la contient, rien n'est modifié",
      JSON.stringify(s.templates()) === JSON.stringify(before) && u.config.template === "O" && u.config.variables.titre === "Salon" && !u.message, { carte: u.config, message: u.message });
  }]
]);

run("Pile de cartes Declutter Plus", [
  ["autre-carte", async () => {
    const both = () => open(lib({ salon: tpl("SALON"), cuisine: tpl("CUISINE") }), [stack(DP("salon"), DP("cuisine"))]);
    const brieved = (s) => Object.keys(s.templates()).map((k) => k + " = " + brief(s.templates()[k])).join(", ");
    const check = async (name, promise, act, expected) => {
      const { s, c, u } = await both();
      u.at = 1; // l'onglet de la 1re carte est ouvert ; geste dans l'aperçu de la 2e
      await act(u);
      verdict(name, promise, brieved(s) === expected, { templates: brieved(s), attendu: expected, questions: c.confirms.map((x) => x.split("\n")[0]) });
    };
    await check("pile-dupliquer", "Dupliquer dans l'aperçu de la 2e carte d'une pile : son template, pas celui de la 1re", (u) => u.duplicate(0), "salon = SALON, cuisine = CUISINE+CUISINE");
    await check("pile-supprimer", "Même chose pour Supprimer, qui supprimait le template de la 1re", (u) => u.remove(0), "salon = SALON");
    await check("pile-modifier", "Même chose pour Modifier", (u) => u.edit(0, (x) => Object.assign(x, { content: x.content + " bis" })), "salon = SALON, cuisine = CUISINE bis");
    await check("pile-ajouter", "Même chose pour « Ajouter une carte »", (u) => u.add(md("nouvelle")), "salon = SALON, cuisine = CUISINE+nouvelle");
  }],
  ["cartes-identiques", async () => {
    const card = DP("T", { variables: { texte: "A" } });
    const results = {};
    // onglet ouvert, carte modifiée dans l'aperçu
    for (const [tab, at] of [[1, 1], [0, 0], [0, 1]]) {
      const { u } = await open(lib({ T: { card: md("[[texte]]") } }), [stack(card, card)]);
      await u.tab(tab);
      u.at = at;
      await u.edit(0, (x) => Object.assign(x, { content: "B" }));
      results["onglet " + tab + ", carte " + at] = u.config.cards.map((x) => x.variables.texte).join();
    }
    verdict("cartes-identiques", "Deux cartes identiques dans une pile : seule la valeur de celle qui est modifiée change", Object.values(results).join(" ") === "A,B B,A A,B", results);
  }],
  ["deux-creations", async () => {
    const { s, u } = await open(lib({ salon: tpl("SALON") }), [stack(DP(""), DP(""))]);
    await u.create("un");
    await u.tab(1);
    await u.create("deux");
    await u.save();
    const [card] = s.dash.get("lovelace").config.views[0].sections[0].cards;
    verdict("deux-creations", "Deux templates créés dans la même pile : les deux existent après Enregistrer", !!s.templates().un && !!s.templates().deux,
      { templates: Object.keys(s.templates()), cartes: card.cards.map((x) => x.template) });
  }],
  ["onglet-voisin", async () => {
    const { s, u } = await open(lib({ salon: tpl("SALON") }), [stack(DP(""), md("autre"))]);
    await u.create("un", "Ma description");
    await u.tab(1);
    await u.tab(0);
    verdict("onglet-voisin", "Création dans une pile, onglet voisin puis retour : l'écran « Nouveau template » et sa saisie sont toujours là",
      u.title === "Nouveau template" && u.fields.join() === "un,Ma description", { ecran: u.title, champs: u.fields, message: u.message });
    await u.save();
    verdict("onglet-voisin-enregistrer", "... et Enregistrer crée le template", !!s.templates().un, Object.keys(s.templates()));
  }]
]);
