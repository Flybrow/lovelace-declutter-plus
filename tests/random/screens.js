"use strict";
// Ce que montrent les dashboards et ce que contiennent les données, pour les essais où un geste ne
// doit rien changer d'autre. Chaque template a un contenu unique, « <nom place> ».
const { shows, clone } = require("../simulated");

const contentsOf = (o) => [...new Set(JSON.stringify(o).match(/<[^>]*>/g) || [])];
// dashboards et données système
const stateOf = (s) => clone([[...s.dash].map(([path, d]) => [path, d.config]), s.system]);

// Ce qu'affiche chaque carte, dans une page neuve par dashboard : { "autre 0": "<A partagé>" }
async function display(s, dashboards) {
  const out = {};
  await Promise.all(dashboards.map(async (path) => {
    (await shows(s, path)).forEach((text, i) => { out[path + " " + i] = text; });
  }));
  return out;
}

const cardAt = (s, card) => s.cards(card.split(" ")[0])[card.split(" ")[1]];

// Relevé de départ : check(attendu) donne les écarts. attendu : { told : une question a annoncé un
// changement, fine : (avant, après) => vrai si ce changement est normal }
async function snapshot(s, dashboards) {
  const before = await display(s, dashboards);
  const texts = contentsOf(stateOf(s));
  return {
    before,
    check: async ({ told, fine } = {}) => {
      const after = await display(s, dashboards);
      const problems = [];
      Object.keys(before).forEach((card) => {
        if (told || before[card] === after[card] || (fine && fine(before[card], after[card]))) return;
        problems.push({ what: "affichage changé", card, config: cardAt(s, card), expected: before[card], found: after[card] });
      });
      const now = contentsOf(stateOf(s));
      const lost = texts.filter((x) => !now.includes(x));
      if (lost.length) problems.push({ what: "contenu perdu", found: lost });
      return problems;
    }
  };
}

module.exports = { contentsOf, stateOf, display, cardAt, snapshot };
