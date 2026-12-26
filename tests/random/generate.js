"use strict";
// Cas tirés au hasard, mais reproductibles : une même graine donne toujours les mêmes cas.
const { clone, GRID, DP_TYPE } = require("../simulated");

// Générateur mulberry32
function random(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const r = {
    int: (n) => Math.floor(next() * n),
    chance: (p) => next() < p,
    pick: (list) => list[r.int(list.length)],
    list: (min, max, make) => Array.from({ length: min + r.int(max - min + 1) }, (_, i) => make(i))
  };
  return r;
}

const ENTITIES = ["light.salon", "light.cuisine", "switch.prise", "sensor.temp", "light.bureau"];
const TEXTS = ["Salon", "Cuisine", "", "a [b] c", "Été à 20 €", "0", "true", "x: y", "mdi:lamp", "$& $1", "ligne 1\nligne 2"];
const NAMES = ["entity", "nom", "taille", "x-1", "Couleur"];

// Templates que les cartes d'un template peuvent utiliser à leur tour (cartes imbriquées)
const NESTED = {
  N: { default: { texte: "N" }, card: { type: "tile", entity: "[[objet]]", name: "[[texte]]" } },
  M: { card: { type: GRID, cards: [{ type: "markdown", content: "[[texte]]" }, { type: "button", entity: "[[objet]]" }] } }
};

const scalar = (r, kind) =>
  kind === "entity" ? r.pick(ENTITIES) : kind === "number" ? r.pick([0, 1, 5, 42, -3, 1.5]) : kind === "boolean" ? r.chance(0.5) : r.pick(TEXTS);

// Variables : { nom: { kind, def } } ; def absent = sans valeur par défaut
function variables(r) {
  const vars = {};
  r.list(0, 4, () => r.pick(NAMES)).forEach((name) => {
    if (vars[name]) return;
    const kind = r.pick(["entity", "entity", "text", "text", "number", "boolean", "object"]);
    const v = { kind };
    const known = Object.keys(vars).filter((n) => vars[n].kind !== "object");
    if (kind === "object") v.def = r.pick([{ action: "toggle" }, ["light.salon", "light.cuisine"]]);
    else if (r.chance(0.7)) v.def = kind === "text" && known.length && r.chance(0.3) ? "de [[" + r.pick(known) + "]]" : scalar(r, kind);
    vars[name] = v;
  });
  return vars;
}

// Réglage d'une carte : valeur fixe, « [[x]] » ou texte qui cite une variable
function leaf(r, kind, vars) {
  const fit = Object.keys(vars).filter((n) => vars[n].kind === kind);
  if (fit.length && r.chance(0.5)) return "[[" + r.pick(fit) + "]]";
  const any = Object.keys(vars).filter((n) => vars[n].kind !== "object");
  if (kind === "text" && any.length && r.chance(0.35)) return r.pick(["", "le "]) + "[[" + r.pick(any) + "]] fin";
  return scalar(r, kind);
}

function row(r, vars) {
  if (r.chance(0.15)) return { type: "divider" };
  if (r.chance(0.5)) return leaf(r, "entity", vars);
  return Object.assign({ entity: leaf(r, "entity", vars) }, r.chance(0.6) ? { name: leaf(r, "text", vars) } : {});
}

function card(r, vars, depth) {
  const kind = r.pick(["tile", "tile", "markdown", "entities", "entities", "button", depth ? "tile" : "stack", "nested", "nested"]);
  let out;
  if (kind === "tile") out = Object.assign({ type: "tile", entity: leaf(r, "entity", vars) }, r.chance(0.5) ? { name: leaf(r, "text", vars) } : {}, r.chance(0.3) ? { vertical: leaf(r, "boolean", vars) } : {});
  else if (kind === "markdown") out = { type: "markdown", content: leaf(r, "text", vars) };
  else if (kind === "entities") out = Object.assign({ type: "entities" }, r.chance(0.4) ? { title: leaf(r, "text", vars) } : {}, { entities: r.list(1, 4, () => row(r, vars)) });
  else if (kind === "button") out = { type: "button", entity: leaf(r, "entity", vars), tap_action: { action: "perform-action", data: { brightness: leaf(r, "number", vars) } } };
  else if (kind === "nested") out = { type: DP_TYPE, template: r.pick(["N", "M"]), variables: Object.assign({ objet: leaf(r, "entity", vars) }, r.chance(0.7) ? { texte: leaf(r, "text", vars) } : {}) };
  else out = { type: "horizontal-stack", cards: r.list(1, 2, () => card(r, vars, 1)) };
  if (!depth && r.chance(0.3)) out.grid_options = Object.assign({ columns: r.chance(0.3) ? leaf(r, "number", vars) : r.pick([3, 4, 6, 12, "full"]) }, r.chance(0.3) ? { rows: r.pick(["auto", 2]) } : {});
  if (!depth && r.chance(0.1)) out.visibility = [{ condition: "state", ok: r.chance(0.5) }];
  return out;
}

