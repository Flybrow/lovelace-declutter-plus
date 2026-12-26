"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const { together } = require("./together");
const { sort, range, seedFrom, caseCount } = require("./report");

test("Au hasard › deux onglets en même temps, coupures comprises : rien de perdu ni en double", async (t) => {
  const queue = range(seedFrom(1), caseCount(60));
  const results = [];
  await Promise.all(range(0, 6).map(async () => {
    while (queue.length) results.push(await together(queue.shift(), { pause: 200 }));
  }));
  // écritures au même instant : limite du stockage de Home Assistant (voir watch)
  const clean = results.filter((x) => !x.collisions);
  const problems = clean.flatMap((x) =>
    // après une question, garder sa version retire ce que l'autre avait fait : c'est ce qui est dit
    x.problems.filter((p) => !/après une question/.test(p.what)).map((p) => Object.assign({ seed: x.seed, retried: x.log.some((o) => o.id === p.id && o.retried) }, p, { log: x.log }))
  );
  const found = sort("together", problems);
  t.diagnostic(results.reduce((n, x) => n + x.log.length, 0) + " gestes, " + clean.length + " essais sans écriture simultanée sur " + results.length);
  found.known.forEach((x) => t.diagnostic(x));
  assert.ok(found.ok, "\n" + found.text);
  assert.ok(clean.length > results.length / 2, "trop d'écritures simultanées pour conclure");
});
