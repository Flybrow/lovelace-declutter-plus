"use strict";
// Actions de l'utilisateur appliquées avec les fonctions du plugin (dp), sans interface :
// rapide, pour des milliers de cas. dp vient de client(...).dp.
const { clone } = require("../simulated");

const open = (dp, raw, given) => dp.draftFromTemplate("T", { raw: clone(raw), scope: "shared" }, clone(given));

const operations = {
  open: (_dp, ed) => ed,
  add: (dp, ed, a) => dp.insertDraftCard(ed, dp.draftCards(ed).length, clone(a.card)),
  paste: (dp, ed, a) => dp.insertDraftCard(ed, a.index + 1, clone(a.card)),
  duplicate: (dp, ed, a) => dp.duplicateDraftCard(ed, a.index),
  remove: (dp, ed, a) => dp.removeDraftCard(ed, a.index),
  move: (dp, ed, a) => dp.moveDraftCard(ed, a.index, a.to)
};

// Template après l'action, au format enregistré
function apply(dp, raw, given, action) {
  const ed = open(dp, raw, given);
  operations[action.kind](dp, ed, action);
  return clone(dp.draftToRaw(ed));
}

// Carte modifiée dans son éditeur : { raw, given, asked }. modify reçoit la carte affichée.
function applyEdit(dp, raw, given, index, modify, everywhere) {
  const ed = open(dp, raw, given);
  let asked = false;
  dp.replaceDraftCard(ed, index, modify(clone(dp.cardToEdit(ed, index))));
  const values = clone(dp.updateVarValues(ed, () => { asked = true; return everywhere; }));
  const own = {};
  Object.keys(values).forEach((name) => {
    if (!Object.prototype.hasOwnProperty.call(ed.defaults, name)) own[name] = values[name];
  });
  return { raw: clone(dp.draftToRaw(ed)), given: Object.assign({}, given, own), asked };
}

// Ce que le plugin affiche pour une carte du dashboard
function display(dp, raw, given) {
  const tpl = dp.normalizeTemplate(clone(raw));
  const out = clone(dp.renderTemplate(tpl, clone(given)));
  const list = out.config && Array.isArray(out.config.cards) && /^(custom:declutter-plus-grid|vertical-stack)$/.test(out.config.type);
  return { title: (list && out.config.title) || null, visibility: (list && out.config.visibility) || null, size: out.grid_options || null, cards: list ? out.config.cards : [out.config] };
}

module.exports = { open, apply, applyEdit, display, operations };
