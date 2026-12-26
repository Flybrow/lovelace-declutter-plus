"use strict";
// Suites d'actions sur les cartes d'un template, avec les fonctions du plugin, sans interface.
// Après chacune, trois cartes du dashboard (valeurs différentes) doivent afficher ce qui est
// attendu (model.js).
const { clone } = require("../simulated");
const g = require("./generate");
const model = require("./model");
const { open, apply, applyEdit, display } = require("./operations");

function chain(dp, seed, steps) {
  const r = g.random(seed);
  const { raw, vars } = g.template(r);
  // conditions d'affichage posées sur l'ensemble des cartes
  if (g.isList(raw.card) && g.random(seed + 1e6).chance(0.15)) raw.card.visibility = [{ condition: "state", ok: true }];
  const own = g.values(r, vars, false);
  const others = [g.values(r, vars), g.values(r, vars, true)];
  const past = [];
  const problems = [];
  const add = (action, p) => problems.push(Object.assign({ seed, action: action.ch ? "edit " + action.ch.kind : action.kind }, p, { raw, own, past }));
  let [want, got, wantOwn, gotOwn] = [clone(raw), clone(raw), own, own];
  for (let k = 0; k < steps && !problems.length; k++) {
    const n = g.cardsOf(want).length;
    const index = r.int(n);
    const kind = r.pick(["open", "add", "paste", "duplicate", "edit", "edit", "edit", n > 1 ? "remove" : "edit", n > 1 ? "move" : "edit"]);
    const action = { kind, index };
    if (kind === "edit") {
      const card = clone(dp.cardToEdit(open(dp, got, gotOwn), index));
      Object.assign(action, { ch: g.change(r, card), everywhere: r.chance(0.5) });
      if (/Row$/.test(action.ch.kind) && g.ambiguous(card)) continue;
      const a = model.edit(want, wantOwn, index, action.ch, action.everywhere);
      const b = applyEdit(dp, got, gotOwn, index, (x) => model.applyChange(x, action.ch), action.everywhere);
      [want, wantOwn, got, gotOwn] = [a.raw, a.given, b.raw, b.given];
      if (a.asked !== b.asked) add(action, { what: a.asked ? "question manquante" : "question en trop" });
    } else {
      if (kind === "add" || kind === "paste") action.card = g.card(r, {}, 0);
      if (kind === "move") action.to = (index + 1 + r.int(n - 1)) % n;
      if (kind !== "open") want = model.actions[kind](want, action);
      got = apply(dp, got, gotOwn, action);
    }
    past.push(action);
    [null, ...others].forEach((values, i) => {
      const d = model.firstDifference(model.shown(want, values || wantOwn), display(dp, got, values || gotOwn));
      if (d) add(action, Object.assign({ what: i ? "affichage d'une autre carte" : "affichage de cette carte", values, got }, d));
    });
    if (want.description !== got.description) add(action, { what: "description perdue" });
  }
  return { steps: past.length, problems };
}

module.exports = { chain };
