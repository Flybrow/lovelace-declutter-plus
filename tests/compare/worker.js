"use strict";
// Processus de comparaison : joue des parcours avec une version du plugin et renvoie l'état
// relevé après chaque geste.
const { journeys } = require("../random/journey");
const { rendering } = require("./rendering");

process.on("message", async ({ file, seeds, steps, templates }) => {
  const clean = (v) => JSON.parse(JSON.stringify(v).replace(/file:\/\/\/[^"\\ ]*?\.js(:\d+)*/g, "plugin.js"));
  const played = await journeys(seeds, { steps, plugin: file, all: true });
  const out = played.map((j) => ({ seed: j.seed, crash: j.crash, raw: j.raw, own: j.own, steps: j.steps.map((s) => ({ gesture: s.gesture, note: s.note, state: clean(s.state) })) }));
  process.send({ journeys: out, rendering: await rendering(templates, file) }, () => process.exit(0));
});
