"use strict";
// Compare la version en cours avec la dernière version publiée (dernier tag) : les mêmes
// parcours d'utilisateur et les mêmes templates, tirés au hasard, sont joués avec les deux.
// Toute différence doit être voulue : elle est approuvée dans accepted.json, avec sa raison.
//
//   node compare/compare.js                      compare ; échoue si une différence n'est pas approuvée
//   node compare/compare.js --show "groupe"      montre des exemples d'un groupe
//   node compare/compare.js --accept "groupe" --reason "pourquoi c'est voulu"
//   options : --ref v2.0.5   --journeys 240   --steps 6   --templates 1500
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const { execFileSync, fork } = require("child_process");
const { PLUGIN } = require("../simulated/plugin");
const { firstDifference } = require("../random/model"); // charge aussi simulated/tools.js : priorité basse

const ACCEPTED = path.join(__dirname, "accepted.json");
const CACHE = path.join(__dirname, "..", ".cache", "compare");

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const i = args.indexOf("--" + name);
  return i === -1 ? fallback : args[i + 1];
};
const git = (...a) => execFileSync("git", a, { cwd: path.join(__dirname, "..", ".."), encoding: "utf8", maxBuffer: 1 << 26 });

function reference() {
  const tag = option("ref") || git("describe", "--tags", "--abbrev=0", "--match", "v*").trim();
  fs.mkdirSync(CACHE, { recursive: true });
  const file = path.join(CACHE, tag.replace(/[^\w.-]/g, "_") + ".js");
  fs.writeFileSync(file, git("show", tag + ":declutter-plus.js"));
  return { tag, file };
}

// Résultats gardés tant que le plugin, les tests et les options n'ont pas changé : --show et
// --accept répondent aussitôt, et la version publiée n'est rejouée qu'une fois
const TOOLS = ["simulated", "random", "compare"].flatMap((dir) => fs.readdirSync(path.join(__dirname, "..", dir)).map((name) => path.join(__dirname, "..", dir, name))).filter((name) => /\.js$/.test(name) && !/(\.test|known)\.js$/.test(name));
async function remember(file, options, compute) {
  const hash = crypto.createHash("sha256");
  [file, ...TOOLS].forEach((name) => hash.update(fs.readFileSync(name)));
  const stored = path.join(CACHE, "result-" + hash.update(options).digest("hex").slice(0, 16) + ".json");
  if (fs.existsSync(stored)) return JSON.parse(fs.readFileSync(stored, "utf8"));
  const result = await compute();
  const age = (name) => fs.statSync(path.join(CACHE, name)).mtimeMs;
  fs.readdirSync(CACHE).filter((name) => /^result-/.test(name)).sort((a, b) => age(b) - age(a)).slice(5).forEach((name) => fs.unlinkSync(path.join(CACHE, name)));
  fs.writeFileSync(stored, JSON.stringify(result));
  return result;
}

const range = (from, n) => Array.from({ length: n }, (_, i) => from + i);
const share = (list, n) => range(0, n).map((k) => list.filter((_, i) => i % n === k));

function play(file, seeds, templates, steps) {
  return new Promise((resolve, reject) => {
    const child = fork(path.join(__dirname, "worker.js"), { stdio: ["ignore", "ignore", "inherit", "ipc"], serialization: "advanced" });
    let result = null;
    child.on("message", (m) => { result = m; });
    child.on("exit", (code) => (result ? resolve(result) : reject(new Error("processus arrêté (" + code + ")"))));
    child.send({ file, seeds, templates, steps });
  });
}

// partie d'un template ou d'une config touchée, sans les noms ni les numéros
const where = (part, place) => {
  const keys = place.split(".");
  if (part === "templates") return keys[1] || "template";
  if (part === "carte") return keys[0];
  if (part === "corbeille") return keys[1] === "raw" ? "contenu" : "liste";
  return "";
};
const label = (...words) => words.filter(Boolean).join(" | ");

// Premières différences de chaque partie de l'état (templates, messages, affichage…)
function differences(a, b) {
  return Object.keys(Object.assign({}, a, b)).flatMap((part) => {
    const d = firstDifference(a[part], b[part]);
    return d ? [{ part, path: d.path, before: d.expected, after: d.found }] : [];
  });
}

// Une différence n'y change pas la suite du parcours : textes affichés, et données où une même
// différence reste jusqu'au bout (elle n'est comptée qu'une fois).
const TEXTS = ["questions", "messages"];
const ASIDE = ["corbeille", "autres_donnees"];

