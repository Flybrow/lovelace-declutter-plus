"use strict";
// Écarts trouvés par les essais au hasard : les défauts connus sont mis à part, les autres
// regroupés, avec l'exemple le plus court.
const known = require("./known");

const short = (v) => {
  const text = JSON.stringify(v);
  return text && text.length > 1500 ? text.slice(0, 1500) + "…" : text;
};

function sort(where, problems) {
  const groups = {};
  const seen = {};
  problems.forEach((p) => {
    const k = known.find((x) => x.in === where && x.match(p));
    if (k) {
      seen[k.reason] = (seen[k.reason] || 0) + 1;
      return;
    }
    const key = [p.action, p.what, p.path && String(p.path).replace(/\d+/g, "n")].filter(Boolean).join(" | ");
    (groups[key] = groups[key] || []).push(p);
  });
  const lines = Object.entries(groups).sort((a, b) => b[1].length - a[1].length).map(([key, list]) => {
    const example = list.slice().sort((a, b) => short(a).length - short(b).length)[0];
    return list.length + " x " + key + "\n   graines " + [...new Set(list.map((x) => x.seed))].slice(0, 8).join(", ") + "\n   " + short(example);
  });
  return { ok: !lines.length, text: lines.join("\n"), known: Object.entries(seen).map(([reason, n]) => n + " x défaut connu : " + reason) };
}

const range = (from, count) => Array.from({ length: count }, (_, i) => from + i);
// SEED et CASES : autres cas, ou davantage (voir README)
const seedFrom = (n) => Number(process.env.SEED || n);
const caseCount = (n) => Math.round(n * Number(process.env.CASES || 1));

module.exports = { sort, range, seedFrom, caseCount };
