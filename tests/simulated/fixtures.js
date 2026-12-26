"use strict";
// Configs courantes des tests
const DP_TYPE = "custom:declutter-plus-card";
const GRID = "custom:declutter-plus-grid";
const CARD0 = ["views", 0, "sections", 0, "cards", 0];
const CARD1 = ["views", 0, "sections", 0, "cards", 1];

const DP = (template, extra) => Object.assign({ type: DP_TYPE, template }, extra);
const md = (text) => ({ type: "markdown", content: text });
// template à une carte, puis à plusieurs cartes (textes ou configs)
const tpl = (text) => ({ card: md(text) });
const grid = (...cards) => ({ card: { type: GRID, cards: cards.map((x) => (typeof x === "string" ? md(x) : x)) } });
const view = (cards, extra) => Object.assign({ title: "Accueil", sections: [{ type: "grid", cards }] }, extra);
// contenu d'un template en bref : « a+b » pour deux cartes
const brief = (raw) => (raw && raw.card ? (Array.isArray(raw.card.cards) ? raw.card.cards : [raw.card]).map((x) => (x && (x.content || x.template || x.entity || x.type)) || String(x)).join("+") : null);
// données système qui contiennent ces templates
const lib = (templates) => ({ declutter_plus: { version: 1, templates } });

module.exports = { DP_TYPE, GRID, CARD0, CARD1, DP, md, tpl, grid, view, brief, lib };
