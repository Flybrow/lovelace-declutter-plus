"use strict";
// Résultat attendu, calculé sans utiliser le code du plugin : ce que chaque carte doit
// afficher, et ce que chaque action de l'utilisateur doit changer dans le template.
const { clone, same, GRID } = require("../simulated");
const { cardsOf, isList } = require("./generate");

const VAR = /\[\[([^[\]]+)\]\]/g;
const EXACT = /^\[\[([^[\]]+)\]\]$/;
const text = (v) => (v && typeof v === "object" ? JSON.stringify(v) : String(v));
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

const defaultsOf = (raw) => (Array.isArray(raw.default) ? Object.assign({}, ...raw.default) : clone(raw.default || {}));

function fill(node, vars) {
  if (typeof node === "string") {
    const exact = node.match(EXACT);
    if (exact) return has(vars, exact[1]) ? clone(vars[exact[1]]) : node;
    return node.replace(VAR, (m, n) => (has(vars, n) ? text(vars[n]) : m));
  }
  if (Array.isArray(node)) return node.map((x) => fill(x, vars));
  if (node && typeof node === "object") return Object.fromEntries(Object.entries(node).map(([k, v]) => [fill(k, vars), fill(v, vars)]));
  return node;
}

function valuesOf(raw, given) {
  let vars = Object.assign(defaultsOf(raw), given);
  for (let i = 0; i < 10; i++) vars = fill(vars, vars);
  return vars;
}

// Ce qu'affiche une carte du dashboard : titre et conditions de l'ensemble, taille et cartes.
// La taille d'une carte unique est celle du template.
function shown(raw, given) {
  const vars = valuesOf(raw, given);
  const config = fill(raw.card, vars);
  const list = isList(config);
  return clone({
    title: (list && config.title) || null,
    visibility: (list && config.visibility) || null,
    size: raw.grid_options ? fill(raw.grid_options, vars) : null,
    cards: list ? config.cards : [config]
  });
}

const cites = (node, name) => JSON.stringify(node === undefined ? null : node).includes("[[" + name + "]]");

// Cartes d'un template, chacune avec sa taille : celle d'une carte unique est celle du template
const sizedCards = (raw) => (isList(raw.card) || !raw.grid_options ? cardsOf(raw).slice() : [Object.assign({}, raw.card, { grid_options: raw.grid_options })]);

// Réécrit les cartes (voir sizedCards) d'un template. Une seule carte lui donne sa taille ; elle
// reste dans sa pile si quelque chose y est réglé pour l'ensemble (titre, conditions…).
function withCards(raw, cards) {
  const next = clone(raw);
  const list = isList(raw.card);
  if (!list) delete next.grid_options;
  const whole = list && Object.keys(raw.card).some((k) => k !== "type" && k !== "cards" && (k !== "title" || raw.card.title));
  if (cards.length === 1 && !whole) {
    next.card = clone(cards[0]);
    if (next.card.grid_options) next.grid_options = next.card.grid_options;
    delete next.card.grid_options;
  } else {
    next.card = Object.assign(list ? next.card : {}, { type: GRID, cards: clone(cards) });
  }
  return next;
}

// Actions sur les cartes, faites directement sur le format enregistré
const actions = {
  add: (raw, { card }) => withCards(raw, sizedCards(raw).concat([card])),
  paste: (raw, { index, card }) => { const l = sizedCards(raw); l.splice(index + 1, 0, card); return withCards(raw, l); },
  duplicate: (raw, { index }) => { const l = sizedCards(raw); l.splice(index + 1, 0, l[index]); return withCards(raw, l); },
  remove: (raw, { index }) => { const l = sizedCards(raw); l.splice(index, 1); return withCards(raw, l); },
  move: (raw, { index, to }) => { const l = sizedCards(raw); l.splice(to, 0, l.splice(index, 1)[0]); return withCards(raw, l); }
};

