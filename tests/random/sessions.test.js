"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const { session } = require("./sessions");
const { sort, range, seedFrom, caseCount } = require("./report");

test("Au hasard › plusieurs gestes de gestion dans la même boîte : aucune carte n'affiche autre chose sans question", async (t) => {
  const queue = range(seedFrom(1), caseCount(24));
  const results = [];
  await Promise.all(range(0, 4).map(async () => {
    while (queue.length) results.push(await session(queue.shift()));
  }));
  const found = sort("sessions", results.flatMap((x) => x.problems.slice(0, 1).map((p) => Object.assign({ seed: x.seed }, p, { log: x.log }))));
  t.diagnostic(results.reduce((n, x) => n + x.log.length - 3, 0) + " gestes dans " + results.length + " boîtes");
  found.known.forEach((x) => t.diagnostic(x));
  assert.ok(found.ok, "\n" + found.text);
});
