"use strict";
// Templates piégés ou mal écrits (fichier importé, faute de frappe) : la page ne se bloque jamais,
// et « Gérer les templates » s'ouvre toujours, pour pouvoir les supprimer
const { spawn } = require("child_process");
const { Server, client, User, run, verdict, wait, DP, DP_TYPE, GRID, tpl, md, view, lib, look } = require("../simulated");

const LIMIT_MS = 10000; // une page saine répond en une seconde, même sur une machine chargée

// n variables qui citent chacune deux fois la suivante : 2^n valeurs à la fin
const chain = (n, twice) => {
  const vars = {};
  for (let i = 0; i < n; i++) vars["v" + i] = twice("[[v" + (i + 1) + "]]");
  vars["v" + n] = "x";
  return { default: vars, card: md("[[v0]]") };
};
const TRAPS = {
  temoin: tpl("sain"),
  "library-constructor": { card: DP("x", { library: "constructor" }) },
  "library-proto": { card: DP("x", { library: "__proto__" }) },
  "listes-exponentielles": chain(24, (x) => [x, x]),
  "textes-exponentiels": chain(30, (x) => x + x),
  "carte-a-coller": { card: { type: "vertical-stack", cards: [{ type: "custom:declutter-plus-paste-card", template: "piege" }] } }
};

async function show(what, kind) {
  const s = new Server({ system: lib({ sain: tpl("sain"), piege: TRAPS[kind] }) }).addDashboard("lovelace", { views: [view([DP("sain")])] });
  const c = await client(s);
  const u = await new User(c).open();
  console.log("prête");
  if (what === "carte") {
    const place = c.place(DP("piege"));
    await wait(1000);
    if (c.doc.querySelectorAll("*").length + look(c.view).length > 2000) throw new Error("page remplie sans fin");
    console.log("message : " + c.text(await place));
  } else {
    await u.manage();
    if (u.rows.join() !== "piege,sain") throw new Error("lignes affichées : " + u.rows);
  }
  console.log("fini");
}

// dans un autre processus, arrêté s'il ne répond plus
const attempt = (what, kind) => new Promise((resolve) => {
  const child = spawn(process.execPath, ["--max-old-space-size=1000", __filename, what, kind]);
  let out = "";
  let timer = null;
  let late = false;
  child.stderr.on("data", (x) => { out += x; });
  child.stdout.on("data", (x) => {
    out += x;
    if (!timer && /prête/.test(out)) timer = setTimeout(() => { late = true; child.kill(); }, LIMIT_MS);
  });
  child.on("exit", () => {
    clearTimeout(timer);
    const error = (out.match(/^\w*Error[^\n]*/m) || [])[0];
    const message = (out.match(/^message : (.*)$/m) || [])[1];
    resolve({ state: /fini/.test(out) ? "ok" : late ? "page bloquée" : error || "processus arrêté", message });
  });
});

if (process.argv[2]) {
  show(process.argv[2], process.argv[3]).then(() => process.exit(0), (e) => {
    console.error(String(e.stack));
    process.exit(1);
  });
} else {
  run("Templates piégés", [
    ["bloquants", async () => {
      const cases = Object.keys(TRAPS).flatMap((kind) => [["carte", kind], ["gestion", kind]]);
      const results = {};
      // trois pages à la fois
      const next = async () => {
        while (cases.length) {
          const [what, kind] = cases.shift();
          const result = await attempt(what, kind);
          Object.assign((results[kind] = results[kind] || {}), what === "carte" ? { carte: result.state, message: result.message } : { gestion: result.state });
        }
      };
      await Promise.all([next(), next(), next()]);
      const ok = (kind) => results[kind].carte === "ok" && results[kind].gestion === "ok";
      verdict("temoin", "Un template sain s'affiche, et la gestion s'ouvre", ok("temoin"), results.temoin);
      verdict("library-constructor", "« library: constructor » (mot réservé de JavaScript) ne bloque ni la carte ni la gestion", ok("library-constructor"), results["library-constructor"]);
      verdict("library-proto", "Même chose pour « library: __proto__ »", ok("library-proto"), results["library-proto"]);
      verdict("listes-exponentielles", "Même chose pour 24 variables qui citent chacune deux fois la suivante", ok("listes-exponentielles"), results["listes-exponentielles"]);
      verdict("textes-exponentiels", "Même chose pour 30 variables en texte", ok("textes-exponentiels"), results["textes-exponentiels"]);
      verdict("carte-a-coller", "Même chose pour un template qui se contient par la carte « coller la carte copiée »", ok("carte-a-coller"), results["carte-a-coller"]);
      const told = ["listes-exponentielles", "textes-exponentiels"].map((kind) => results[kind].message);
      verdict("trop-de-contenu", "... et la carte dit pourquoi elle ne s'affiche pas", told.every((x) => /piege.*produisent trop de contenu/.test(x)) && results.temoin.message === "null", { messages: told, témoin: results.temoin.message });
    }],
    ["grande-image", async () => {
      // plan de maison en base64, de la taille maximale que Home Assistant accepte (4 Mo par message)
      const plan = "data:image/png;base64," + "A".repeat(3500000);
      const T = { default: { plan }, card: { type: "picture-elements", image: "[[plan]]", elements: [{ type: "image", image: "[[plan]]" }] } };
      const c = await client(new Server({ system: lib({ T }) }).addDashboard("lovelace", { views: [view([])] }));
      const at = Date.now();
      const { config } = look((await c.place(DP("T")))._element).find((x) => x.config) || {};
      const ms = Date.now() - at;
      verdict("grande-image", "Très grande image dans une variable, utilisée deux fois : la carte s'affiche", !!config && config.image === plan && config.elements[0].image === plan && ms < LIMIT_MS, { affichée: !!config, ms });
    }],
    ["boucles", async () => {
      const stack = (...cards) => ({ card: { type: "vertical-stack", cards } });
      const loops = {
        direct: { T: stack(DP("T")) },
        "par un autre": { T: stack(DP("U")), U: { card: { type: GRID, cards: [DP("T")] } } },
        "nom donné par une variable": { T: Object.assign(stack(DP("[[t]]")), { default: { t: "T" } }) },
        "carte donnée par une variable": { T: Object.assign(stack("[[c]]", "[[c]]"), { default: { c: DP("T") } }) },
        "type donné par une variable": { T: Object.assign(stack({ type: "[[k]]", template: "T" }), { default: { k: DP_TYPE } }) },
        "library par défaut écrite": { T: stack(DP("T", { library: "declutter-plus" })) }
      };
      for (const name of Object.keys(loops)) {
        const c = await client(new Server({ system: lib(loops[name]) }).addDashboard("lovelace", { views: [view([])] }));
        const errors = look((await c.place(DP("T")))._element).filter((x) => /^erreur/.test(x));
        verdict("boucle " + name, "Template qui se contient lui-même (" + name + ") : un message, sans boucle", errors.length > 0 && errors.length < 5 && errors.every((x) => /se contient lui-même/.test(x)), errors);
      }
    }]
  ]);
}
