"use strict";
// Défauts connus, pas encore corrigés : les essais au hasard les signalent sans échouer. Une ligne :
// { in: essai, reason: texte affiché, match: (problème) => vrai }.
// Corriger un défaut = retirer sa ligne ici ; s'il revient, les tests échouent.

// « <B système>+<C 1.x> » devenu « <B système>+<C système> »
const movedInside = (expected, found) => {
  const [a, b] = [expected, found].map((x) => String(x).split("+"));
  const isMoved = (x, i) => /^<\w+ 1\.x>$/.test(x) && b[i] === x.replace("1.x", "système");
  return a.length > 1 && a.length === b.length && a.some(isMoved) && a.every((x, i) => x === b[i] || isMoved(x, i));
};

module.exports = [
  {
    in: "sessions",
    reason: "template 1.x d'un dashboard, contenu dans un template partagé : renommé ou déplacé, celui du même nom du stockage système s'affiche à sa place",
    match: (x) => x.what === "affichage changé" && movedInside(x.expected, x.found)
  }
];
