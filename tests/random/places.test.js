"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const { places } = require("./places");
const { sort, range, seedFrom, caseCount } = require("./report");

test("Au hasard › cartes enregistrées pendant que leur dashboard change : chacune à sa place, rien d'autre ne bouge", async (t) => {
  const queue = range(seedFrom(1), caseCount(60));
  const results = [];
  await Promise.all(range(0, 4).map(async () => {
    while (queue.length) results.push(await places(queue.shift()));
  }));
  const found = sort("places", results.flatMap((x) => x.problems.slice(0, 1).map((p) => Object.assign({ seed: x.seed }, p, { log: x.log }))));
  t.diagnostic(results.reduce((n, x) => n + x.log.length - 4, 0) + " gestes");
  found.known.forEach((x) => t.diagnostic(x));
  assert.ok(found.ok, "\n" + found.text);
});
