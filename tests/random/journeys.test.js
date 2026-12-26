"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const { journeys } = require("./journey");
const { sort, range, seedFrom, caseCount } = require("./report");

test("Au hasard › parcours complets à l'écran : chaque geste a l'effet attendu, et aucun autre", async (t) => {
  const list = await journeys(range(seedFrom(1), caseCount(60)), { steps: 6 });
  const problems = list.flatMap((j) => {
    if (j.crash) return [{ seed: j.seed, what: "arrêt", found: j.crash }];
    return j.steps.flatMap((s) => s.problems.map((p) => Object.assign({ seed: j.seed, action: s.gesture, origin: j.origin }, p, { note: s.note, raw: j.raw, own: j.own, past: j.steps.map((x) => x.gesture) })));
  });
  const found = sort("journeys", problems);
  t.diagnostic(list.reduce((n, j) => n + j.steps.length, 0) + " gestes vérifiés");
  found.known.forEach((x) => t.diagnostic(x));
  assert.ok(found.ok, "\n" + found.text);
});
