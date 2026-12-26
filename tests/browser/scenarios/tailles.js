"use strict";
// Taille des cartes, comparée à celle des mêmes cartes natives posées à côté
const { DP, md, GRID } = require("../../simulated/fixtures");

const tile = (extra) => Object.assign({ type: "tile", entity: "light.salon" }, extra);
const SIZE = { grid_options: { rows: 3, columns: 6 } };
const HIDDEN = [{ condition: "state", entity: "light.salon", state: "off" }];
const LINES = Array.from({ length: 9 }, (_, i) => "pièce " + i).join("\n\n"); // plus haut que 2 rangées
const MAP = { type: "map", entities: ["light.salon"] };

module.exports = {
  setup: () => ({
    edit: false,
    templates: {
      Haute: { card: tile(SIZE) },
      Texte: { card: md("texte") },
      Largeur: { default: { largeur: 12 }, grid_options: { columns: "[[largeur]]" }, card: tile() },
      Pile: { card: { type: "vertical-stack", cards: [md("p1"), md("p2")], visibility: HIDDEN } },
      Moities: { card: { type: GRID, cards: [tile(), tile({ entity: "light.cuisine" })] } },
      Carte: { card: MAP },
      Basse: { card: Object.assign(md(LINES), { grid_options: { rows: 2, columns: 6 } }) },
      Courte: { card: tile({ grid_options: { rows: 3, columns: 6 } }) },
      Pieces: { card: { type: GRID, cards: [DP("Basse"), DP("Courte"), DP("Basse"), DP("Courte")] } },
      Cartes: { card: { type: GRID, cards: [md("texte"), MAP, DP("Carte")] } }
    },
    cards: [
      tile(SIZE), DP("Haute"), // taille réglée dans le template
      Object.assign(md("texte"), SIZE), DP("Texte", SIZE), // taille réglée sur la carte Declutter Plus
      DP("Largeur", { variables: { largeur: "6" } }), DP("Pile"), DP("Moities"),
      MAP, DP("Carte"), DP("Cartes"), // carte sans hauteur propre : elle remplit la place donnée
      DP("Pieces") // hauteur réglée dans des templates placés dans un autre
    ]
  }),
  async run(x, check) {
    const { p } = x;
    await p.until(`__q("declutter-plus-card").length === 13 && __q("hui-tile-card").length >= 7 && __q("hui-map-card").length === 4`, 30000);
    await x.wait(2500);
    // hauteur du cadre (ha-card) des n-ièmes cartes d'un type, dans l'ordre de la page
    const heights = (tag) => p.js(`return __q("${tag}").map((c) => Math.round(__one("ha-card", c).getBoundingClientRect().height))`);
    const [native, ours] = await heights("hui-tile-card");
    check("hauteur-tuile", "Tuile réglée sur 3 rangées dans un template : même hauteur que la carte native", Math.abs(native - ours) <= 2, { native, declutter_plus: ours });
    const [nativeText, ourText] = await heights("hui-markdown-card");
    check("hauteur-texte", "Même chose quand la taille est réglée sur la carte Declutter Plus", Math.abs(nativeText - ourText) <= 2, { native: nativeText, declutter_plus: ourText });
    const width = await p.js(`const all = __q("declutter-plus-card"); const w = (e) => e.getBoundingClientRect().width; return Math.round(w(all[2]) / w(all[0]) * 100) / 100`);
    check("largeur-en-texte", "Largeur variable, « 6 » saisi en texte : la carte occupe une demi-section", Math.abs(width - 1) < 0.05, { largeur_par_rapport_a_une_demi_section: width });
    const shown = () => p.js(`/p1/.test(__text(__q("declutter-plus-card")[3]))`);
    const before = await shown();
    x.ha.setState("light.salon", "off");
    await x.wait(1500);
    const after = await shown();
    check("condition-pile", "Conditions d'affichage posées sur une pile : elle est masquée tant qu'elles ne sont pas remplies", !before && after, { avant: before, conditions_remplies: after });
    const row = await p.js(`return __q("hui-tile-card", __q("declutter-plus-card")[4]).map((c) => Math.round(c.getBoundingClientRect().top))`);
    check("moities", "Deux tuiles sans taille indiquée : côte à côte, comme dans une section", row.length === 2 && row[0] === row[1], row);
    const rooms = await p.js(`return __q("declutter-plus-card").slice(-4).map((c) => { const box = __one("ha-card", c); const r = box.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), cut: box.scrollHeight - box.clientHeight }; })`);
    const [low, short, lowNext, shortNext] = rooms;
    check("sans-chevauchement", "Contenu plus haut que la hauteur réglée dans un template d'un autre template : la carte grandit, sans chevaucher la suivante ni être coupée",
      low.bottom - low.top > 120 && low.cut <= 1 && lowNext.top >= low.bottom && low.left === lowNext.left && short.left === shortNext.left, rooms);
    check("hauteur-minimale", "Contenu plus petit : la carte prend la hauteur réglée", Math.abs(short.bottom - short.top - native) <= 2, { voulu: native, rooms });
    const maps = await heights("hui-map-card");
    check("hauteur-carte", "Carte géographique d'un template, seule, parmi d'autres ou dans un autre template : même hauteur que la carte native", maps.length === 4 && maps[0] > 100 && maps.every((h) => Math.abs(h - maps[0]) <= 2), { native: maps[0], templates: maps.slice(1) });
  }
};