// Template complet, au format enregistré
function template(r) {
  const vars = variables(r);
  const raw = {};
  if (r.chance(0.3)) raw.description = "Description";
  const withDefault = Object.keys(vars).filter((n) => vars[n].def !== undefined);
  if (withDefault.length) {
    const defaults = {};
    withDefault.forEach((n) => { defaults[n] = clone(vars[n].def); });
    // decluttering-card : liste de { nom: valeur }
    raw.default = r.chance(0.25) ? Object.entries(defaults).map(([k, v]) => ({ [k]: v })) : defaults;
  }
  const labelled = Object.keys(vars).filter(() => r.chance(0.3));
  if (labelled.length) raw.fields = Object.fromEntries(labelled.map((n) => [n, { label: "Libellé " + n, selector: { text: {} } }]));
  if (r.chance(0.25)) raw.grid_options = { columns: vars.taille && vars.taille.kind === "number" && r.chance(0.5) ? "[[taille]]" : r.pick([6, 12, "full"]) };
  const shape = r.pick(["single", "single", "grid", "grid", "grid", "stack"]);
  if (shape === "single") {
    raw.card = card(r, vars, 0);
    delete raw.card.grid_options; // carte unique : sa taille est celle du template
  } else {
    raw.card = Object.assign({ type: shape === "grid" ? GRID : "vertical-stack" }, r.chance(0.35) ? { title: leaf(r, "text", vars) } : {}, { cards: r.list(1, 4, () => card(r, vars, 0)) });
  }
  return { raw, vars };
}

// Valeurs données par une carte du dashboard. missing : laisse parfois une variable sans valeur
function values(r, vars, missing) {
  const out = {};
  Object.keys(vars).forEach((n) => {
    if (vars[n].kind === "object") return;
    if (vars[n].def === undefined ? !(missing && r.chance(0.2)) : r.chance(0.4)) out[n] = scalar(r, vars[n].kind);
  });
  return out;
}

const isList = (config) => !!config && (config.type === GRID || config.type === "vertical-stack") && Array.isArray(config.cards);
const cardsOf = (raw) => (isList(raw.card) ? raw.card.cards : [raw.card]);

// Réglages modifiables d'une carte : chemins de ses valeurs simples, sauf types et templates
function leaves(node, path, out) {
  out = out || [];
  path = path || [];
  if (node && typeof node === "object") Object.keys(node).forEach((k) => k !== "type" && k !== "template" && leaves(node[k], path.concat(Array.isArray(node) ? Number(k) : k), out));
  else if (path.length) out.push(path);
  return out;
}

// Une modification faite par l'utilisateur dans l'éditeur de la carte, sous une forme qui
// s'applique aussi bien à la carte affichée qu'à celle du template : { kind, path, value… }
function change(r, shown) {
  const paths = leaves(shown).filter((p) => p[0] !== "grid_options" && p[0] !== "visibility");
  const rows = Array.isArray(shown.entities) ? shown.entities : null;
  const kind = !paths.length ? "option" : r.pick(["set", "set", "set", "set", "option", "unset", "size", rows ? "addRow" : "set", rows && rows.length > 1 ? "removeRow" : "set", rows && rows.length > 1 ? "moveRow" : "set"]);
  if (kind === "option") return { kind, path: ["option_" + r.int(3)], value: r.pick(["neuf", 7, true]) };
  if (kind === "size") {
    const value = 2 + r.int(10);
    return { kind, path: ["grid_options", "columns"], value: shown.grid_options && shown.grid_options.columns === value ? value + 1 : value };
  }
  if (kind === "unset") return { kind, path: ["name"] };
  if (kind === "addRow") return { kind, at: r.int(rows.length + 1), value: r.pick(["light.ajoutee", { entity: "light.ajoutee", name: "Ajoutée" }]) };
  if (kind === "removeRow") return { kind, at: r.int(rows.length) };
  if (kind === "moveRow") {
    const at = r.int(rows.length);
    return { kind, at, to: (at + 1 + r.int(rows.length - 1)) % rows.length };
  }
  const path = r.pick(paths);
  const old = path.reduce((n, k) => n[k], shown);
  const make = (id) => (typeof old === "number" ? 100 + id : typeof old === "boolean" ? !old : /^[a-z_]+\.[a-z0-9_]+$/.test(old) ? "light.nouvelle_" + id : "nouveau texte " + id);
  const id = r.int(1000);
  return { kind: "set", path, value: make(id) === old ? make(id + 1) : make(id) };
}

// Lignes identiques dans une liste : rien ne dit laquelle a été déplacée ou retirée
function ambiguous(shown) {
  const rows = (shown.entities || []).map((x) => (x && x.entity) || (typeof x === "string" ? x : JSON.stringify(x)));
  return new Set(rows).size !== rows.length;
}

module.exports = { ambiguous, random, template, values, card, change, cardsOf, isList, leaves, NESTED, ENTITIES, DP_TYPE };
