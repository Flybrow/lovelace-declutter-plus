"use strict";
// Deux personnes changent la même carte, chacune à partir de la même version : les deux changements sont réunis
// (withChanges). Le modèle fait leurs gestes l'un après l'autre sur une seule carte : le résultat est le même. Leurs
// gestes portent sur des réglages différents ; pour le même réglage, voir regression/simultaneous.test.js.
const { clone, same, DP_TYPE, GRID } = require("../simulated");
const { random } = require("./generate");

const STACKS = ["vertical-stack", GRID];
// chaque carte a un numéro, écrit dans un réglage que les gestes ne changent pas
const make = {
  tile: (id) => ({ type: "tile", entity: "light.n" + id, name: "carte" }),
  markdown: (id) => ({ type: "markdown", content: "n" + id }),
  template: (id) => ({ type: DP_TYPE, template: "T", variables: { id: "n" + id, v: 0 } }),
  stack: (id, cards) => ({ type: "vertical-stack", title: "n" + id, cards })
};
const idOf = (x) => x.title || x.content || (x.entity || "").replace("light.", "") || (x.variables || {}).id;
// cartes d'une pile, et de celles qu'elle contient : [{ list, card, id }]
const inside = (root) => (root.cards || []).flatMap((card) => [{ list: root.cards, card, id: idOf(card) }].concat(inside(card)));
const find = (root, id) => inside(root).find((x) => x.id === id);
const text = (x) => (x.cards ? (idOf(x) || "pile") + "(" + x.cards.map(text).join() + ")" : idOf(x) || x.type);

// Carte de départ : une carte Declutter Plus, ou une pile
function start(r, next) {
  const card = () => make[r.pick(["tile", "markdown", "template"])](next());
  if (r.chance(0.3)) return Object.assign({ type: DP_TYPE, template: "T", variables: { a: 1, b: 2, c: 3 } }, r.chance(0.5) ? { grid_options: { columns: 6, rows: 2 } } : {});
  const cards = r.list(2, 5, card);
  if (r.chance(0.4)) cards.splice(r.int(cards.length), 0, make.stack(next(), r.list(1, 3, card)));
  return { type: r.pick(STACKS), theme: "clair", cards };
}

// Gestes : [ce qu'il change, description, (carte) => …]. Chaque valeur est nouvelle.
function gestures(r, root, next) {
  const own = (key, name, set) => [key + ":" + name, key + " " + name, set];
  const setOrRemove = (key, name) => {
    const value = r.chance(0.3) ? undefined : 100 + next();
    return own(key, name, (x) => {
      const holder = key === "réglage" ? x : (x[key] = Object.assign({}, x[key]));
      if (value === undefined) delete holder[name];
      else holder[name] = value;
    });
  };
  const list = [() => setOrRemove("réglage", r.pick(["icon", "theme", "color"]))];
  if (!root.cards) {
    return list.concat(() => setOrRemove("variables", r.pick(["a", "b", "c", "d"])), () => setOrRemove("grid_options", r.pick(["columns", "rows"])));
  }
  const places = inside(root);
  const pick = () => r.pick(places);
  return list.concat(
    ...[0, 1].map(() => [
      () => {
        const { id } = pick();
        const value = next();
        return ["carte:" + id, "change " + id, (x) => { find(x, id).card.color = value; }];
      },
      () => {
        const { id } = pick();
        const value = next();
        return ["carte:" + id, "change une variable de " + id, (x) => { const { card } = find(x, id); card.variables = Object.assign({}, card.variables, { v: value }); }];
      },
      () => {
        const { id, card } = pick();
        // une pile retirée emporte ses cartes
        return ["carte:" + [id, ...inside(card).map((x) => x.id)].join(" carte:"), "retire " + id, (x) => { const { list: from, card: gone } = find(x, id); from.splice(from.indexOf(gone), 1); }, "place"];
      },
      () => {
        const { id } = pick();
        const added = make[r.pick(["tile", "markdown", "template"])](next());
        return ["après:" + id, "ajoute " + idOf(added) + " après " + id, (x) => { const { list: to, card } = find(x, id); to.splice(to.indexOf(card) + 1, 0, clone(added)); }, "place"];
      }
    ]),
    () => {
      const { id } = pick();
      const isFirst = r.chance(0.5);
      return ["carte:" + id, "déplace " + id + (isFirst ? " au début" : " à la fin"), (x) => { const { list: from, card } = find(x, id); from.splice(from.indexOf(card), 1); from.splice(isFirst ? 0 : from.length, 0, card); }, "déplacement"];
    }
  );
}

// Une suite de gestes : [clés changées, descriptions, (carte) => carte changée]
function person(r, root, next, count) {
  const all = [];
  for (let i = 0; i < count; i++) {
    const act = r.pick(gestures(r, root, next))();
    if (all.every((x) => !clash(x, act))) all.push(act);
  }
  return all;
}
// même réglage, même carte, ou deux ajouts au même endroit (leur ordre est alors libre)
const keysOf = (act) => act[0].split(/ (?=carte:)/);
const clash = (a, b) => keysOf(a).some((x) => keysOf(b).some((y) => x === y || x.replace("après:", "carte:") === y.replace("après:", "carte:")));
const apply = (root, acts) => acts.reduce((x, act) => { act[2](x); return x; }, clone(root));

function merge(dp, seed) {
  const r = random(seed);
  let id = 0;
  const next = () => ++id;
  const old = start(r, next);
  const [theirs, ours] = [person(r, old, next, 1 + r.int(3)), person(r, old, next, 1 + r.int(3))];
  const isMoved = (acts) => acts.some((x) => x[3] === "déplacement");
  const isPlaced = (acts) => acts.some((x) => x[3]);
  // un déplacement change la place de toutes les autres : l'autre personne ne fait alors que changer des réglages
  const free = ours.filter((x) => !theirs.some((y) => clash(x, y)) && !(isMoved(theirs) && x[3]) && !(x[3] === "déplacement" && isPlaced(theirs)));
  const [a, b] = [apply(old, theirs), apply(old, free)];
  const want = apply(a, free);
  const log = [text(old), "ailleurs : " + theirs.map((x) => x[1]).join(", "), "ici : " + free.map((x) => x[1]).join(", ")];
  const problems = [];
  const check = (what, got, expected) => {
    if (!same(got, expected)) problems.push({ seed, action: what, what: text(got) === text(expected) ? "un réglage" : "les cartes", log, attendu: expected, obtenu: got });
  };
  check("réunis", dp.withChanges(clone(a), clone(old), clone(b)), want);
  check("même changement des deux côtés", dp.withChanges(clone(b), clone(old), clone(b)), b);
  check("rien ailleurs", dp.withChanges(clone(old), clone(old), clone(b)), b);
  check("rien ici", dp.withChanges(clone(a), clone(old), clone(old)), a);
  return { problems, count: theirs.length + free.length };
}

module.exports = { merge };
