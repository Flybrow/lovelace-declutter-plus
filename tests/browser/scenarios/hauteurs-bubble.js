"use strict";
// Pièces d'une maison : boutons Bubble Card d'une hauteur décimale (2,4 rangées), dans un template chacun ou posés
// directement dans la grille. Aucun ne doit chevaucher le suivant
const { DP, GRID } = require("../../simulated/fixtures");

const room = (name, size) => Object.assign({ type: "custom:bubble-card", card_type: "button", button_type: "name", name: name, icon: "mdi:sofa", card_layout: "large" }, size);
const given = (rows) => ({ grid_options: { columns: 6, rows: rows } });

module.exports = {
  setup: () => ({
    extensions: ["bubble-card.js"], edit: false,
    templates: {
      Cuisine: { card: room("Cuisine", given(2.4)) }, // hauteur réglée sur la carte du template
      Salon: Object.assign({ card: room("Salon", { rows: 2.4 }) }, given(2.4)), // ... ou sur le template
      Chambre: Object.assign({ card: room("Chambre", { rows: 2.4 }) }, given(2)), // réglée plus petite que la carte
      Bureau: { card: room("Bureau", given(3)) },
      Pieces: { card: { type: GRID, cards: [DP("Cuisine"), DP("Salon"), DP("Chambre"), DP("Bureau"), room("Entrée", given(2.4)), room("Garage", given(1.3)), room("Fin", given(1))] } }
    },
    cards: [DP("Pieces")]
  }),
  async run(x, check) {
    const { p } = x;
    await p.until(`__q("bubble-card").length === 7`, 30000);
    await x.wait(2500);
    // place réservée à chaque pièce, et ce qu'elle affiche
    const rooms = await p.js(`return __q("bubble-card").map((c) => {
      const inside = __q("*", c).map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height);
      const box = c.getBoundingClientRect();
      return { left: Math.round(box.left), top: Math.round(box.top), height: Math.round(Math.max(...inside.map((r) => r.bottom)) - box.top) };
    })`);
    if (process.env.SHOT) await p.shot(process.env.SHOT);
    const over = rooms.filter((a) => rooms.some((b) => b !== a && b.left === a.left && b.top > a.top && b.top < a.top + a.height));
    check("pieces", "Boutons Bubble Card de 2,4 rangées, dans des templates ou directement dans la grille : aucun ne chevauche le suivant", !over.length && new Set(rooms.map((r) => r.left)).size === 2, rooms);
    check("hauteurs", "Chacun a sa hauteur, à une fraction de rangée près", rooms.map((r) => r.height).join() === "146,146,146,184,146,75,56", rooms.map((r) => r.height));
  }
};
