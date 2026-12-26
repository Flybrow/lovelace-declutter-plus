"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const { Server, client } = require("../simulated");
const { chain } = require("./cards");
const { sort, range, seedFrom, caseCount } = require("./report");

test("Au hasard › suites d'actions sur les cartes d'un template : seul ce qui est modifié change", async (t) => {
  const c = await client(new Server().addDashboard("lovelace", { views: [] }));
  let steps = 0;
  const problems = range(seedFrom(1), caseCount(1500)).flatMap((seed) => {
    const result = chain(c.dp, seed, 6);
    steps += result.steps;
    return result.problems;
  });
  c.close();
  const found = sort("cards", problems);
  t.diagnostic(steps + " actions vérifiées sur trois cartes");
  found.known.forEach((x) => t.diagnostic(x));
  assert.ok(found.ok, "\n" + found.text);
});
