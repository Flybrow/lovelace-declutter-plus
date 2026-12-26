"use strict";
// Petits outils communs à tous les tests
const os = require("os");

// Les tests durent quelques minutes : l'ordinateur reste utilisable, ils passent après le reste.
// Les processus et navigateurs lancés ensuite en héritent.
try {
  os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
} catch (e) {
  // refusé par le système : sans importance
}

const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Attend une condition, au plus ms. La limite se compte en tours de boucle : sur une machine
// chargée, la page ralentit et l'attente s'allonge d'autant.
async function until(test, ms) {
  for (let turn = 0; turn < (ms || 5000) / 10; turn++) {
    const value = test();
    if (value) return value;
    await wait(10);
  }
  return test();
}

// Home Assistant gèle les configs qu'il donne aux cartes : une modification directe échoue
function deepFreeze(o) {
  if (o && typeof o === "object" && !Object.isFrozen(o)) {
    Object.freeze(o);
    Object.values(o).forEach(deepFreeze);
  }
  return o;
}

// Copie de config où la valeur à cet endroit devient change(valeur) ; tout le reste est partagé, pas
// copié, comme dans Home Assistant. Erreur si la vue ou la section n'existe pas.
function changeAt(config, path, change) {
  if (!path.length) return change(config);
  if (typeof path[0] === "number" && (config || [])[path[0]] === undefined) throw new Error("Cannot edit missing item: " + path[0]);
  const copy = Array.isArray(config) ? config.slice() : Object.assign({}, config);
  copy[path[0]] = changeAt(copy[path[0]], path.slice(1), change);
  return copy;
}

// Tous les mélanges de ces listes
const mix = (...lists) => lists.reduce((all, list) => all.flatMap((x) => list.map((y) => [...x, y])), [[]]);

// Joue chaque cas, plusieurs à la fois : ils passent leur temps à attendre. Rend { cas : résultat }
async function play(cases, act) {
  const seen = Object.fromEntries(cases.map((x) => [x.join(", "), null]));
  const left = cases.slice();
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (left.length) {
      const x = left.shift();
      seen[x.join(", ")] = await act(...x);
    }
  }));
  return seen;
}

// Résultats de play, tous comme voulu ; sinon, ceux qui ne le sont pas
const all = (seen, want) => Object.entries(seen).every(([id, x]) => same(x, want(id)));
const wrong = (seen, want) => Object.entries(seen).filter(([id, x]) => !same(x, want(id))).map(([id, x]) => id + " -> " + JSON.stringify(x) + ", voulu " + JSON.stringify(want(id)));

module.exports = { clone, same, wait, until, deepFreeze, changeAt, mix, play, all, wrong };
