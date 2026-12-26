"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const { journeys } = require("./journey");
const { sort, range, seedFrom, caseCount } = require("./report");

test("Au hasard › parcours avec des coupures de connexion : même résultat que sans, et aucune erreur", async (t) => {
  const list = await journeys(range(seedFrom(1), caseCount(30)), { steps: 5, outages: true });
  const problems = list.flatMap((j) => {
    if (j.crash) return [{ seed: j.seed, what: "arrêt", found: j.crash }];
    return j.steps.flatMap((s) => {
      const told = s.state.messages.filter((x) => /Erreur|coupée|indisponible/.test(x));
      const found = told.length ? s.problems.concat({ what: "message d'erreur", found: told }) : s.problems;
      return found.map((p) => Object.assign({ seed: j.seed, action: s.gesture, origin: j.origin }, p, { note: s.note, outages: j.outages }));
    });
  });
  const found = sort("outages", problems);
  t.diagnostic(list.reduce((n, j) => n + j.steps.length, 0) + " gestes, " + list.reduce((n, j) => n + (j.outages || []).length, 0) + " coupures");
  found.known.forEach((x) => t.diagnostic(x));
  assert.ok(found.ok, "\n" + found.text);
});
