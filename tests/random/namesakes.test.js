"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const { namesakes } = require("./namesakes");
const { sort, range, seedFrom, caseCount } = require("./report");

test("Au hasard › dashboards pleins de templates du même nom : aucune carte n'affiche autre chose sans question", async (t) => {
  const queue = range(seedFrom(1), caseCount(60));
  const results = [];
  await Promise.all(range(0, 4).map(async () => {
    while (queue.length) results.push(await namesakes(queue.shift()));
  }));
  const done = results.filter(Boolean);
  const found = sort("namesakes", done.flatMap((x) => x.problems.slice(0, 1).map((p) => Object.assign({ seed: x.seed }, p, { log: x.log }))));
  t.diagnostic(done.length + " gestes possibles sur " + results.length);
  found.known.forEach((x) => t.diagnostic(x));
  assert.ok(found.ok, "\n" + found.text);
  assert.ok(done.length > results.length / 4, "trop de gestes impossibles pour conclure");
});
