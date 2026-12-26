"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const { Server, client } = require("../simulated");
const { merge } = require("./merge");
const { sort, range, seedFrom, caseCount } = require("./report");

test("Au hasard › même carte changée par deux personnes : rien de ce que l'une ou l'autre a fait ne manque", async (t) => {
  const c = await client(new Server().addDashboard("lovelace", { views: [] }));
  let count = 0;
  const problems = range(seedFrom(1), caseCount(1500)).flatMap((seed) => {
    const result = merge(c.dp, seed);
    count += result.count;
    return result.problems;
  });
  c.close();
  const found = sort("merge", problems);
  t.diagnostic(count + " changements réunis");
  found.known.forEach((x) => t.diagnostic(x));
  assert.ok(found.ok, "\n" + found.text);
});
