"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const { hurry } = require("./hurry");
const { sort, range, seedFrom, caseCount } = require("./report");

test("Au hasard › gestes enchaînés sans attendre, puis Enregistrer aussitôt : rien de perdu, rien de travers", async (t) => {
  const queue = range(seedFrom(1), caseCount(40));
  const results = [];
  await Promise.all(range(0, 4).map(async () => {
    while (queue.length) results.push(await hurry(queue.shift()));
  }));
  const found = sort("hurry", results.flatMap((x) => x.problems.slice(0, 1).map((p) => Object.assign({ seed: x.seed }, p, { log: x.log }))));
  t.diagnostic(results.length + " enregistrements");
  found.known.forEach((x) => t.diagnostic(x));
  assert.ok(found.ok, "\n" + found.text);
});