// « Rendre un réglage variable » : le réglage prend « [[nom]] », sa valeur devient le défaut
function link(raw, path, name) {
  const next = clone(raw);
  const parent = path.slice(0, -1).reduce((n, k) => n[k], next.card);
  const key = path[path.length - 1];
  next.default = Object.assign(defaultsOf(raw), { [name]: parent[key] });
  parent[key] = "[[" + name + "]]";
  return next;
}

// ✕ sur une variable : le réglage prend sa valeur par défaut, sinon celle de cette carte
function unlink(raw, given, path) {
  const next = clone(raw);
  const parent = path.slice(0, -1).reduce((n, k) => n[k], next.card);
  const key = path[path.length - 1];
  const name = parent[key].match(EXACT)[1];
  const defaults = defaultsOf(raw);
  parent[key] = clone(has(defaults, name) ? defaults[name] : given[name]);
  return next;
}

// Applique une modification (voir change) à une carte, affichée ou du template
function applyChange(card, ch) {
  const out = clone(card);
  if (ch.kind === "size") out.grid_options = Object.assign({}, out.grid_options, { columns: ch.value });
  else if (ch.kind === "set" || ch.kind === "option") {
    const parent = ch.path.slice(0, -1).reduce((n, k) => n[k], out);
    parent[ch.path[ch.path.length - 1]] = clone(ch.value);
  } else if (ch.kind === "unset") delete out[ch.path[0]];
  else if (ch.kind === "addRow") out.entities.splice(ch.at, 0, clone(ch.value));
  else if (ch.kind === "removeRow") out.entities.splice(ch.at, 1);
  else if (ch.kind === "moveRow") out.entities.splice(ch.to, 0, out.entities.splice(ch.at, 1)[0]);
  return out;
}

// Modification d'une carte dans son éditeur : { raw, given } attendus, et question posée ?
function edit(raw, given, index, ch, everywhere) {
  const list = isList(raw.card);
  const next = clone(raw);
  const cards = list ? next.card.cards : [next.card];
  const before = cards[index];
  // carte unique : son éditeur montre la taille du template, sauf une taille variable
  const sized = !list && raw.grid_options && !/\[\[/.test(JSON.stringify(raw.grid_options));
  if (sized) before.grid_options = next.grid_options;
  const finish = (changed) => {
    if (changed) cards[index] = applyChange(before, ch);
    if (list) return next;
    next.card = cards[0];
    if (next.card.grid_options) next.grid_options = next.card.grid_options;
    delete next.card.grid_options;
    return next;
  };
  if (ch.kind === "set" || ch.kind === "size") {
    // réglage lié à une variable, même s'il est montré « [[x]] » faute de valeur à afficher
    const old = ch.path.reduce((n, k) => n && n[k], before);
    const m = typeof old === "string" && old.match(EXACT);
    if (m) {
      const name = m[1];
      const probe = clone(raw);
      const target = ch.path.slice(0, -1).reduce((n, k) => n[k], (isList(probe.card) ? probe.card.cards : [probe.card])[index]);
      target[ch.path[ch.path.length - 1]] = null;
      const defaults = defaultsOf(raw);
      const rest = Object.assign({}, defaults);
      delete rest[name];
      const asked = cites([probe.card, probe.grid_options, rest], name);
      if (!asked || everywhere) {
        if (!has(defaults, name)) return { raw: finish(false), given: Object.assign({}, given, { [name]: ch.value }), asked };
        defaults[name] = ch.value;
        next.default = defaults;
        return { raw: finish(false), given, asked };
      }
      return { raw: finish(true), given, asked };
    }
  }
  return { raw: finish(true), given, asked: false };
}

// Premier endroit où deux résultats diffèrent, en clair
function firstDifference(a, b, path) {
  path = path || [];
  if (same(a, b)) return null;
  if (a && b && typeof a === "object" && typeof b === "object" && Array.isArray(a) === Array.isArray(b)) {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const d = firstDifference(a[k], b[k], path.concat(k));
      if (d) return d;
    }
    return null; // mêmes valeurs, clés dans un autre ordre
  }
  return { path: path.join("."), expected: a, found: b };
}

module.exports = { shown, actions, edit, link, unlink, applyChange, firstDifference, defaultsOf, valuesOf };
