"use strict";
// Essais sur les vraies interfaces de Home Assistant, dans un navigateur sans fenêtre.
//
//   node browser/run.js                          tous les scénarios, toutes les versions
//   node browser/run.js parcours,menus 2027.1    certains scénarios, certaines versions
//
// Trois navigateurs à la fois au plus. Une capture d'écran est gardée dans .cache/captures en cas
// d'échec. Défaut connu : voir knownBug dans simulated/suite.js, même principe.
const fs = require("fs");
const path = require("path");
const { VERSIONS, frontend } = require("./frontend");
const { session } = require("./session");
const { wait } = require("../simulated/tools");

const AT_ONCE = 3;
const LIMIT_MS = 150000; // un scénario

const all = fs.readdirSync(path.join(__dirname, "scenarios")).filter((x) => /\.js$/.test(x)).map((x) => x.slice(0, -3));
const [names, versions] = [[process.argv[2], all], [process.argv[3], Object.keys(VERSIONS)]].map(([given, fallback]) => (given ? given.split(",") : fallback));

async function play(name, version) {
  const { setup, run } = require("./scenarios/" + name);
  const results = [];
  let x = null;
  const note = (bug) => (id, promise, ok, detail) => { results.push({ id, promise, ok: !!ok, detail, bug }); };
  const check = note(false);
  check.knownBug = note(true);
  // erreur que l'interface laisse dans la console, attendue dans ce scénario
  const allowed = [];
  check.allowError = (pattern) => allowed.push(pattern);
  // étape indépendante : si elle s'interrompt, les suivantes continuent, éditeurs refermés
  check.step = async (id, fn) => {
    try {
      await fn();
    } catch (e) {
      results.push({ id, promise: "l'étape va au bout", ok: false, detail: { erreur: String(e && e.message).slice(0, 500), etat: await x.state().catch(() => null), capture: await x.shot(id).catch(() => null) } });
      await x.close().catch(() => {});
    }
  };
  try {
    x = await session(version, name, setup(version));
    const done = await Promise.race([
      run(x, check).then(() => true, (e) => { results.push({ id: "scenario", promise: "le scénario va au bout", ok: false, detail: String(e && e.stack).slice(0, 800) }); return true; }),
      wait(LIMIT_MS)
    ]);
    if (!done) results.push({ id: "scenario", promise: "le scénario se termine", ok: false, detail: "arrêté après " + LIMIT_MS / 1000 + " s" });
    const errors = x.p.errors.filter((e) => /declutter-plus/.test(e) && !allowed.some((a) => a.test(e)));
    if (errors.length) results.push({ id: "erreurs", promise: "aucune erreur JavaScript de l'extension", ok: false, detail: errors.slice(0, 3) });
    if (x.ha.unknown.size) console.log("  commandes que le faux serveur ne connaît pas : " + [...x.ha.unknown].join(", "));
  } catch (e) {
    results.push({ id: "scenario", promise: "le scénario démarre", ok: false, detail: String(e && e.stack).slice(0, 800) });
  } finally {
    if (x) await x.stop();
  }
  return results;
}

async function main() {
  const start = Date.now();
  for (const version of versions) await frontend(version); // téléchargées avant de mesurer quoi que ce soit
  const queue = versions.flatMap((version) => names.map((name) => ({ name, version })));
  const total = { ok: 0, failed: 0 };
  const bugs = {};
  const next = async () => {
    while (queue.length) {
      const { name, version } = queue.shift();
      const results = await play(name, version);
      const failed = results.filter((r) => (r.bug ? r.ok : !r.ok));
      results.filter((r) => r.bug && !r.ok).forEach((r) => {
        (bugs[r.promise] = bugs[r.promise] || []).push(version);
        if (process.env.DETAILS) console.log("  " + version + " " + r.id + " : " + JSON.stringify(r.detail));
      });
      total.ok += results.filter((r) => r.ok && !r.bug).length;
      total.failed += failed.length;
      console.log((failed.length ? "✖ " : "✔ ") + name + " " + version);
      failed.forEach((r) => console.log("    " + r.id + " : " + (r.bug ? "défaut corrigé, remplacer check.knownBug par check — " : "") + r.promise + "\n      " + JSON.stringify(r.detail)));
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, next));
  const known = Object.keys(bugs);
  if (known.length) console.log("\n" + known.length + " défaut(s) connu(s), pas encore corrigé(s) :\n" + known.map((k) => "  - " + k + " (" + bugs[k].join(", ") + ")").join("\n"));
  console.log("\n" + (total.failed ? "✖ " + total.failed + " échec(s), " : "✔ ") + total.ok + " contrôles réussis en " + Math.round((Date.now() - start) / 1000) + " s");
  return total.failed ? 1 : 0;
}

main().then((code) => process.exit(code), (e) => {
  console.error(e);
  process.exit(2);
});