function group(before, after) {
  const groups = {};
  const add = (key, example) => {
    const list = (groups[key] = groups[key] || []);
    if (!list.some((x) => x.seed === example.seed)) list.push(example); // un exemple par parcours
  };
  after.rendering.forEach((x, i) => {
    differences(before.rendering[i].state, x.state).forEach((d) => add(label("affichage", d.part), { seed: x.seed, d, raw: x.raw, values: x.values }));
  });
  after.journeys.forEach((j, i) => {
    const old = before.journeys[i];
    if (j.crash || old.crash) {
      if (j.crash !== old.crash) add("parcours | arrêt", { seed: j.seed, d: { before: old.crash, after: j.crash } });
      return;
    }
    // la première autre différence d'état arrête le parcours : la suite en découle
    const seen = new Set();
    for (let k = 0; k < Math.max(j.steps.length, old.steps.length); k++) {
      const [a, b] = [old.steps[k], j.steps[k]];
      if (!a || !b || a.gesture !== b.gesture) {
        add("parcours | suite différente", { seed: j.seed, d: { before: a && a.gesture, after: b && b.gesture } });
        return;
      }
      const list = differences(a.state, b.state).filter((d) => !seen.has(d.part));
      const note = b.note || {};
      const kind = b.gesture + (note.ch ? " " + note.ch.kind : "") + (note.nested ? " imbriquée" : "");
      list.forEach((d) => add(label(kind, d.part, where(d.part, d.path)), { seed: j.seed, d, raw: j.raw, own: j.own, past: j.steps.slice(0, k + 1).map((x) => [x.gesture, x.note]) }));
      list.filter((d) => ASIDE.includes(d.part)).forEach((d) => seen.add(d.part));
      if (list.some((d) => !TEXTS.concat(ASIDE).includes(d.part))) return;
    }
  });
  return groups;
}

const digest = (list) => crypto.createHash("sha256").update(JSON.stringify(list.map((x) => [x.seed, x.d]).sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1)))).digest("hex").slice(0, 12);
const cut = (v, n) => {
  const s = JSON.stringify(v);
  return s === undefined ? "(rien)" : s.length > n ? s.slice(0, n) + "…" : s;
};
const smallest = (list, n) => list.slice().sort((a, b) => JSON.stringify(a).length - JSON.stringify(b).length).slice(0, n);

async function main() {
  const ref = reference();
  const steps = Number(option("steps", 6));
  const seeds = range(1, Number(option("journeys", 240)));
  const templates = range(100001, Number(option("templates", 1500)));
  const n = Math.max(1, Math.min(3, os.cpus().length - 1)); // processus en même temps
  const start = Date.now();
  const run = (file) => remember(file, [seeds.length, templates.length, steps].join(), async () => {
    const parts = await Promise.all(share(seeds, n).map((s, i) => play(file, s, share(templates, n)[i], steps)));
    const bySeed = (a, b) => a.seed - b.seed;
    return { journeys: parts.flatMap((x) => x.journeys).sort(bySeed), rendering: parts.flatMap((x) => x.rendering).sort(bySeed) };
  });
  const before = await run(ref.file);
  const after = await run(PLUGIN);
  const groups = group(before, after);
  const gestures = after.journeys.reduce((k, j) => k + j.steps.length, 0);
  console.log("Comparaison avec " + ref.tag + " : " + gestures + " gestes et " + templates.length + " templates affichés, en " + Math.round((Date.now() - start) / 1000) + " s");

  const show = option("show");
  if (show) {
    smallest(groups[show] || [], Number(option("examples", 3))).forEach((x) => console.log("\ngraine " + x.seed + "\n  avant  " + cut(x.d.before, 900) + "\n  après  " + cut(x.d.after, 900) + "\n  où     " + x.d.path + "\n  gestes " + cut(x.past, 900) + "\n  template " + cut(x.raw, 900) + "\n  valeurs " + cut(x.own || x.values, 300)));
    return 0;
  }

  const stored = fs.existsSync(ACCEPTED) ? JSON.parse(fs.readFileSync(ACCEPTED, "utf8")) : { reference: ref.tag, groups: {} };
  // nouvelle version publiée : les approbations de l'ancienne ne valent plus
  const accepted = stored.reference === ref.tag ? stored : { reference: ref.tag, groups: {} };
  const accept = option("accept");
  if (accept) {
    const reason = option("reason");
    if (!groups[accept] || !reason) throw new Error("groupe inconnu ou raison absente");
    accepted.groups[accept] = { count: groups[accept].length, digest: digest(groups[accept]), reason };
    accepted.groups = Object.fromEntries(Object.entries(accepted.groups).filter(([k]) => groups[k]).sort(([a], [b]) => (a < b ? -1 : 1)));
    fs.writeFileSync(ACCEPTED, JSON.stringify(accepted, null, 2) + "\n");
    console.log("Approuvé : " + accept);
    return 0;
  }

  const refused = Object.keys(groups).filter((k) => !accepted.groups[k] || accepted.groups[k].digest !== digest(groups[k]));
  const known = Object.keys(groups).length - refused.length;
  if (known) console.log(known + " groupe(s) de différences voulues, approuvées dans accepted.json");
  const old = Object.keys(accepted.groups).filter((k) => !groups[k]);
  if (old.length) console.log(old.length + " approbation(s) sans objet, à retirer : " + old.join(" ; "));
  if (!refused.length) {
    console.log("Aucune autre différence de comportement.");
    return 0;
  }
  console.log("\n" + refused.length + " groupe(s) de différences à examiner :");
  refused.sort((a, b) => groups[b].length - groups[a].length).forEach((k) => {
    const [x] = smallest(groups[k], 1);
    console.log("\n" + groups[k].length + " x " + k + (accepted.groups[k] ? "   (approuvé pour d'autres cas : " + accepted.groups[k].reason + ")" : "") + "\n   graine " + x.seed + "\n   avant " + cut(x.d.before, 260) + "\n   après " + cut(x.d.after, 260));
  });
  return 1;
}

main().then((code) => process.exit(code), (e) => { console.error(e); process.exit(2); });
