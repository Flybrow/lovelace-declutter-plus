"use strict";
// Affichage de templates tirés au hasard sur un dashboard, hors édition puis en mode édition
const { Server, client, look, clone } = require("../simulated");
const g = require("../random/generate");

async function rendering(seeds, plugin) {
  const cases = seeds.map((seed) => {
    const r = g.random(seed);
    const { raw, vars } = g.template(r);
    return { seed, raw, values: g.values(r, vars, true) };
  });
  const out = [];
  // par paquets : une page garde un nombre raisonnable de cartes
  for (let i = 0; i < cases.length; i += 100) {
    const part = cases.slice(i, i + 100);
    const templates = Object.assign(clone(g.NESTED), Object.fromEntries(part.map((x) => ["t" + x.seed, clone(x.raw)])));
    const s = new Server({ system: { declutter_plus: { version: 1, templates } } }).addDashboard("lovelace", { views: [] });
    const c = await client(s, { plugin });
    const place = async (preview) => {
      const cards = part.map((x) => {
        const card = c.doc.createElement("hui-card");
        card.hass = c.hass;
        card.preview = preview;
        card.config = { type: "custom:declutter-plus-card", template: "t" + x.seed, variables: x.values };
        c.view.appendChild(card);
        return card;
      });
      await s.idle(60);
      return cards;
    };
    const plain = await place(false);
    const editing = await place(true);
    part.forEach((x, k) => {
      const size = plain[k]._element.getGridOptions && plain[k]._element.getGridOptions();
      out.push({ seed: x.seed, raw: x.raw, values: x.values, state: { dashboard: look(plain[k]._element), edition: look(editing[k]._element), taille: clone(size) || null } });
    });
    c.close();
  }
  return out;
}

module.exports = { rendering };
