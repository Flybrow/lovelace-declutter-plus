"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const { creations } = require("./creations");
const { sort, range, seedFrom, caseCount } = require("./report");

test("Au hasard › créations de templates, coupures comprises : écran, carte et templates toujours justes", async (t) => {
  const queue = range(seedFrom(1), caseCount(60));
  const results = [];
  await Promise.all(range(0, 6).map(async () => {
    while (queue.length) {
      const seed = queue.shift();
      results.push(await creations(seed, { cut: seed % 3 === 0 }));
    }
  }));
  // le premier écart de chaque parcours : les suivants en découlent
  const found = sort("creations", results.flatMap((x) => x.problems.slice(0, 1).map((p) => Object.assign({ seed: x.seed }, p, { log: x.log, outages: x.outages }))));
  t.diagnostic(results.reduce((n, x) => n + x.log.length, 0) + " gestes, " + results.reduce((n, x) => n + x.outages.length, 0) + " coupures");
  found.known.forEach((x) => t.diagnostic(x));
  assert.ok(found.ok, "\n" + found.text);
});
